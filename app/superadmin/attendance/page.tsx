import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CalendarDays, CheckCircle2, Clock3, ExternalLink, ImageIcon, Users, XCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase-server'
import { cacheGetOrSet } from '@/lib/redis-cache'
import SuperadminPageHeader from '@/components/superadmin/SuperadminPageHeader'

const CACHE_TTL = 60
const TIMEZONE = 'Asia/Jakarta'
const PHOTO_URL_TTL = 60 * 60

type Agent = { email: string; agent_name: string | null; active: boolean | null; organization: string | null }
type VisitActivity = { agent_email: string | null; visit_date: string | null }
type PreVisitActivity = { agent_email: string | null; created_at: string | null }
type AttendanceRecord = {
  agent_email: string
  attendance_date: string
  check_in_at: string | null
  check_out_at: string | null
  check_in_photo_path: string | null
  check_out_photo_path: string | null
  check_in_status: string | null
  worked_minutes: number | null
}
type LeaveRow = { agent_email: string; request_type: string; status: string; start_date: string; end_date: string }
type AttendancePayload = {
  leaveRequests: LeaveRow[]
  agents: Agent[]
  visits: VisitActivity[]
  preVisits: PreVisitActivity[]
  attendance: AttendanceRecord[]
}

function jakartaDate(value: string | Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value))
}

function jakartaTime(value: string | null) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(value))
}

