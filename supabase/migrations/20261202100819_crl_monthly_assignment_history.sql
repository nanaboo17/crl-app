create schema if not exists crl_internal;

create table crl_internal.customer_assignment_tracking (
  singleton boolean primary key default true check (singleton),
  started_on date not null
);

create table crl_internal.customer_assignment_events (
  event_id bigint generated always as identity primary key,
  recorded_at timestamptz not null default clock_timestamp(),
  crl_id text not null,
  customer_id text not null,
  case_month date,
  region text,
  territory text,
  agent_email text,
  previous_agent_email text,
  is_baseline boolean not null default false
);

create index customer_assignment_events_date_idx
  on crl_internal.customer_assignment_events (recorded_at)
  where agent_email is not null;
create index customer_assignment_events_agent_date_idx
  on crl_internal.customer_assignment_events (agent_email, recorded_at)
  where agent_email is not null;
create index customer_assignment_events_crl_idx
  on crl_internal.customer_assignment_events (crl_id, event_id desc);

alter table crl_internal.customer_assignment_tracking enable row level security;
alter table crl_internal.customer_assignment_events enable row level security;
revoke all on crl_internal.customer_assignment_tracking, crl_internal.customer_assignment_events
  from public, anon, authenticated, service_role;

create function crl_internal.record_customer_assignment()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_agent text := nullif(lower(btrim(new.agent_email)), '');
  v_previous_agent text;
begin
  if tg_op = 'UPDATE' then
    v_previous_agent := nullif(lower(btrim(old.agent_email)), '');
  end if;
  if v_agent is not distinct from v_previous_agent then
    return new;
  end if;

  -- Keep track of the departing owner when a transfer goes through an unassigned state.
  if tg_op = 'UPDATE' and v_previous_agent is null then
    select coalesce(e.agent_email, e.previous_agent_email)
    into v_previous_agent
    from crl_internal.customer_assignment_events e
    where e.crl_id = new.crl_id
    order by e.event_id desc
    limit 1;
  end if;

  insert into crl_internal.customer_assignment_events
    (crl_id, customer_id, case_month, region, territory, agent_email, previous_agent_email)
  values
    (new.crl_id, new.customer_id, new.case_month, upper(btrim(new.region)), new.territory,
     v_agent, v_previous_agent);
  return new;
end;
$$;

revoke all on function crl_internal.record_customer_assignment() from public, anon, authenticated, service_role;

create trigger record_customer_assignment
  after insert or update of agent_email on public.customers
  for each row execute function crl_internal.record_customer_assignment();

-- Cases created and already assigned in the installation month establish that
-- the current agent received them that month. The exact day and type are unknown.
-- The trigger DDL keeps customer writes blocked until this baseline commits.
with baseline as materialized (
  select clock_timestamp() as captured_at
), tracking as (
  insert into crl_internal.customer_assignment_tracking (started_on)
  select (b.captured_at at time zone 'Asia/Jakarta')::date
  from baseline b
  returning started_on
)
insert into crl_internal.customer_assignment_events
  (recorded_at, crl_id, customer_id, case_month, region, territory, agent_email, is_baseline)
select b.captured_at, c.crl_id, c.customer_id, c.case_month, upper(btrim(c.region)),
       c.territory, lower(btrim(c.agent_email)), true
from public.customers c
cross join baseline b
cross join tracking t
where c.created_at >= (date_trunc('month', t.started_on::timestamp) at time zone 'Asia/Jakarta')
  and c.created_at <= b.captured_at
  and exists (
    select 1 from public.agents a
    where a.role = 'agent' and a.active and lower(btrim(a.email)) = lower(btrim(c.agent_email))
  );

create function public.crl_monthly_assignment_counts_v1(
  p_start_date date, p_end_date date, p_agent_email text default null,
  p_case_month date default null
)
returns table (started_on date, agent_counts jsonb)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_start timestamp := date_trunc('month', p_start_date::timestamp);
  v_end timestamp := date_trunc('month', p_end_date::timestamp) + interval '1 month';
  v_national boolean := public.crl_is_national_superadmin();
