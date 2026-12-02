export type MonthlyAssignmentHistory = {
  started_on: string
  agent_counts: Record<string, Record<string, number>>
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
