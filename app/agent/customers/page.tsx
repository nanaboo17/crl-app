'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Building2,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  MapPin,
  RotateCcw,
  RefreshCcw,
  Search,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase-browser'
import SuperadminPageHeader from '@/components/superadmin/SuperadminPageHeader'
import type { AppRole } from '@/lib/types'
import { useI18n } from '@/components/providers/i18n-provider'
import styles from './page.module.css'

type CustomerRow = {
  crl_id: string
  customer_id: string
  customer_name: string
  priority_rank: string | null
  phone_number: string | null
  service_address: string | null
  city: string | null
  district: string | null
  sub_district: string | null
  invoice_amount: number | null
  payment_status: string | null
  estimated_churn_date: string | null
  suspension_date: string | null
  days_left_to_churn: number | null
  customer_status: string | null
  visit_status: string | null
  is_reengagement: boolean | null
}

type ActivityRow = {
  crl_id: string | null
  customer_id: string | null
  activity_date: string | null
}

// Date-only comparisons use the Jakarta business day, not the viewer's local timezone.
function jakartaDate(value = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(value)
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

function activityDay(value: string | null): string | null {
  if (!value) return null
  // Postgres date-only strings are already calendar dates.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : jakartaDate(parsed)
}

function activityDates(rows: ActivityRow[]): Map<string, string> {
  const dates = new Map<string, string>()
  for (const row of rows) {
    const key = row.crl_id || (row.customer_id ? `customer:${row.customer_id}` : '')
    const day = activityDay(row.activity_date)
    if (!key || !day) continue
    if (!dates.has(key) || day < dates.get(key)!) dates.set(key, day)
  }
  return dates
}

function reengagementEntry(customer: CustomerRow, firstVisits: Map<string, string>, today: string): string | null {
  const suspension = customer.suspension_date?.slice(0, 10)
  if (!suspension || paymentBadge(customer.payment_status).state === 'paid') return null
  // Re-Engagement begins 15 calendar days after the actual suspension date (WIB).
  const suspensionDate = new Date(`${suspension}T00:00:00.000Z`)
  if (Number.isNaN(suspensionDate.getTime())) return null
  suspensionDate.setUTCDate(suspensionDate.getUTCDate() + 15)
  const eligibleFrom = suspensionDate.toISOString().slice(0, 10)
  // A genuine field visit in this CRL case is mandatory; Pre-Visit alone does not qualify.
  const firstVisit = firstVisits.get(customer.crl_id)
  if (!firstVisit) return null
  const entry = firstVisit > eligibleFrom ? firstVisit : eligibleFrom
  return entry <= today ? entry : null
}

type AgentRow = {
  agent_name: string
  role: AppRole
  active: boolean
}

const PAGE_SIZE = 5
const COMPLAINT_LOOKUP_URL = 'https://script.google.com/macros/s/AKfycbyCiplosm0JFAZpDeOEl5bBlY2pT3Vg77p9iTr2zc_GASU6eScltkcPSXGlvhmjqOgQ/exec'

const PRIORITY_STYLES: Record<number, { badge: string; ring: string }> = {
  1: { badge: 'dui-badge-error dui-badge-soft', ring: 'border-error/30' },
  2: { badge: 'dui-badge-warning dui-badge-soft', ring: 'border-warning/30' },
  3: { badge: 'dui-badge-info dui-badge-soft', ring: 'border-info/30' },
  4: { badge: 'dui-badge-ghost', ring: 'border-base-300' },
  5: { badge: 'dui-badge-ghost', ring: 'border-base-300' },
}

function priorityNumber(priority: string | null): number | null {
  const match = priority?.trim().toUpperCase().match(/^P([1-5])$/)
  return match ? Number(match[1]) : null
}

function badgeClass(priority: number | null) {
  return PRIORITY_STYLES[priority ?? 5]?.badge ?? PRIORITY_STYLES[5].badge
}

function initials(name: string) {
  return (name || 'P')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

function daysClass(days: number | null) {
  if (days === null) return { badge: 'dui-badge-ghost', overdue: false, days: null as number | null }
  if (days <= 0) return { badge: 'dui-badge-error dui-badge-soft', overdue: true, days: null as number | null }
  if (days <= 7) return { badge: 'dui-badge-warning dui-badge-soft', overdue: false, days }
  return { badge: 'dui-badge-ghost', overdue: false, days }
}

function paymentBadge(status: string | null) {
  const s = (status ?? '').trim().toLowerCase()
  if (s === 'paid' || s === 'lunas') return { badge: 'dui-badge-success dui-badge-soft', state: 'paid' as const }
  return { badge: 'dui-badge-warning dui-badge-soft', state: 'unpaid' as const }
}

export default function AgentCustomersPage() {
  const { t, locale } = useI18n()
  const tx = (en: string, id: string) => (locale === 'id' ? id : en)
  const supabase = createClient()

  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [agent, setAgent] = useState<AgentRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [complaintCustomerId, setComplaintCustomerId] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [sort, setSort] = useState('priority')
  const [pendingPage, setPendingPage] = useState(1)
  const [visitedPage, setVisitedPage] = useState(1)
  const [preVisitedPage, setPreVisitedPage] = useState(1)
  const [reengagementPage, setReengagementPage] = useState(1)
  const [activeTab, setActiveTab] = useState<'customers' | 'previsited' | 'visited' | 'reengagement'>('customers')
  const selectedInitialTab = useRef(false)
  const [todayWib, setTodayWib] = useState(() => jakartaDate())
  const [visitDates, setVisitDates] = useState<Map<string, string>>(new Map())
  const [preVisitedKeys, setPreVisitedKeys] = useState<Set<string>>(new Set())
  const [visitedKeys, setVisitedKeys] = useState<Set<string>>(new Set())

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const refreshDate = () => setTodayWib(jakartaDate())
    const interval = window.setInterval(refreshDate, 60_000)
    document.addEventListener('visibilitychange', refreshDate)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refreshDate)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    // PostgREST returns a limited number of rows per request. Read in bounded
    // batches so a large agent history never becomes one expensive statement.
    async function fetchBatches<T>(
      makeQuery: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
    ): Promise<T[]> {
      const batchSize = 200
      const rows: T[] = []
      for (let offset = 0; ; offset += batchSize) {
        if (cancelled) return []
        const { data, error } = await makeQuery(offset, offset + batchSize - 1)
        if (error) throw new Error(error.message)
        const batch = data ?? []
        rows.push(...batch)
        if (batch.length < batchSize) break
      }
      return rows
    }

    async function loadData() {
      setLoading(true)
      setError('')
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (cancelled) return
        if (authError) throw new Error(authError.message)
        if (!user?.email) {
          window.location.href = '/login'
          return
        }

        const email = user.email.trim().toLowerCase()
        const { data: agentData, error: agentError } = await supabase
          .from('agents')
          .select('agent_name, role, active')
          .eq('email', email)
          .maybeSingle()

        if (cancelled) return
        if (agentError) throw new Error(agentError.message)
        if (!agentData || !agentData.active || agentData.role !== 'agent') {
          window.location.href = '/auth/route'
          return
        }
        setAgent(agentData)

        const [customerData, preVisits, visits] = await Promise.all([
          fetchBatches<CustomerRow>((from, to) =>
            supabase.from('customers')
              .select('crl_id, customer_id, customer_name, priority_rank, phone_number, service_address, city, district, sub_district, invoice_amount, payment_status, estimated_churn_date, suspension_date, days_left_to_churn, customer_status, visit_status, is_reengagement')
              .eq('agent_email', email)
              .eq('actionable', true)
              .order('crl_id', { ascending: true })
              .range(from, to)
          ),
          fetchBatches<{ crl_id: string | null; customer_id: string | null; created_at: string | null }>((from, to) =>
            supabase.from('pre_visits').select('crl_id, customer_id, created_at')
              .eq('agent_email', email)
              .order('previsit_id', { ascending: true })
              .range(from, to)
          ),
          fetchBatches<{ crl_id: string | null; customer_id: string | null; visit_date: string | null }>((from, to) =>
            supabase.from('visits').select('crl_id, customer_id, visit_date')
              .eq('agent_email', email)
              .order('visit_id', { ascending: true })
              .range(from, to)
          ),
        ])

        if (cancelled) return
        const keys = (rows: { crl_id: string | null; customer_id: string | null }[]) =>
          new Set(rows.map((row) => row.crl_id || (row.customer_id ? 'customer:' + row.customer_id : '')).filter(Boolean))
        setCustomers(customerData)
        setPreVisitedKeys(keys(preVisits))
        setVisitedKeys(keys(visits))
        setVisitDates(activityDates(
          visits.map((row) => ({ crl_id: row.crl_id, customer_id: row.customer_id, activity_date: row.visit_date })),
        ))
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : tx('Unable to load customers.', 'Gagal memuat pelanggan.'))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadData()
    return () => { cancelled = true }
  }, [supabase, reloadKey])

  useEffect(() => {
    setPendingPage(1)
    setVisitedPage(1)
    setPreVisitedPage(1)
    setReengagementPage(1)
  }, [search, paymentFilter, priorityFilter, sort])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = customers.filter((customer) => {
      const matchesSearch =
        !q ||
        customer.customer_name?.toLowerCase().includes(q) ||
        customer.customer_id?.toLowerCase().includes(q) ||
        customer.city?.toLowerCase().includes(q) ||
        customer.district?.toLowerCase().includes(q) ||
        customer.sub_district?.toLowerCase().includes(q)

      const matchesPayment =
        paymentFilter === 'all' ||
        (paymentFilter === 'paid'
          ? (customer.payment_status ?? '').trim().toLowerCase() === 'paid'
          : (customer.payment_status ?? '').trim().toLowerCase() !== 'paid')

      const matchesPriority =
        priorityFilter === 'all' || customer.priority_rank?.trim().toUpperCase() === `P${priorityFilter}`

      return matchesSearch && matchesPayment && matchesPriority
    })

    return [...list].sort((a, b) =>
      sort === 'priority'
        ? (priorityNumber(a.priority_rank) ?? 99) - (priorityNumber(b.priority_rank) ?? 99)
        : sort === 'churn'
          ? (a.days_left_to_churn ?? 999) - (b.days_left_to_churn ?? 999)
          : (a.customer_name ?? '').localeCompare(b.customer_name ?? '')
    )
  }, [customers, search, paymentFilter, priorityFilter, sort])

  const stageOf = (customer: CustomerRow) => {
    const key = customer.crl_id
    const fallback = 'customer:' + customer.customer_id
    if ((customer.visit_status ?? '').trim().toLowerCase() === 'visited' ||
      visitedKeys.has(key) || visitedKeys.has(fallback)) return 'visited'
    if (preVisitedKeys.has(key) || preVisitedKeys.has(fallback)) return 'previsited'
    return 'customers'
  }
  const allPending = filtered.filter((customer) => stageOf(customer) === 'customers')
  const allPreVisited = filtered.filter((customer) => stageOf(customer) === 'previsited')
  const allVisited = filtered.filter((customer) => stageOf(customer) === 'visited')
  // customers already come from the agent-assigned, actionable=true query.
  const allReengagement = filtered
    .filter((customer) => customer.is_reengagement === true && reengagementEntry(customer, visitDates, todayWib) !== null)
    .sort((a, b) => {
      // Churn urgency is the default sorting for recovery, regardless of existing tab sort.
      if (sort === 'name') return (a.customer_name ?? '').localeCompare(b.customer_name ?? '')
      return (a.estimated_churn_date ?? '').localeCompare(b.estimated_churn_date ?? '')
    })

  useEffect(() => {
    if (loading || selectedInitialTab.current) return
    selectedInitialTab.current = true
    if (allReengagement.length > 0) setActiveTab('reengagement')
  }, [loading, allReengagement.length])

  const displayed = activeTab === 'reengagement' ? allReengagement : activeTab === 'visited' ? allVisited : activeTab === 'previsited' ? allPreVisited : allPending
  const currentPage = activeTab === 'reengagement' ? reengagementPage : activeTab === 'visited' ? visitedPage : activeTab === 'previsited' ? preVisitedPage : pendingPage
  const setCurrentPage = activeTab === 'reengagement' ? setReengagementPage : activeTab === 'visited' ? setVisitedPage : activeTab === 'previsited' ? setPreVisitedPage : setPendingPage
  const totalPages = Math.max(1, Math.ceil(displayed.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const start = (safePage - 1) * PAGE_SIZE
  const pageCustomers = displayed.slice(start, start + PAGE_SIZE)

  const hasActiveFilter =
    search !== '' || paymentFilter !== 'all' || priorityFilter !== 'all'

  const stats = [
    { label: t('agent.customers.statTotal'), value: customers.length, icon: Users, current: false },
    { label: tx('Customers', 'Pelanggan'), value: allPending.length, icon: MapPin, current: activeTab === 'customers' },
    { label: tx('Pre-visited', 'Pra-kunjungan'), value: allPreVisited.length, icon: ClipboardList, current: activeTab === 'previsited' },
    { label: tx('Visited', 'Dikunjungi'), value: allVisited.length, icon: ClipboardList, current: activeTab === 'visited' },
    { label: 'Re-Engagement', value: allReengagement.length, icon: RefreshCcw, current: activeTab === 'reengagement' },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <SuperadminPageHeader
        breadcrumbs={[
          { label: t('agent.customers.breadcrumbAgent'), href: '/agent', icon: UserRound },
          { label: t('agent.customers.breadcrumbCustomers'), icon: Building2 },
        ]}
        title={t('agent.customers.title')}
        description={
          agent
            ? t('agent.customers.descriptionWithName', {
                name: agent.agent_name,
                code: '',
              })
            : t('agent.customers.description')
        }
      />

      {error && (
        <div className="dui-alert dui-alert-error" role="alert">
          <span>{tx('Could not load customer data. Please try again.', 'Data pelanggan gagal dimuat. Silakan coba lagi.')} ({error})</span>
          <button type="button" className="dui-btn dui-btn-sm" onClick={() => setReloadKey((value) => value + 1)}>
            {tx('Retry', 'Coba lagi')}
          </button>
        </div>
      )}

      <section
        aria-label={t('agent.customers.summaryAria')}
        className="dui-stats dui-stats-vertical sm:dui-stats-horizontal w-full overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm"
      >
        {stats.map(({ label, value, icon: Icon, current }) => (
          <div key={label} className={`dui-stat ${current ? 'text-primary' : ''}`}>
            <div className="dui-stat-figure text-base-content/25">
              <Icon aria-hidden="true" className="h-6 w-6" />
            </div>
            <div className="dui-stat-title">{label}</div>
            <div className="dui-stat-value">{value}</div>
          </div>
        ))}
      </section>

      <section className="dui-card border border-base-300 bg-base-100 shadow-sm">
        <div className="dui-card-body gap-3">
          <div>
            <h2 className="text-base font-bold">{tx('Search Complaint ID', 'Cari ID Komplain')}</h2>
            <p className="mt-1 text-sm text-base-content/60">
              {tx(
                'Enter the Billing ID to open the complaint tool. Name, city, BA ID, and phone number will be prefilled automatically when the customer is assigned to you.',
                'Masukkan Billing ID untuk membuka form komplain. Nama, kota, BA ID, dan nomor telepon akan terisi otomatis jika pelanggan ditugaskan kepada Anda.'
              )}
            </p>
          </div>
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault()
              const customerId = complaintCustomerId.trim()
              if (!customerId) return

              const customer = customers.find(
                (row) => String(row.customer_id).trim() === customerId
              )

              const params = new URLSearchParams({
                billingId: customerId,
                customerName: customer?.customer_name || '',
                name: customer?.customer_name || '',
                city: customer?.city || '',
                phone: customer?.phone_number || '',
                phoneNum: customer?.phone_number || '',
                locale,
              })

              const url = `${COMPLAINT_LOOKUP_URL}?${params.toString()}`
              window.open(url, '_blank', 'noopener,noreferrer')
            }}
          >
            <label className="dui-input flex flex-1 items-center gap-2">
              <Search className="h-4 w-4 shrink-0 text-base-content/40" aria-hidden="true" />
              <input
                type="text"
                inputMode="numeric"
                value={complaintCustomerId}
                onChange={(event) => setComplaintCustomerId(event.target.value)}
                placeholder="Billing ID / BA ID"
                aria-label={tx('Billing ID for complaint lookup', 'Billing ID untuk pencarian komplain')}
                className="grow"
              />
            </label>
            <button
              type="submit"
              className="dui-btn dui-btn-primary gap-2"
              disabled={!complaintCustomerId.trim()}
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              {tx('Open Complaint', 'Buka Komplain')}
            </button>
          </form>
        </div>
      </section>

      <section
        aria-label={t('agent.customers.filterAria')}
        className="dui-card border border-base-300 bg-base-100 shadow-sm"
      >
        <div className="dui-card-body gap-3">
          <div className="dui-fieldset">
            <div className="dui-fieldset-label">
              <span>{t('agent.customers.searchLabel')}</span>
            </div>
            <label className="dui-input flex w-full items-center gap-2">
              <Search className="h-4 w-4 shrink-0 text-base-content/40" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('agent.customers.searchPlaceholder')}
                className="grow"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label={t('agent.customers.clearSearchAria')}
                  className="dui-btn dui-btn-ghost dui-btn-circle dui-btn-sm relative -mr-2"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="dui-fieldset">
              <div className="dui-fieldset-label"><span>{t('agent.customers.payment')}</span></div>
              <select value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)} className="dui-select w-full">
                <option value="all">{t('agent.customers.all')}</option>
                <option value="paid">{t('agent.customers.paid')}</option>
                <option value="unpaid">{t('agent.customers.unpaid')}</option>
              </select>
            </div>

            <div className="dui-fieldset">
              <div className="dui-fieldset-label"><span>{t('agent.customers.priority')}</span></div>
              <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} className="dui-select w-full">
                <option value="all">{t('agent.customers.all')}</option>
                <option value="1">{t('agent.customers.priority1')}</option>
                <option value="2">{t('agent.customers.priority2')}</option>
                <option value="3">{t('agent.customers.priority3')}</option>
                <option value="4">{t('agent.customers.priority4')}</option>
                <option value="5">{t('agent.customers.priority5')}</option>
              </select>
            </div>

            <div className="dui-fieldset">
              <div className="dui-fieldset-label"><span>{t('agent.customers.sort')}</span></div>
              <select value={sort} onChange={(event) => setSort(event.target.value)} className="dui-select w-full">
                <option value="priority">{t('agent.customers.sortPriority')}</option>
                <option value="churn">{t('agent.customers.sortChurn')}</option>
                <option value="name">{t('agent.customers.sortName')}</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-base-200 pt-3">
            <p className="text-sm text-base-content/60">
              {t('agent.customers.showingPrefix')}{' '}
              <span className="font-bold text-base-content">{filtered.length}</span>{' '}
              {t('agent.customers.showingSuffix', { total: customers.length })}
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setPaymentFilter('all')
                  setPriorityFilter('all')
                }}
                className="dui-btn dui-btn-ghost dui-btn-sm gap-1"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t('agent.customers.clearFilters')}
              </button>
            )}
          </div>
        </div>
      </section>

      <div role="tablist" aria-label={tx('Customer visit stages', 'Tahap kunjungan pelanggan')} className="dui-tabs dui-tabs-box flex flex-wrap gap-2 bg-base-100 p-2">
        {([
          ['customers', tx('Customers', 'Pelanggan'), allPending.length],
          ['previsited', tx('Pre-visited', 'Pra-kunjungan'), allPreVisited.length],
          ['visited', tx('Visited', 'Dikunjungi'), allVisited.length],
          ['reengagement', 'Re-Engagement', allReengagement.length],
        ] as const).map(([key, label, count]) => (
          <button key={key} type="button" role="tab" aria-selected={activeTab === key}
            onClick={() => { selectedInitialTab.current = true; setActiveTab(key) }}
            className={`dui-tab h-auto min-h-11 flex-1 gap-2 rounded-lg px-3 py-2 ${activeTab === key ? 'dui-tab-active bg-primary text-primary-content' : ''}`}>
            {label} <span className="dui-badge dui-badge-sm">{count}</span>
          </button>
        ))}
      </div>

      {activeTab === 'reengagement' && !loading && (
        <div className="rounded-box border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-base-content" role="status">
          <strong>{tx('Recovery first', 'Prioritaskan pemulihan')}</strong> · {tx('Unpaid, actionable customers with a previous field visit, eligible from 15 days after suspension. Sorted by nearest churn date.', 'Pelanggan belum bayar, masih actionable, sudah pernah dikunjungi, dan sudah mencapai H+15 setelah suspend. Diurutkan berdasarkan tanggal churn terdekat.')}
        </div>
      )}
      {loading ? (
        <CustomerSkeleton t={t} />
      ) : (
        <>
          <CustomerSection t={t}
            title={activeTab === 'reengagement' ? tx('Re-Engagement — Recovery Priority', 'Re-Engagement — Prioritas Pemulihan') : activeTab === 'customers' ? tx('Customers — Not yet pre-visited', 'Pelanggan — Belum pra-kunjungan') : activeTab === 'previsited' ? tx('Pre-visited — Not yet visited', 'Sudah pra-kunjungan — Belum dikunjungi') : tx('Visited customers', 'Pelanggan sudah dikunjungi')}
            count={displayed.length} customers={pageCustomers} visited={activeTab === 'visited'} reengagement={activeTab === 'reengagement'} />
          <SectionPagination label={tx('Customer stage pagination', 'Halaman tahap pelanggan')}
            totalItems={displayed.length} page={safePage} totalPages={totalPages} start={start} setPage={setCurrentPage} />
        </>
      )}
    </div>
  )
}

