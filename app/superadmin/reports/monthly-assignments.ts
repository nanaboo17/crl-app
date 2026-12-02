import type { createClient } from '@/lib/supabase-browser'

export type AssignmentReceipt = {
  customer_id: string
  assigned_on: string | null
  case_month: string | null
  territory: string | null
  transferred: boolean | null
}

export type MonthlyAssignmentHistory = {
  started_on: string
  agent_counts: Record<string, Record<string, number>>
  snapshot?: Record<string, AssignmentReceipt[]>
}

export type AssignmentMonth = {
  key: string
  label: string
  coverage: 'unavailable' | 'partial' | 'complete'
}

export function assignmentMonths(
  startDate: string,
  endDate: string,
  today: string,
  history: MonthlyAssignmentHistory | null,
  locale: 'en' | 'id',
): AssignmentMonth[] {
  const monthIndex = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1
  const first = monthIndex(startDate)
  const length = monthIndex(endDate) - first + 1
  if (!startDate || !endDate || endDate < startDate || length < 1 || length > 14) return []

  const format = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' })
  const firstTracked = history?.started_on.slice(0, 7)
  const currentMonth = today.slice(0, 7)
  return Array.from({ length }, (_, offset) => {
    const index = first + offset
    const year = Math.floor(index / 12)
    const month = index % 12
    const key = `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}`
    let coverage: AssignmentMonth['coverage'] = 'complete'
    if (!firstTracked || key < firstTracked || key > currentMonth) coverage = 'unavailable'
    else if (key === firstTracked || key === currentMonth) coverage = 'partial'
    return { key, label: format.format(new Date(`${key}-01T00:00:00Z`)), coverage }
  })
}

export function assignmentCount(history: MonthlyAssignmentHistory | null, email: string, month: AssignmentMonth) {
  if (!history || month.coverage === 'unavailable') return null
  return history.agent_counts[email.trim().toLowerCase()]?.[month.key] ?? 0
}

export function assignmentCountLabel(count: number, locale: 'en' | 'id') {
  const label = locale === 'id' ? 'pelanggan ditugaskan' : count === 1 ? 'customer assigned' : 'customers assigned'
  return `${count.toLocaleString(locale)} ${label}`
}

export async function loadCurrentAssignmentSnapshot(
  supabase: ReturnType<typeof createClient>,
  today: string,
  caseMonth: string,
  allowedAgents: ReadonlySet<string>,
): Promise<MonthlyAssignmentHistory> {
  const month = today.slice(0, 7)
  const firstInstant = new Date(`${month}-01T00:00:00+07:00`).toISOString()
  const asOf = new Date().toISOString()
  const pageSize = 500
  let cursor = ''
  const receiptsByAgent = new Map<string, Map<string, AssignmentReceipt>>()

  while (allowedAgents.size > 0) {
    // The signed-in user's customer RLS limits this read to their circle.
    let query = supabase.from('customers')
      .select('crl_id,customer_id,agent_email,case_month,territory')
      .gte('created_at', firstInstant)
      .lte('created_at', asOf)
      .not('agent_email', 'is', null)
      .order('crl_id')
      .limit(pageSize)
    if (cursor) query = query.gt('crl_id', cursor)
    if (caseMonth) query = query.eq('case_month', `${caseMonth}-01`)
    const { data, error } = await query
    if (error) throw error

    for (const row of data) {
      const email = row.agent_email?.trim().toLowerCase()
      if (!email || !allowedAgents.has(email)) continue
      const receipts = receiptsByAgent.get(email) ?? new Map<string, AssignmentReceipt>()
      if (!receipts.has(row.customer_id)) {
        receipts.set(row.customer_id, {
          customer_id: row.customer_id,
          assigned_on: null,
          case_month: row.case_month,
          territory: row.territory,
          transferred: null,
        })
      }
      receiptsByAgent.set(email, receipts)
    }
    if (data.length < pageSize) break
    cursor = data[data.length - 1].crl_id
  }

  return {
    started_on: today,
    agent_counts: Object.fromEntries([...receiptsByAgent].map(([email, receipts]) => [email, { [month]: receipts.size }])),
    snapshot: Object.fromEntries([...receiptsByAgent].map(([email, receipts]) => [email, [...receipts.values()]])),
  }
}

export function assignmentCoverageNote(history: MonthlyAssignmentHistory, locale: 'en' | 'id') {
  if (history.snapshot) {
    return locale === 'id'
      ? 'Cuplikan bulan berjalan mencakup kasus yang dibuat bulan ini dan sedang ditugaskan. Riwayat bulan sebelumnya belum tersedia.'
      : 'The current-month snapshot counts cases created this month that currently have an agent. Earlier assignment history is unavailable.'
  }
  return locale === 'id'
    ? `Pencatatan mulai ${history.started_on}. Bulan pertama mencakup kasus yang dibuat dan sudah ditugaskan saat pencatatan dimulai.`
    : `Tracking started ${history.started_on}. The first month includes cases created and already assigned when tracking began.`
}