begin
  if auth.uid() is null or public.current_role() is distinct from 'superadmin' then
    raise exception 'Superadmin required' using errcode = '42501';
  end if;
  if p_start_date is null or p_end_date is null or p_end_date < p_start_date
     or p_end_date - p_start_date > 366 then
    raise exception 'Invalid date range (maximum 366 days)' using errcode = '22023';
  end if;

  return query
  with allowed_regions as materialized (
    select distinct r.region_code from public.circle_regions r
    where not v_national and public.crl_can_access_region(r.region_code)
  ), scoped_agents as (
    select distinct lower(btrim(a.email)) as email
    from public.agents a
    where a.role = 'agent' and a.active
      and (p_agent_email is null or lower(btrim(a.email)) = lower(btrim(p_agent_email)))
      and (v_national or upper(btrim(a.region)) in (select r.region_code from allowed_regions r))
  ), counts as (
    select e.agent_email, to_char(e.recorded_at at time zone 'Asia/Jakarta', 'YYYY-MM') as month,
           count(distinct e.customer_id) as total
    from crl_internal.customer_assignment_events e
    join scoped_agents a on a.email = e.agent_email
    where e.recorded_at >= (v_start at time zone 'Asia/Jakarta')
      and e.recorded_at < (v_end at time zone 'Asia/Jakarta')
      and (p_case_month is null or e.case_month = p_case_month)
      and (v_national or e.region in (select r.region_code from allowed_regions r))
    group by 1, 2
  ), per_agent as (
    select c.agent_email, jsonb_object_agg(c.month, c.total) as months
    from counts c
    group by c.agent_email
  )
  select t.started_on, coalesce((select jsonb_object_agg(a.agent_email, a.months) from per_agent a), '{}'::jsonb)
  from crl_internal.customer_assignment_tracking t;
end;
$$;

create function public.crl_monthly_assignment_details_v1(
  p_agent_email text, p_month date, p_offset integer default 0,
  p_case_month date default null
)
returns table (
  customer_id text, assigned_on date, case_month date, territory text, transferred boolean
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_agent text := lower(btrim(p_agent_email));
  v_national boolean := public.crl_is_national_superadmin();
begin
  if auth.uid() is null or public.current_role() is distinct from 'superadmin' then
    raise exception 'Superadmin required' using errcode = '42501';
  end if;
  if p_month is null or extract(day from p_month) <> 1 or p_offset is null or p_offset < 0 then
    raise exception 'Invalid month or offset' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.agents a
    where lower(btrim(a.email)) = v_agent and a.role = 'agent' and a.active
      and (v_national or public.crl_can_access_region(a.region))
  ) then
    raise exception 'Agent outside permitted scope' using errcode = '42501';
  end if;

  return query
  with first_receipts as (
    select distinct on (e.customer_id)
      e.customer_id, e.recorded_at, e.case_month, e.territory, e.previous_agent_email, e.is_baseline
    from crl_internal.customer_assignment_events e
    where e.agent_email = v_agent
      and e.recorded_at >= (p_month::timestamp at time zone 'Asia/Jakarta')
      and e.recorded_at < ((p_month::timestamp + interval '1 month') at time zone 'Asia/Jakarta')
      and (p_case_month is null or e.case_month = p_case_month)
      and (v_national or public.crl_can_access_region(e.region))
    order by e.customer_id, e.recorded_at, e.event_id
  )
  select e.customer_id,
         case when not e.is_baseline then (e.recorded_at at time zone 'Asia/Jakarta')::date end,
         e.case_month, e.territory,
         case when not e.is_baseline then e.previous_agent_email is not null and e.previous_agent_email <> v_agent end
  from first_receipts e
  order by e.recorded_at, e.customer_id
  limit 100 offset p_offset;
end;
$$;

revoke all on function public.crl_monthly_assignment_counts_v1(date, date, text, date)
  from public, anon, authenticated, service_role;
revoke all on function public.crl_monthly_assignment_details_v1(text, date, integer, date)
  from public, anon, authenticated, service_role;
grant execute on function public.crl_monthly_assignment_counts_v1(date, date, text, date) to authenticated;
grant execute on function public.crl_monthly_assignment_details_v1(text, date, integer, date) to authenticated;
notify pgrst, 'reload schema';