function SectionPagination({
  label,
  totalItems,
  page,
  totalPages,
  start,
  setPage,
}: {
  label: string
  totalItems: number
  page: number
  totalPages: number
  start: number
  setPage: (page: number | ((current: number) => number)) => void
}) {
  if (totalItems <= PAGE_SIZE) return null

  return (
    <nav className={styles.pagination} aria-label={label}>
      <p className={styles.paginationInfo}>
        Showing {start + 1}–{Math.min(start + PAGE_SIZE, totalItems)} of {totalItems}
      </p>
      <div className={styles.paginationControls}>
        <button
          type="button"
          className={styles.navButton}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          disabled={page === 1}
        >
          Previous
        </button>
        {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            className={`${styles.pageButton} ${pageNumber === page ? styles.activePage : ''}`}
            onClick={() => setPage(pageNumber)}
            aria-current={pageNumber === page ? 'page' : undefined}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          className={styles.navButton}
          onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          disabled={page === totalPages}
        >
          Next
        </button>
      </div>
    </nav>
  )
}

function CustomerSection({
  t,
  title,
  count,
  customers,
  visited,
  reengagement = false,
}: {
  t: (key: string, params?: Record<string, string | number>) => string
  title: string
  count: number
  customers: CustomerRow[]
  visited: boolean
  reengagement?: boolean
}) {
  const { locale } = useI18n()
  const tx = (en: string, id: string) => locale === 'id' ? id : en
  return (
    <section aria-label={title}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold tracking-tight text-base-content">{title}</h2>
        <span className="dui-badge dui-badge-ghost">{count}</span>
      </div>

      {count > 0 ? (
        <ul className="dui-list w-full rounded-box border border-base-300 bg-base-100 shadow-sm">
          {customers.map((customer) => {
            const customerHref = `/agent/customers/${encodeURIComponent(customer.crl_id)}`
            return <li key={customer.crl_id} className={reengagement ? 'block border-b border-base-200 last:border-0' : ''}>
              <Link
                href={customerHref}
                className="dui-list-row dui-list-col-grow hover:bg-base-200 transition-colors"
              >
                <CustomerCardBody t={t} customer={customer} visited={visited} reengagement={reengagement} />
              </Link>
              {reengagement && <div className="grid grid-cols-2 gap-2 px-4 pb-4 pt-1 sm:flex" aria-label={tx('Re-engagement actions','Aksi Re-engagement')}>
                <Link href={customerHref+'/pre-visit?reengagement=1'} className="dui-btn dui-btn-sm dui-btn-outline gap-1">
                  <ClipboardList className="h-4 w-4" />{tx('New Pre-Visit','Pra-Kunjungan Baru')}
                </Link>
                <Link href={customerHref+'/visit?reengagement=1'} className="dui-btn dui-btn-sm dui-btn-primary gap-1">
                  <MapPin className="h-4 w-4" />{tx('New Field Visit','Kunjungan Lapangan Baru')}
                </Link>
              </div>}
            </li>
          })}
        </ul>
      ) : (
        <div className="rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-10 text-center">
          <p className="font-semibold text-base-content">{t('agent.customers.emptyTitle')}</p>
          <p className="mt-1 text-sm text-base-content/60">
            {reengagement ? 'No customers meet the D+15 suspension and previous-visit requirements.' : visited ? t('agent.customers.emptyVisited') : t('agent.customers.emptyPending')}
          </p>
        </div>
      )}
    </section>
  )
}

function CustomerCardBody({
  t,
  customer,
  visited,
  reengagement = false,
}: {
  t: (key: string, params?: Record<string, string | number>) => string
  customer: CustomerRow
  visited: boolean
  reengagement?: boolean
}) {
  const priority = priorityNumber(customer.priority_rank)
  const area =
    customer.sub_district ||
    customer.district ||
    customer.city ||
    t('agent.customers.areaUnavailable')
  const churn = daysClass(customer.days_left_to_churn)
  const payment = paymentBadge(customer.payment_status)
  const color =
    priority === 1
      ? t('agent.customers.priorityUrgent1')
      : priority === 2
        ? t('agent.customers.priorityUrgent2')
        : priority === 3
          ? t('agent.customers.priorityMedium')
          : priority === 4
            ? t('agent.customers.priorityLow')
            : t('agent.customers.priorityLowest')

  return (
    <div className="flex w-full items-center gap-4 py-1">
      <div className={`dui-avatar dui-avatar-placeholder ${visited ? 'opacity-70' : ''}`} aria-hidden="true">
        <div className="w-12 rounded-full bg-primary/10 text-primary font-black text-sm">
          {initials(customer.customer_name)}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="dui-badge dui-badge-sm">P{priority ?? '-'}</span>
          <span className="truncate font-bold text-base-content">{customer.customer_name}</span>
          {reengagement && <span className="dui-badge dui-badge-sm dui-badge-warning dui-badge-soft">Re-Engagement</span>}
          {(!visited || reengagement) && (
            <span className={`dui-badge dui-badge-sm ${badgeClass(priority)}`}>{color}</span>
          )}
        </div>
        <p className="mt-0.5 truncate text-sm text-base-content/60">
          {customer.customer_id} · {area}
        </p>
        {reengagement && <p className="mt-1 text-xs font-medium text-warning">{t('agent.customers.daysUnit', { days: customer.days_left_to_churn ?? 0 })} · {customer.estimated_churn_date?.slice(0, 10) ?? '-'}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1 font-semibold text-base-content">
            <MapPin className="h-3.5 w-3.5 text-base-content/40" aria-hidden="true" />
            Rp{Number(customer.invoice_amount ?? 0).toLocaleString('id-ID')}
          </span>
          <span className={`dui-badge dui-badge-sm ${payment.badge}`}>
            {payment.state === 'paid'
              ? t('agent.customers.paidStatus')
              : t('agent.customers.unpaidStatus')}
          </span>
          <span className={`dui-badge dui-badge-sm ${churn.badge}`}>
            {churn.overdue
              ? t('agent.customers.overdue')
              : churn.days !== null
                ? t('agent.customers.daysUnit', { days: churn.days })
                : '-'}
          </span>
        </div>
      </div>
      <ChevronRight
        className={`h-5 w-5 shrink-0 ${visited ? 'text-base-content/30' : 'text-primary/60'}`}
        aria-hidden="true"
      />
    </div>
  )
}

function CustomerSkeleton({
  t,
}: {
  t: (key: string, params?: Record<string, string | number>) => string
}) {
  return (
    <div aria-label={t('agent.customers.loadingAria')} className="space-y-8">
      {[0, 1].map((section) => (
        <section key={section}>
          <div className="mb-3 flex items-center gap-2">
            <div className="dui-skeleton h-5 w-32" />
            <div className="dui-skeleton h-5 w-8 rounded-full" />
          </div>
          <div className="space-y-0 rounded-box border border-base-300 bg-base-100">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-4 border-b border-base-200 p-4 last:border-0">
                <div className="dui-skeleton h-12 w-12 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="dui-skeleton h-4 w-2/3" />
                  <div className="dui-skeleton h-3 w-1/3" />
                </div>
                <div className="dui-skeleton h-6 w-8 rounded-full" />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
