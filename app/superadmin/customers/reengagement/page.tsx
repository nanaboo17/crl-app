import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertCircle, ArrowLeft, RefreshCcw, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase-server'
import SuperadminPageHeader from '@/components/superadmin/SuperadminPageHeader'
import SuperadminState from '@/components/superadmin/SuperadminState'
import { getLocale } from '@/lib/i18n/server'

const PAGE_SIZE = 25
const REGIONS = ['JABO 1', 'JABO 2', 'WJ', 'EJ', 'CJ', 'NS', 'SS'] as const

type EligibleRow = {
  crl_id: string
  customer_id: string
  customer_name: string | null
  case_month: string | null
  region: string | null
  territory: string | null
  city: string | null
  agent_email: string | null
  suspension_date: string
  eligible_since: string
  days_since_suspension: number
  estimated_churn_date: string
  days_until_churn: number
  first_visit_at: string | null
  last_visit_at: string | null
  total_field_visits: number
  priority_rank: string | null
}

function wibDate(value: string | null) {
  return value ? value.slice(0, 10) : '—'
}

function dateTimeWib(value: string | null) {
  return value ? new Date(value).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }) + ' WIB' : '—'
}

export default async function SuperadminReengagementPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const locale = await getLocale()
  const id = locale === 'id'
  const tx = (en: string, indo: string) => id ? indo : en
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login')

  const { data: currentUser } = await supabase.from('agents')
    .select('role,active').eq('email', user.email.trim().toLowerCase()).maybeSingle()
  if (!currentUser?.active || !['superadmin', 'admin'].includes(currentUser.role)) {
    redirect('/auth/route')
  }

  const regionParam = typeof params.region === 'string' ? params.region : ''
  const region = REGIONS.find((item) => item === regionParam) || ''
  const territory = typeof params.territory === 'string' ? params.territory.trim().slice(0, 100) : ''
  const agent = typeof params.agent === 'string' ? params.agent.trim().toLowerCase().slice(0, 120) : ''
  const search = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : ''
  const pageParam = typeof params.page === 'string' ? Number(params.page) : 1
  const page = Number.isSafeInteger(pageParam) && pageParam > 0 ? Math.min(10000, pageParam) : 1

  const queryParams = (nextPage: number) => {
    const query = new URLSearchParams()
    if (region) query.set('region', region)
    if (territory) query.set('territory', territory)
    if (agent) query.set('agent', agent)
    if (search) query.set('q', search)
    query.set('page', String(nextPage))
    return `/superadmin/customers/reengagement?${query.toString()}`
  }

  let query = supabase.from('reengagement_customers')
    .select('crl_id,customer_id,customer_name,case_month,region,territory,city,agent_email,suspension_date,eligible_since,days_since_suspension,estimated_churn_date,days_until_churn,first_visit_at,last_visit_at,total_field_visits,priority_rank', { count: 'exact' })
  if (region) query = query.eq('region', region)
  if (territory) query = query.ilike('territory', `%${territory.replace(/[%_]/g, '')}%`)
  if (agent) query = query.ilike('agent_email', `%${agent.replace(/[%_]/g, '')}%`)
  if (search) {
    const safe = search.replace(/[,()%_*]/g, '').trim()
    if (safe) query = query.or(`customer_id.ilike.%${safe}%,crl_id.ilike.%${safe}%,customer_name.ilike.%${safe}%`)
  }

  const result = await query.order('days_until_churn', { ascending: true })
    .order('crl_id', { ascending: true })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

  const total = result.count ?? 0
  const rows = (result.data ?? []) as EligibleRow[]
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  if (!result.error && total > 0 && page > totalPages) redirect(queryParams(totalPages))

  return (
    <main className="mx-auto grid w-full max-w-[96rem] gap-5 p-4 sm:p-6 lg:p-8">
      <SuperadminPageHeader
        breadcrumbs={[
          { label: 'Superadmin', href: '/superadmin' },
          { label: tx('Customers', 'Pelanggan'), href: '/superadmin/customers' },
          { label: 'Re-Engagement' },
        ]}
        title="Re-Engagement"
        description={tx('Live eligible customers: suspension D+15, already field-visited, still unpaid and actionable, and not yet churned.', 'Pelanggan eligible: H+15 setelah suspend, sudah dikunjungi, belum bayar, actionable, dan belum churn.')}
      />
      <nav className="flex flex-wrap gap-2" aria-label={tx('Customer tabs', 'Tab pelanggan')}>
        <Link href="/superadmin/customers" className="dui-btn dui-btn-outline dui-btn-sm">
          {tx('All Customers', 'Semua Pelanggan')}
        </Link>
        <span className="dui-btn dui-btn-primary dui-btn-sm" aria-current="page">
          <RefreshCcw className="size-4" /> Re-Engagement
        </span>
      </nav>
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold text-base-content/60">{tx('Eligible cases (filtered)', 'Kasus eligible (terfilter)')}</p>
          <strong className="mt-1 block text-3xl font-black tabular-nums">{result.error ? '—' : total.toLocaleString('id-ID')}</strong>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold text-base-content/60">{tx('On this page', 'Di halaman ini')}</p>
          <strong className="mt-1 block text-3xl font-black tabular-nums">{result.error ? '—' : rows.length}</strong>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold text-base-content/60">{tx('Eligibility rule', 'Aturan eligibility')}</p>
          <strong className="mt-1 block text-lg font-black">D+15 · {tx('Visited', 'Dikunjungi')} · {tx('Before Churn', 'Belum Churn')}</strong>
        </div>
      </section>
      <form method="get" action="/superadmin/customers/reengagement" className="grid gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="grid gap-1 text-xs font-bold">{tx('Region', 'Region')}
          <select name="region" defaultValue={region} className="dui-select dui-select-bordered w-full">
            <option value="">{tx('All regions', 'Semua region')}</option>
            {REGIONS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold">{tx('Territory', 'Teritori')}
          <input className="dui-input dui-input-bordered w-full" name="territory" defaultValue={territory} placeholder={tx('All territories', 'Semua teritori')} />
        </label>
        <label className="grid gap-1 text-xs font-bold">{tx('Agent email', 'Email agen')}
          <input className="dui-input dui-input-bordered w-full" name="agent" defaultValue={agent} placeholder={tx('All agents', 'Semua agen')} />
        </label>
        <label className="grid gap-1 text-xs font-bold">{tx('Search customer', 'Cari pelanggan')}
          <input className="dui-input dui-input-bordered w-full" name="q" defaultValue={search} placeholder="CRL ID / Customer ID / Name" />
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className="dui-btn dui-btn-primary flex-1"><Search className="size-4" />{tx('Apply', 'Terapkan')}</button>
          <Link href="/superadmin/customers/reengagement" className="dui-btn dui-btn-ghost">{tx('Reset', 'Reset')}</Link>
        </div>
      </form>
      {result.error ? (
        <SuperadminState tone="error" icon={AlertCircle} title={tx('Unable to load Re-Engagement', 'Gagal memuat Re-Engagement')} description={result.error.message} />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-base-300 bg-base-100 p-8 text-center text-sm text-base-content/60">
          {tx('No eligible customers match these filters.', 'Tidak ada pelanggan eligible sesuai filter.')}
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-base-300 bg-base-100">
          <div className="overflow-x-auto">
            <table className="dui-table dui-table-zebra w-full min-w-[1150px] text-sm">
              <thead><tr>
                <th>{tx('Customer', 'Pelanggan')}</th><th>CRL ID</th><th>Region / Territory</th>
                <th>{tx('Agent', 'Agen')}</th><th>{tx('Suspended', 'Suspend')}</th>
                <th>{tx('Eligible since', 'Eligible sejak')}</th><th>{tx('Days suspended', 'Hari suspend')}</th>
                <th>{tx('Last visit', 'Kunjungan terakhir')}</th><th>{tx('Visits', 'Kunjungan')}</th>
                <th>{tx('Days to churn', 'Hari ke churn')}</th><th>{tx('Details', 'Detail')}</th>
              </tr></thead>
              <tbody>{rows.map((row) => <tr key={row.crl_id}>
                <td><strong className="block">{row.customer_name || '—'}</strong><small className="text-base-content/60">{row.customer_id}</small></td>
                <td className="font-mono text-xs">{row.crl_id}</td>
                <td>{row.region || '—'}<div className="text-xs text-base-content/60">{row.territory || row.city || '—'}</div></td>
                <td className="break-all text-xs">{row.agent_email || tx('Unassigned', 'Belum ditugaskan')}</td>
                <td>{wibDate(row.suspension_date)}</td>
                <td>{wibDate(row.eligible_since)}</td>
                <td className="tabular-nums">{row.days_since_suspension}</td>
                <td className="whitespace-nowrap text-xs">{dateTimeWib(row.last_visit_at)}</td>
                <td className="tabular-nums">{row.total_field_visits}</td>
                <td><span className="dui-badge dui-badge-warning">{row.days_until_churn}</span></td>
                <td><Link href={`/superadmin/customers/${encodeURIComponent(row.crl_id)}`} className="dui-btn dui-btn-outline dui-btn-xs">{tx('Open', 'Buka')}</Link></td>
              </tr>)}</tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 p-4">
            <span className="text-xs text-base-content/60">
              {tx('Showing', 'Menampilkan')} {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + rows.length} {tx('of', 'dari')} {total.toLocaleString('id-ID')} · {tx('Page', 'Halaman')} {page}/{totalPages}
            </span>
            <div className="flex gap-2">
              {page > 1 && <Link href={queryParams(page - 1)} className="dui-btn dui-btn-outline dui-btn-sm">{tx('Previous', 'Sebelumnya')}</Link>}
              {page < totalPages && <Link href={queryParams(page + 1)} className="dui-btn dui-btn-primary dui-btn-sm">{tx('Next', 'Berikutnya')}</Link>}
            </div>
          </div>
        </section>
      )}
      <p className="text-xs text-base-content/60">{tx('One row per CRL case. Counts are live and restricted by your Circle access. Re-Engagement activity and saves remain separate from eligibility.', 'Satu baris per kasus CRL. Data live dibatasi akses Circle Anda. Aktivitas dan save Re-Engagement terpisah dari eligibility.')}</p>
    </main>
  )
}