function attendanceStatusLabel(value: string | null) {
  if (!value) return null
  const normalized = value.trim().toLowerCase()
  const labels: Record<string, string> = {
    on_time: 'On Time',
    late: 'Late',
    checked_in: 'Checked In',
    checked_out: 'Checked Out',
    absent: 'Absent',
  }
  return labels[normalized] ?? value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function attendanceStatusBadgeClass(value: string | null) {
  const normalized = value?.trim().toLowerCase()
  if (normalized === 'on_time') return 'dui-badge-success'
  if (normalized === 'late') return 'dui-badge-warning'
  return 'dui-badge-ghost'
}

function validDate(value: unknown) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

export default async function AttendancePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const today = jakartaDate(new Date())
  const selectedDate = validDate(params.date) ? String(params.date) : today
  const selectedOrganization = typeof params.organization === 'string' ? params.organization.trim() : ''
  const selectedDayStart = `${selectedDate}T00:00:00+07:00`
  const selectedDayEndDate = new Date(new Date(selectedDayStart).getTime() + 24 * 60 * 60 * 1000)
  const selectedDayEnd = `${jakartaDate(selectedDayEndDate)}T00:00:00+07:00`
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login')
  const { data: currentUser } = await supabase.from('agents').select('role, active').eq('email', user.email.trim().toLowerCase()).maybeSingle()
  if (!currentUser || !currentUser.active || currentUser.role !== 'superadmin') redirect('/auth/route')

  const payload = await cacheGetOrSet<AttendancePayload>(`crl:superadmin:attendance:v8:${selectedDate}`, CACHE_TTL, async () => {
    const [agentsResult, visitsResult, preVisitsResult, attendanceResult, leaveResult] = await Promise.all([
      supabase.from('agents').select('email, agent_name, active, organization').eq('role', 'agent').eq('active', true).order('agent_name'),
      supabase
        .from('visits')
        .select('agent_email, visit_date')
        .gte('visit_date', selectedDayStart)
        .lt('visit_date', selectedDayEnd),
      supabase
        .from('pre_visits')
        .select('agent_email, created_at')
        .gte('created_at', selectedDayStart)
        .lt('created_at', selectedDayEnd),
      supabase
        .from('agent_attendance')
        .select('agent_email, attendance_date, check_in_at, check_out_at, check_in_photo_path, check_out_photo_path, check_in_status, worked_minutes')
        .eq('attendance_date', selectedDate),
      supabase.from('agent_leave_requests').select('agent_email,request_type,status,start_date,end_date').lte('start_date',selectedDate).gte('end_date',selectedDate),
    ])

    const error = agentsResult.error || visitsResult.error || preVisitsResult.error || attendanceResult.error || leaveResult.error
    if (error) throw error

    return {
      agents: (agentsResult.data ?? []) as Agent[],
      visits: (visitsResult.data ?? []) as VisitActivity[],
      preVisits: (preVisitsResult.data ?? []) as PreVisitActivity[],
      attendance: (attendanceResult.data ?? []) as AttendanceRecord[],
      leaveRequests: (leaveResult.data ?? []) as LeaveRow[],
    }
  })

  const organizations = Array.from(new Set(
    payload.agents.map((agent) => (agent.organization || '').trim()).filter(Boolean)
  )).sort((a, b) => a.localeCompare(b))

  const attendanceMap = new Map(payload.attendance.map((row) => [row.agent_email.toLowerCase(), row]))
  const checkInPhotoPaths = Array.from(new Set(
    payload.attendance
      .map((row) => row.check_in_photo_path)
      .filter((path): path is string => Boolean(path))
  ))

  const photoUrlMap = new Map<string, string>()
  if (checkInPhotoPaths.length > 0) {
    const { data: signedPhotos, error: signedError } = await supabase.storage
      .from('attendance-evidence')
      .createSignedUrls(checkInPhotoPaths, PHOTO_URL_TTL)

    if (signedError) {
      console.error('attendance check-in photo signing failed:', signedError.message)
    } else {
      signedPhotos?.forEach((item, index) => {
        if (item.signedUrl) photoUrlMap.set(checkInPhotoPaths[index], item.signedUrl)
      })
    }
  }

  const rows = payload.agents.map((agent) => {
    const email = agent.email.toLowerCase()
    const dayVisits = payload.visits.filter((row) => (row.agent_email || '').toLowerCase() === email && row.visit_date && jakartaDate(row.visit_date) === selectedDate)
    const dayPreVisits = payload.preVisits.filter((row) => (row.agent_email || '').toLowerCase() === email && row.created_at && jakartaDate(row.created_at) === selectedDate)
    const attendance = attendanceMap.get(email) ?? null
    const leave = payload.leaveRequests.find((row) => row.agent_email.toLowerCase() === email && row.status === 'approved') ?? null
    const pendingLeave = payload.leaveRequests.some((row) => row.agent_email.toLowerCase() === email && row.status === 'pending')
    const photoPath = attendance?.check_in_photo_path ?? null

    return {
      ...agent,
      visits: dayVisits.length,
      preVisits: dayPreVisits.length,
      present: Boolean(attendance?.check_in_at),
      absenceLabel: attendance?.check_in_at ? 'Checked In' : leave ? (leave.request_type === 'sick' ? 'Sakit' : 'Izin') : pendingLeave ? 'Pending Approval' : 'Not Checked In',
      checkInAt: attendance?.check_in_at ?? null,
      checkOutAt: attendance?.check_out_at ?? null,
      checkInStatus: attendance?.check_in_status ?? null,
      workedMinutes: attendance?.worked_minutes ?? null,
      attendancePhoto: photoPath ? photoUrlMap.get(photoPath) ?? null : null,
    }
  })

  const filteredRows = selectedOrganization
    ? rows.filter((row) => (row.organization || '').trim() === selectedOrganization)
    : rows

  const activeAgents = filteredRows.filter((row) => row.active)
  const present = activeAgents.filter((row) => row.present).length
  const sick = activeAgents.filter((row) => !row.present && row.absenceLabel === 'Sakit').length
  const permission = activeAgents.filter((row) => !row.present && row.absenceLabel === 'Izin').length
  const pending = activeAgents.filter((row) => !row.present && row.absenceLabel === 'Pending Approval').length
  const absent = activeAgents.length - present - sick - permission - pending
  const visitCount = filteredRows.reduce((sum, row) => sum + row.visits, 0)
  const preVisitCount = filteredRows.reduce((sum, row) => sum + row.preVisits, 0)
  const todayHref = selectedOrganization
    ? `/superadmin/attendance?organization=${encodeURIComponent(selectedOrganization)}`
    : '/superadmin/attendance'

  return (
    <div className="mx-auto grid w-full min-w-0 max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 p-3 sm:gap-6 sm:p-6 lg:p-8">
      <SuperadminPageHeader
        breadcrumbs={[{ label: 'Superadmin', href: '/superadmin' }, { label: 'Attendance' }]}
        title="Daily Attendance Monitoring"
      />

      <form className="grid min-w-0 gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:flex sm:flex-wrap sm:items-end">
        <label className="grid w-full gap-1 text-sm font-semibold sm:w-auto">
          <span>Date</span>
          <input name="date" type="date" defaultValue={selectedDate} className="dui-input dui-input-bordered w-full sm:w-auto" />
        </label>
        <label className="grid w-full gap-1 text-sm font-semibold sm:min-w-56 sm:w-auto">
          <span>Organization</span>
          <select name="organization" defaultValue={selectedOrganization} className="dui-select dui-select-bordered w-full">
            <option value="">All organizations</option>
            {organizations.map((organization) => <option key={organization} value={organization}>{organization}</option>)}
          </select>
        </label>
        <button type="submit" className="dui-btn dui-btn-primary w-full sm:w-auto">View</button>
        {selectedDate !== today ? <Link href={todayHref} className="dui-btn dui-btn-ghost w-full sm:w-auto">Today</Link> : null}
        {selectedOrganization ? <Link href={`/superadmin/attendance?date=${encodeURIComponent(selectedDate)}`} className="dui-btn dui-btn-ghost w-full sm:w-auto">Clear organization</Link> : null}
      </form>

      <section className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3">
        {[
          { label: 'Active agents', value: activeAgents.length, icon: Users },
          { label: 'Checked in', value: present, icon: CheckCircle2 },
          { label: 'Not checked in', value: absent, icon: XCircle },
          { label: 'Sakit', value: sick, icon: Clock3 },
          { label: 'Izin', value: permission, icon: Clock3 },
          { label: 'Pending approval', value: pending, icon: Clock3 },
          { label: 'Pre-visits', value: preVisitCount, icon: Clock3 },
          { label: 'Visits', value: visitCount, icon: CalendarDays },
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className="min-w-0 rounded-2xl border border-base-300 bg-base-100 p-3 shadow-sm sm:p-4">
            <Icon className="mb-2 size-5 text-primary sm:mb-3" aria-hidden="true" />
            <div className="text-xl font-black sm:text-2xl">{value}</div>
            <div className="text-xs text-base-content/60 sm:text-sm">{label}</div>
          </article>
        ))}
      </section>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
        <div className="border-b border-base-300 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">Agent attendance — {selectedDate}{selectedOrganization ? ` · ${selectedOrganization}` : ''}</h2><div className="flex flex-wrap gap-2"><Link href="/superadmin/attendance/weekly" className="dui-btn dui-btn-primary dui-btn-sm">Weekly Attendance</Link><Link href="/superadmin/leave" className="dui-btn dui-btn-outline dui-btn-sm">Sakit / Izin approvals</Link></div></div>
        </div>

        <div className="grid gap-3 p-3 md:hidden">
          {filteredRows.map((row) => {
            const statusLabel = attendanceStatusLabel(row.checkInStatus)
            return (
              <article key={row.email} className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-bold">{row.agent_name || '—'}</div>
                    <div className="break-all text-xs text-base-content/50">{row.email}</div>
                    <div className="mt-1 text-xs text-base-content/60">{row.organization || 'No organization'}</div>
                  </div>
                  <span className={`dui-badge inline-flex h-auto min-h-7 w-max shrink-0 whitespace-nowrap px-3 py-1 leading-tight ${row.present ? 'dui-badge-success' : 'dui-badge-ghost'}`}>{row.absenceLabel}</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-base-200/60 p-3"><div className="text-xs text-base-content/50">Check In</div><div className="font-bold">{jakartaTime(row.checkInAt)}</div>{statusLabel ? <span className={`dui-badge dui-badge-sm mt-1 inline-flex h-auto min-h-6 w-max whitespace-nowrap px-2.5 py-1 leading-tight ${attendanceStatusBadgeClass(row.checkInStatus)}`}>{statusLabel}</span> : null}</div>
                  <div className="rounded-xl bg-base-200/60 p-3"><div className="text-xs text-base-content/50">Check Out</div><div className="font-bold">{jakartaTime(row.checkOutAt)}</div></div>
                  <div className="rounded-xl bg-base-200/60 p-3"><div className="text-xs text-base-content/50">Pre-visits</div><div className="font-bold">{row.preVisits}</div></div>
                  <div className="rounded-xl bg-base-200/60 p-3"><div className="text-xs text-base-content/50">Visits</div><div className="font-bold">{row.visits}</div></div>
                </div>

                <div className="mt-3">
                  {row.attendancePhoto ? (
                    <a href={row.attendancePhoto} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-100 p-2">
                      <img src={row.attendancePhoto} alt={`Check-in attendance evidence for ${row.agent_name || row.email}`} className="h-14 w-14 rounded-lg object-cover" />
                      <span className="flex min-w-0 flex-1 items-center justify-between gap-2 text-sm font-semibold text-primary">View check-in photo<ExternalLink className="size-4 shrink-0" aria-hidden="true" /></span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-base-content/40"><ImageIcon className="size-4" aria-hidden="true" />No check-in photo</span>
                  )}
                </div>
              </article>
            )
          })}
        </div>

        <div className="hidden min-w-0 max-w-full overflow-x-auto md:block">
          <table className="dui-table w-full min-w-[1060px]">
            <thead><tr><th>Agent</th><th>Organization</th><th>Account</th><th>Pre-visits</th><th>Visits</th><th>Attendance</th><th>Check in</th><th>Check out</th><th>Photo</th></tr></thead>
            <tbody>
              {filteredRows.map((row) => {
                const statusLabel = attendanceStatusLabel(row.checkInStatus)
                return (
                  <tr key={row.email}>
                    <td><div className="font-semibold">{row.agent_name || '—'}</div><div className="text-xs text-base-content/50">{row.email}</div></td>
                    <td>{row.organization || '—'}</td>
                    <td>{row.active ? 'Active' : 'Inactive'}</td>
                    <td>{row.preVisits}</td>
                    <td>{row.visits}</td>
                    <td className="min-w-36 whitespace-nowrap"><span className={`dui-badge inline-flex h-auto min-h-7 w-max max-w-none whitespace-nowrap px-3 py-1 leading-tight ${row.present ? 'dui-badge-success' : 'dui-badge-ghost'}`}>{row.present ? 'Checked In' : 'Not Checked In'}</span></td>
                    <td className="whitespace-nowrap font-semibold">{jakartaTime(row.checkInAt)}{statusLabel ? <div className="mt-1"><span className={`dui-badge dui-badge-sm inline-flex h-auto min-h-6 w-max whitespace-nowrap px-2.5 py-1 leading-tight ${attendanceStatusBadgeClass(row.checkInStatus)}`}>{statusLabel}</span></div> : null}</td>
                    <td className="whitespace-nowrap font-semibold">{jakartaTime(row.checkOutAt)}</td>
                    <td>
                      {row.attendancePhoto ? (
                        <a
                          href={row.attendancePhoto}
                          target="_blank"
                          rel="noreferrer"
                          className="group inline-flex items-center gap-2 rounded-xl border border-base-300 bg-base-100 p-1.5 pr-3 transition hover:border-primary/40 hover:bg-base-200"
                          title="View check-in attendance photo"
                        >
                          <img src={row.attendancePhoto} alt={`Check-in attendance evidence for ${row.agent_name || row.email}`} className="h-12 w-12 rounded-lg object-cover" />
                          <span className="flex items-center gap-1 text-xs font-semibold text-primary">View<ExternalLink className="size-3" aria-hidden="true" /></span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-base-content/40"><ImageIcon className="size-4" aria-hidden="true" />No check-in photo</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
