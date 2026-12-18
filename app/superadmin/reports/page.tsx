'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarDays,
  Download,
  FileBarChart2,
  Printer,
  RefreshCw,
  MapPin,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase-browser'
import { useI18n } from '@/components/providers/i18n-provider'
import WeeklyAgentActivity from './WeeklyAgentActivity'
import styles from './ReportPrint.module.css'
import AgentProductivityReview, { type AgentReview } from './AgentProductivityReview'
import { assignmentCount, assignmentCoverageNote, assignmentMonths, loadCurrentAssignmentSnapshot, type MonthlyAssignmentHistory } from './monthly-assignments'
import dynamic from 'next/dynamic'
import type { HistoryPoint } from '@/components/superadmin/AgentMovementMap'
const AgentMovementMap = dynamic(() => import('@/components/superadmin/AgentMovementMap'), { ssr: false })

type AgentOption = {
  email: string
  agent_name: string | null
  organization: string | null
}

type WeeklyReportRow = {
  agent_email: string
  agent_name: string | null
  week_start: string
  week_end: string
  pre_visits: number
  visits: number
  visit_conversion: number
}

type ReportRow = {
  agent_email: string
  agent_name: string | null
  assigned_customers: number
  paid_customers: number
  unpaid_customers: number
  p1_customers: number
  p2_customers: number
  p3_customers: number
  p4_customers: number
  p5_customers: number
  pre_visits: number
  ready_for_visit: number
  direct_visit: number
  visits: number
  paid_conversations: number
  promise_to_pay: number
  attendance_days: number
  average_worked_minutes: number
}

type AttendanceBreakdown = {agent_email:string;on_time_days:number;late_days:number;sick_days:number;permission_days:number}
type AgentFunnelCount = { agent_email:string; unique_previsits:number; unique_met:number; unique_ptp:number }
type VisitedCustomerCount = { agent_email: string; visited_customers: number }
type PaymentConversion = { agent_email: string; paid_after_visit: number; paid_after_previsit: number; paid_invoice_amount: number | string }
type CircleSaveRate = { circle_name: string; engaged_customers: number; saved_customers: number; save_rate_pct: number | string | null }
type AssignmentCohortRow = { agent_email: string; assigned_cases: number; paid_by_end: number; unpaid_by_end: number; payment_date_unknown: number }
type AuthDirectoryUser = { id: string; email: string | null }

function jakartaDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function csvCell(value: string | number | null | undefined) {
  const text = value == null ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

export default function SuperadminReportsPage() {
  const { locale } = useI18n()
  const tx = (en: string, id: string) => (locale === 'id' ? id : en)
  const supabase = useMemo(() => createClient(), [])
  const today = useMemo(() => jakartaDate(), [])
  const [startDate, setStartDate] = useState(`${today.slice(0, 7)}-01`)
  const [endDate, setEndDate] = useState(today)
  const [organization, setOrganization] = useState('')
  const [agentEmail, setAgentEmail] = useState('')
  const [agents, setAgents] = useState<AgentOption[]>([])
  const [rows, setRows] = useState<ReportRow[]>([])
  const [productivityRows, setProductivityRows] = useState<AgentReview[]>([])
  const [dailyTarget, setDailyTarget] = useState('')
  const [weeklyRows, setWeeklyRows] = useState<WeeklyReportRow[]>([])
  const [visitedCustomerRows, setVisitedCustomerRows] = useState<VisitedCustomerCount[]>([])
  const [agentFunnelRows, setAgentFunnelRows] = useState<AgentFunnelCount[]>([])
  const [attendanceBreakdown, setAttendanceBreakdown] = useState<AttendanceBreakdown[]>([])
  const [assignmentCaseMonth, setAssignmentCaseMonth] = useState('')
  const [assignmentHistory, setAssignmentHistory] = useState<MonthlyAssignmentHistory | null>(null)
  const [conversionRows, setConversionRows] = useState<PaymentConversion[]>([])
  const [paymentError, setPaymentError] = useState(false)
  const [saveRateRows, setSaveRateRows] = useState<CircleSaveRate[]>([])
  const [saveRateError, setSaveRateError] = useState(false)
  const [assignmentCohortRows, setAssignmentCohortRows] = useState<AssignmentCohortRow[]>([])
  const [assignmentCohortError, setAssignmentCohortError] = useState(false)
  const [locationAgent, setLocationAgent] = useState<AgentReview | null>(null)
  const [locationRows, setLocationRows] = useState<HistoryPoint[]>([])
  const [locationDay, setLocationDay] = useState(today)
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const latestRequest = useRef(0)

  const load = useCallback(async () => {
    const request = ++latestRequest.current
    setLoading(true)
    setError('')

    // Keep expensive report RPCs in small waves instead of firing all at once.
    const [agentResult] = await Promise.all([
      supabase
        .from('agents')
        .select('email,agent_name,organization')
        .eq('role', 'agent')
        .eq('active', true)
        .order('agent_name'),
    ])
    const [reportResult] = await Promise.all([
      supabase.rpc('get_superadmin_report', {
        p_start_date: startDate,
        p_end_date: endDate,
        p_agent_email: agentEmail || null,
      }),
    ])
    const [weeklyResult, conversionResult] = await Promise.all([
      supabase.rpc('get_superadmin_weekly_report', {
        p_start_date: startDate,
        p_end_date: endDate,
        p_agent_email: agentEmail || null,
      }),
      supabase.rpc('crl_circle_report_payment_conversions_v3', {
        p_start_date: startDate, p_end_date: endDate, p_agent_email: agentEmail || null,
      }),
    ])
    const [productivityResult] = await Promise.all([
      supabase.rpc('get_superadmin_agent_productivity', {
        p_start_date: startDate, p_end_date: endDate,
        p_agent_email: agentEmail || null,
        p_daily_visit_target: Number(dailyTarget)>0 ? Number(dailyTarget) : null,
      }),
    ])
    const [visitedResult, funnelResult] = await Promise.all([
      supabase.rpc('crl_report_visited_customer_counts', {
        p_start_date: startDate, p_end_date: endDate, p_agent_email: agentEmail || null,
      }),
      supabase.rpc('crl_agent_funnel_counts_v1', {
        p_start_date: startDate, p_end_date: endDate, p_agent_email: agentEmail || null,
      }),
    ])
    const [attendanceResult, assignmentResult] = await Promise.all([
      supabase.rpc('crl_report_attendance_breakdown_v1', {p_start_date:startDate,p_end_date:endDate,p_agent_email:agentEmail||null}),
      supabase.rpc('crl_monthly_assignment_counts_v1', {
        p_start_date: startDate,
        p_end_date: endDate,
        p_agent_email: agentEmail || null,
        p_case_month: assignmentCaseMonth ? `${assignmentCaseMonth}-01` : null,
      }),
    ])
    const [cohortResult] = await Promise.all([
      supabase.rpc('crl_superadmin_assignment_cohort_v1', {
        p_start_date: startDate, p_end_date: endDate, p_agent_email: agentEmail || null,
      }),
    ])
    const [saveRateResult] = await Promise.all([
      supabase.rpc('crl_circle_save_rate_v1', {
        p_start_date: startDate, p_end_date: endDate,
        p_agent_email: agentEmail || null, p_organization: organization || null,
      }),
    ])
    if (request !== latestRequest.current) return

    let history = assignmentResult.error ? null : (assignmentResult.data?.[0] as MonthlyAssignmentHistory | undefined)
    let monthlyAssignmentError = assignmentResult.error
    if (assignmentResult.error?.code === 'PGRST202') {
      const currentMonthStart = `${today.slice(0, 7)}-01`
      monthlyAssignmentError = null
      if (!productivityResult.error && startDate && startDate <= today && endDate >= currentMonthStart) {
        const allowedAgents = new Set(((productivityResult.data ?? []) as AgentReview[])
          .map(agent => agent.agent_email.trim().toLowerCase()))
        try {
          history = await loadCurrentAssignmentSnapshot(supabase, today, assignmentCaseMonth, allowedAgents)
        } catch (snapshotError) {
          monthlyAssignmentError = assignmentResult.error
          console.error('Monthly assignment snapshot failed', snapshotError)
        }
      }
    }
    if (request !== latestRequest.current) return

    // Keep successful report sections visible if one expensive RPC times out.
    setAgents((agentResult.data ?? []) as AgentOption[])
    setRows(reportResult.error ? [] : (reportResult.data ?? []) as ReportRow[])
    setWeeklyRows(weeklyResult.error ? [] : (weeklyResult.data ?? []) as WeeklyReportRow[])
    setConversionRows(conversionResult.error ? [] : (conversionResult.data ?? []) as PaymentConversion[])
    setPaymentError(Boolean(conversionResult.error))
    setSaveRateRows(saveRateResult.error ? [] : (saveRateResult.data ?? []) as CircleSaveRate[])
    setSaveRateError(Boolean(saveRateResult.error))
    setProductivityRows(productivityResult.error ? [] : (productivityResult.data ?? []) as AgentReview[])
    setVisitedCustomerRows(visitedResult.error ? [] : (visitedResult.data ?? []) as VisitedCustomerCount[])
    setAgentFunnelRows(funnelResult.error ? [] : (funnelResult.data ?? []) as AgentFunnelCount[])
    setAttendanceBreakdown(attendanceResult.error ? [] : (attendanceResult.data ?? []) as AttendanceBreakdown[])
    setAssignmentCohortRows(cohortResult.error ? [] : (cohortResult.data ?? []) as AssignmentCohortRow[])
    setAssignmentCohortError(Boolean(cohortResult.error))
    setAssignmentHistory(history ?? null)

    const failed = [
      agentResult.error && tx('Agent directory', 'Direktori agen'),
      reportResult.error && tx('Overview', 'Ringkasan'),
      weeklyResult.error && tx('Weekly activity', 'Aktivitas mingguan'),
      conversionResult.error && tx('Payment conversions', 'Konversi pembayaran'),
      saveRateResult.error && tx('Circle Save Rate', 'Save Rate per Circle'),
      productivityResult.error && tx('Productivity', 'Produktivitas'),
      visitedResult.error && tx('Visited customers', 'Pelanggan dikunjungi'),
      funnelResult.error && tx('Recovery funnel', 'Funnel pemulihan'),
      attendanceResult.error && tx('Attendance breakdown','Rincian absensi'),
      cohortResult.error && tx('Date-range customer cohort','Kohort pelanggan sesuai tanggal'),
      monthlyAssignmentError && tx('Monthly assignments', 'Penugasan bulanan'),
    ].filter(Boolean)
    if (failed.length) {
      console.error('Superadmin report RPC failures', { overview: reportResult.error, weekly: weeklyResult.error, productivity: productivityResult.error, conversions: conversionResult.error, visited: visitedResult.error, monthlyAssignments: monthlyAssignmentError })
      const details = [reportResult.error && `Overview: ${reportResult.error.message}`, weeklyResult.error && `Weekly: ${weeklyResult.error.message}`, productivityResult.error && `Productivity: ${productivityResult.error.message}`].filter(Boolean)
      setError(
        tx('Some report sections could not load', 'Sebagian laporan gagal dimuat') +
        ': ' + failed.join(', ') +
        '. ' + details.join(' · ')
      )
    }
    setLoading(false)
  }, [agentEmail, assignmentCaseMonth, endDate, startDate, dailyTarget, organization, supabase, today])

  useEffect(() => {
    void load()
  }, [load])

  const organizations = useMemo(() => Array.from(new Set(
    agents.map((agent) => (agent.organization || '').trim()).filter(Boolean)
  )).sort((a, b) => a.localeCompare(b)), [agents])

  const filteredAgents = useMemo(() => organization
    ? agents.filter((agent) => (agent.organization || '').trim() === organization)
    : agents, [agents, organization])

  const visibleRows = useMemo(() => {
    if (!organization) return rows
    const allowed = new Set(
      agents
        .filter((agent) => (agent.organization || '').trim() === organization)
        .map((agent) => agent.email.toLowerCase())
    )
    return rows.filter((row) => allowed.has(row.agent_email.toLowerCase()))
  }, [agents, organization, rows])

  const visibleProductivityRows = useMemo(() => {
    if (!organization) return productivityRows
    const allowed = new Set(agents.filter(a => (a.organization || '').trim() === organization).map(a => a.email.toLowerCase()))
    return productivityRows.filter(r => allowed.has(r.agent_email.toLowerCase()))
  }, [agents, organization, productivityRows])

  const visibleWeeklyRows = useMemo(() => {
    if (!organization) return weeklyRows
    const allowed = new Set(
      agents
        .filter((agent) => (agent.organization || '').trim() === organization)
        .map((agent) => agent.email.toLowerCase())
    )
    return weeklyRows.filter((row) => allowed.has(row.agent_email.toLowerCase()))
  }, [agents, organization, weeklyRows])

  const totals = useMemo(() => visibleRows.reduce(
    (acc, row) => ({
      assigned: acc.assigned + Number(row.assigned_customers || 0),
      paid: acc.paid + Number(row.paid_customers || 0),
      unpaid: acc.unpaid + Number(row.unpaid_customers || 0),
      preVisits: acc.preVisits + Number(row.pre_visits || 0),
      visits: acc.visits + Number(row.visits || 0),
      attendance: acc.attendance + Number(row.attendance_days || 0),
    }),
    { assigned: 0, paid: 0, unpaid: 0, preVisits: 0, visits: 0, attendance: 0 }
  ), [visibleRows])

  // Cohort counts follow the exact selected date range and same agent/organization filters.
  const cohortTotals = useMemo(() => {
    const allowed = new Set(agents.filter(a => !organization || (a.organization || '').trim() === organization)
      .map(a => a.email.trim().toLowerCase()))
    return assignmentCohortRows.reduce((acc, row) => {
      if (!allowed.has(row.agent_email.trim().toLowerCase())) return acc
      acc.assigned += Number(row.assigned_cases || 0)
      acc.paid += Number(row.paid_by_end || 0)
      acc.unpaid += Number(row.unpaid_by_end || 0)
      acc.unknown += Number(row.payment_date_unknown || 0)
      return acc
    }, { assigned: 0, paid: 0, unpaid: 0, unknown: 0 })
  }, [agents, assignmentCohortRows, organization])

  const visitedCustomerTotal = useMemo(() => {
    const allowed = new Set(agents.filter(a => !organization || (a.organization || '').trim() === organization).map(a => a.email.toLowerCase()))
    return visitedCustomerRows.reduce((sum, r) => sum + (allowed.has(r.agent_email.toLowerCase()) ? Number(r.visited_customers || 0) : 0), 0)
  }, [agents, organization, visitedCustomerRows])

  const conversionsByEmail = useMemo(() => new Map(conversionRows.map(r=>[r.agent_email.toLowerCase(),r])), [conversionRows])

  function openLocations(agent:AgentReview) {
    setLocationAgent(agent)
    setLocationDay(endDate > today ? today : endDate)
    setLocationRows([])
    setLocationError('')
  }

  useEffect(() => {
    if (!locationAgent) return
    const selectedAgentEmail = locationAgent.agent_email.trim().toLowerCase()
    let cancelled = false
    async function loadHistory() {
      setLocationLoading(true)
      setLocationError('')
      const {data: directory, error: directoryError} = await supabase.rpc('crl_circle_agent_location_directory_v2')
      if(cancelled) return
      if(directoryError) { setLocationError(directoryError.message); setLocationLoading(false); return }
      const user = ((directory ?? []) as AuthDirectoryUser[]).find(u=>u.email?.trim().toLowerCase()===selectedAgentEmail)
      if(!user) { setLocationRows([]); setLocationError(tx('No GPS account associated with this agent.','Akun GPS agen tidak ditemukan.')); setLocationLoading(false); return }
      const start = locationDay + 'T00:00:00+07:00'
      const end = new Date(new Date(start).getTime()+86400000).toISOString()
      const {data,error} = await supabase.from('agent_location_history')
        .select('latitude,longitude,accuracy_meters,captured_at')
        .eq('agent_user_id',user.id)
        .gte('captured_at',start).lt('captured_at',end)
        .order('captured_at',{ascending:true}).limit(1000)
      if(cancelled) return
      if(error) {setLocationError(error.message);setLocationRows([])}
      else setLocationRows(((data??[]) as HistoryPoint[]).filter(p=>Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)))
      setLocationLoading(false)
    }
    void loadHistory()
    return ()=>{cancelled=true}
  },[locationAgent,locationDay,supabase])

  const inOrg=(email:string)=>!organization||agents.some(a=>a.email.toLowerCase()===email.toLowerCase()&&(a.organization||'').trim()===organization)
  const visibleFunnel=agentFunnelRows.filter(r=>inOrg(r.agent_email))
  const visibleAttendance=attendanceBreakdown.filter(r=>inOrg(r.agent_email))
  const visiblePayments=conversionRows.filter(r=>inOrg(r.agent_email))
  const visibleVisited=visitedCustomerRows.filter(r=>inOrg(r.agent_email))
  const funnelByEmail=new Map(visibleFunnel.map(r=>[r.agent_email.toLowerCase(),r]))
  const attendanceByEmail=new Map(visibleAttendance.map(r=>[r.agent_email.toLowerCase(),r]))
  const visitedByEmail=new Map(visibleVisited.map(r=>[r.agent_email.toLowerCase(),r]))
  const portfolioInfo=[
    {group:'Portfolio',title:tx('Assigned in range','Ditugaskan dalam periode'),value:assignmentCohortError?null:cohortTotals.assigned,description:tx('Unique CRL cases received by agents within the selected start/end dates','Kasus CRL unik yang diterima agen pada tanggal mulai–akhir yang dipilih')},
    {group:'Portfolio',title:tx('Not paid by end','Belum bayar hingga akhir'),value:assignmentCohortError?null:cohortTotals.unpaid,description:tx('Assigned in range, with no confirmed paid payment by end date','Ditugaskan dalam periode, tanpa pembayaran terkonfirmasi sampai tanggal akhir')},
    {group:'Recovery',title:tx('Paid by end','Bayar hingga akhir'),value:assignmentCohortError?null:cohortTotals.paid,description:tx('Assigned in range, with dated paid payment on or before end date','Ditugaskan dalam periode dan pembayaran lunas bertanggal sampai tanggal akhir')},
    ...(cohortTotals.unknown > 0 && !assignmentCohortError ? [{group:'Recovery',title:tx('Payment date missing','Tanggal bayar kosong'),value:cohortTotals.unknown,description:tx('Marked paid, but payment date is missing; historical timing is unknown','Ditandai lunas, tetapi tanggal pembayaran kosong sehingga waktunya tidak dapat dipastikan')}] : []),
    {group:'Field Activity',title:'Pre-Visits',value:totals.preVisits,description:tx('Recorded pre-visit submissions within period','Pengisian pre-visit selama periode')},
    {group:'Field Activity',title:tx('Unique visited','Pelanggan dikunjungi'),value:visitedCustomerTotal,description:tx('Distinct CRL cases per agent in period','Kasus CRL unik per agen dalam periode')},
    {group:'Field Activity',title:tx('Total visits','Total kunjungan'),value:totals.visits,description:tx('Includes follow-up and repeat visits','Termasuk kunjungan ulang')},
    {group:'Attendance',title:tx('Attendance days','Hari hadir'),value:totals.attendance,description:tx('Total agent-days with attendance records','Total hari hadir dari seluruh agen')},
  ]
  const printWeeks=Array.from(visibleWeeklyRows.reduce((map,row)=>{
    const current=map.get(row.week_start)??{start:row.week_start,end:row.week_end,pv:0,visits:0}
    current.pv+=Number(row.pre_visits||0);current.visits+=Number(row.visits||0)
    map.set(row.week_start,current);return map
  },new Map<string,{start:string;end:string;pv:number;visits:number}>()).values()).sort((a,b)=>a.start.localeCompare(b.start))
  const printMax=Math.max(1,...printWeeks.flatMap(w=>[w.pv,w.visits]))
  const printX=(i:number)=>printWeeks.length===1?360:65+i*600/(printWeeks.length-1)
  const printY=(n:number)=>214-170*n/printMax
  const printLine=(key:'pv'|'visits')=>printWeeks.map((w,i)=>`${printX(i)},${printY(w[key])}`).join(' ')
  const months = assignmentMonths(startDate, endDate, today, assignmentHistory, locale)
  const monthlyAssignmentRows = visibleProductivityRows.map(agent => ({
    agent,
    counts: months.map(month => assignmentCount(assignmentHistory, agent.agent_email, month)),
  }))
  const assignmentsCoverage = assignmentHistory
    ? `${assignmentCoverageNote(assignmentHistory, locale)} ${tx(
      '* Partial month. Blank cells indicate unavailable history.',
      '* Data sebagian bulan. Sel kosong berarti data belum tersedia.',
    )}`
    : tx('Monthly assignment history is unavailable.', 'Riwayat penugasan bulanan tidak tersedia.')
  const exportAgentRows=visibleProductivityRows.map(r=>{
    const key=r.agent_email.toLowerCase(),fu=funnelByEmail.get(key),att=attendanceByEmail.get(key),v=visitedByEmail.get(key),pay=conversionsByEmail.get(key)
    const met=Number(fu?.unique_met||0),ptp=Number(fu?.unique_ptp||0),unique=Number(v?.visited_customers||0),paid=Number(pay?.paid_after_visit||0)+Number(pay?.paid_after_previsit||0)
    return {r,fu,att,unique,met,ptp,paid,paidInvoiceAmount:Number(pay?.paid_invoice_amount||0),
      record:[r.agent_name||'',r.agent_email,fu?.unique_previsits||0,r.total_visits,unique,met,ptp,paid,Number(pay?.paid_invoice_amount||0),
      r.attendance_days,att?.on_time_days||0,att?.late_days||0,att?.sick_days||0,att?.permission_days||0,
      r.no_activity_attendance_days,r.missing_checkout_days,r.long_gap_days,
      r.visits_per_attendance_day??'',r.target_attainment??'',
      unique? (met/unique*100).toFixed(1):'',met?(ptp/met*100).toFixed(1):'',unique?(paid/unique*100).toFixed(1):'',
      r.first_pre_visit||'',r.first_visit||'',r.review]}
  })
  function downloadCsv() {
    const agentColumns=['Agent','Email','Unique Pre-Visit','Total Visits','Unique Visited','Unique Met','Unique P2P','Paid After Activity','Total Paid Outstanding (Invoice Proxy, IDR)','Attendance Days','On-Time Days','Late Days','Sick Days (approved)','Permission Days (approved)','No Activity Days','Missing Checkout Days','Long Gaps >3h','Visits / Attendance Day','Target Attainment %','Meeting Rate %','P2P Rate %','Recovery Rate %','First Pre-Visit Today (WIB timestamp)','First Visit Today (WIB timestamp)','Review']
    const weeks=new Map<string,{start:string;end:string;pre:number;visits:number}>()
    for(const row of visibleWeeklyRows){const w=weeks.get(row.week_start)||{start:row.week_start,end:row.week_end,pre:0,visits:0};w.pre+=Number(row.pre_visits||0);w.visits+=Number(row.visits||0);weeks.set(row.week_start,w)}
    const weekly=[...weeks.values()].sort((a,b)=>a.start.localeCompare(b.start))
    const toCsv=(values:(string|number|null|undefined)[])=>values.map(csvCell).join(',')
    const lines=[
      toCsv(['CRL Superadmin Reports']),toCsv(['Start Date',startDate]),toCsv(['End Date',endDate]),
      toCsv(['Organization',organization||'All Organizations']),toCsv(['Agent',agentEmail||'All Agents']), '',
      toCsv(['SUMMARY KPIS']),toCsv(['Group','Metric','Value','Definition']),
      ...portfolioInfo.map(v=>toCsv([v.group,v.title,v.value,v.description])), '',
      toCsv(['AGENT FUNNEL / ATTENDANCE / PRODUCTIVITY / REVIEW']),toCsv(agentColumns),
      ...exportAgentRows.map(x=>toCsv(x.record)), '',
      toCsv(['MONTHLY ASSIGNED']), toCsv([assignmentsCoverage]),
      toCsv(['Case Month', assignmentCaseMonth || 'All']),
      toCsv(['Agent', 'Email', ...months.map(month => month.key + (month.coverage === 'partial' ? '*' : ''))]),
      ...monthlyAssignmentRows.map(({agent, counts}) => toCsv([agent.agent_name, agent.agent_email, ...counts])), '',
      toCsv(['WEEKLY PERFORMANCE TREND']),toCsv(['Week Start (clipped)','Week End (clipped)','Pre-Visits','Visits','Visits / PV (%)']),
      ...weekly.map(w=>toCsv([w.start<startDate?startDate:w.start,w.end>endDate?endDate:w.end,w.pre,w.visits,w.pre?(w.visits/w.pre*100).toFixed(1):''])),
      '',toCsv(['WEEKLY AGENT ACTIVITY (detail)']),toCsv(['Agent','Email','Week Start','Week End','Pre-Visits','Visits']),
      ...visibleWeeklyRows.map(w=>toCsv([w.agent_name||'',w.agent_email,w.week_start<startDate?startDate:w.week_start,w.week_end>endDate?endDate:w.week_end,w.pre_visits,w.visits])),
      '',toCsv(['Export notes','Monthly Assigned groups unique customers by agent and WIB calendar month. Field activity follows the selected dates.']),
      toCsv(['Export notes','Total visits include repeats; distinct cases are per agent. Paid after activity is attribution, not a strict sequential funnel.'])
    ]
    const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'})
    const url=URL.createObjectURL(blob),link=document.createElement('a')
    link.href=url
    link.download=`crl-report-${startDate}-to-${endDate}.csv`
    document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url)
  }

  return (
    <div className={`mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8 ${styles.reportRoot}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-primary">
            <FileBarChart2 className="h-5 w-5" />
            {tx('Superadmin Reports', 'Laporan Superadmin')}
          </div>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            {tx('Generate Reports', 'Buat Laporan')}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-base-content/60">
            {tx(
              'Review agent activity and current customer portfolio, then export the report to CSV or print/save as PDF.',
              'Tinjau aktivitas agen dan portofolio pelanggan saat ini, lalu ekspor laporan ke CSV atau cetak/simpan sebagai PDF.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <button type="button" className="dui-btn dui-btn-outline dui-btn-sm" onClick={() => window.print()} disabled={loading}>
            <Printer className="h-4 w-4" /> {tx('Print / PDF', 'Cetak / PDF')}
          </button>
          <button type="button" className="dui-btn dui-btn-primary dui-btn-sm" onClick={downloadCsv} disabled={loading || (visibleRows.length === 0 && visibleProductivityRows.length === 0)}>
            <Download className="h-4 w-4" /> {tx('Download CSV', 'Unduh CSV')}
          </button>
        </div>
      </div>

      <section className="dui-card border border-base-300 bg-base-100 shadow-sm print:hidden">
        <div className="dui-card-body gap-4">
          <div className="flex items-center gap-2 font-bold"><CalendarDays className="h-5 w-5" />{tx('Report Filters', 'Filter Laporan')}</div>
          <div className="grid gap-3 md:grid-cols-6">
            <label className="dui-fieldset">
              <span className="dui-fieldset-legend">{tx('Start date', 'Tanggal mulai')}</span>
              <input type="date" className="dui-input w-full !h-12 !min-h-12" value={startDate} max={endDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label className="dui-fieldset">
              <span className="dui-fieldset-legend">{tx('End date', 'Tanggal akhir')}</span>
              <input type="date" className="dui-input w-full !h-12 !min-h-12" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
            <label className="dui-fieldset">
              <span className="dui-fieldset-legend">{tx('Organization', 'Organisasi')}</span>
              <select
                className="dui-select w-full !h-12 !min-h-12"
                value={organization}
                onChange={(e) => {
                  setOrganization(e.target.value)
                  setAgentEmail('')
                }}
              >
                <option value="">{tx('All organizations', 'Semua organisasi')}</option>
                {organizations.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="dui-fieldset">
              <span className="dui-fieldset-legend">{tx('Agent', 'Agen')}</span>
              <select className="dui-select w-full !h-12 !min-h-12" value={agentEmail} onChange={(e) => setAgentEmail(e.target.value)}>
                <option value="">{tx('All agents', 'Semua agen')}</option>
                {filteredAgents.map((agent) => <option key={agent.email} value={agent.email}>{agent.agent_name || agent.email}</option>)}
              </select>
            </label>
            <label className="dui-fieldset">
              <span className="dui-fieldset-legend">{tx('Daily visit target (optional)', 'Target kunjungan harian (opsional)')}</span>
              <input type="number" min="0" step="0.5" className="dui-input w-full !h-12 !min-h-12" placeholder="—" value={dailyTarget} onChange={e=>setDailyTarget(e.target.value)}/>
            </label>
            <div className="flex items-end">
              <button type="button" className="dui-btn dui-btn-outline w-full !h-12 !min-h-12" onClick={() => void load()} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                {tx('Refresh', 'Muat ulang')}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="text-sm font-semibold text-base-content/60">
        {tx('Period', 'Periode')}: <span className="text-base-content">{startDate} — {endDate}</span>
        {organization && <> · {tx('Organization', 'Organisasi')}: <span className="text-base-content">{organization}</span></>}
        {agentEmail && <> · {tx('Agent', 'Agen')}: <span className="text-base-content">{agentEmail}</span></>}
      </div>

      {error && <div className="dui-alert dui-alert-error"><span>{error}</span></div>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(['Portfolio','Field Activity','Attendance'] as const).map(group=><div key={group} className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-black">{group==='Portfolio'?tx('Customer Portfolio','Portofolio Pelanggan'):group==='Field Activity'?tx('Field Activity','Aktivitas Lapangan'):tx('Attendance','Kehadiran')}</h2>
          <div className="grid grid-cols-2 gap-3">{portfolioInfo.filter(k=>k.group===group).map(k=><div key={k.title} className="min-w-0 rounded-xl bg-base-200/60 p-3" title={k.description}><p className="text-xs font-semibold opacity-70">{k.title}</p><p className="mt-1 text-2xl font-black tabular-nums">{k.value == null ? '—' : k.value.toLocaleString('id-ID')}</p></div>)}</div>
        </div>)}
      </section>

      <section className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-black">{tx('Recovery Outcome','Hasil Pemulihan')}</h2>
        <div className="grid grid-cols-1 gap-3">
          {portfolioInfo.filter(k=>k.group==='Recovery' && k.title===tx('Paid by end','Bayar hingga akhir')).map(k=>
            <div key={k.title} className="w-full rounded-xl bg-base-200/60 p-4" title={k.description}>
              <p className="text-xs font-semibold opacity-70">{k.title}</p>
              <p className="mt-2 text-3xl font-black tabular-nums">{k.value == null ? '—' : k.value.toLocaleString('id-ID')}</p>
            </div>
          )}
        </div>
        <div className="mt-4">
          <h3 className="mb-3 text-sm font-bold">{tx('Save by CRL by Circle','Save by CRL per Circle')}</h3>
          {saveRateError ? <p role="alert" className="text-xs text-error">{tx('Circle Save Rate is unavailable.','Save Rate per Circle tidak tersedia.')}</p>
            : loading ? <p className="text-xs opacity-60">{tx('Loading Save Rate…','Memuat Save Rate…')}</p>
            : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {saveRateRows.map(item=><div key={item.circle_name} className={`rounded-xl border p-4 ${item.circle_name === 'Overall' ? 'border-primary/30 bg-primary/10 text-base-content' : 'border-emerald-200 bg-emerald-50/70 text-emerald-950'}`}>
                  <p className="text-xs font-bold">{item.circle_name === 'Overall' ? tx('Overall Save Rate','Save Rate Keseluruhan') : item.circle_name}</p>
                  <p className="mt-2 text-2xl font-black tabular-nums">{item.save_rate_pct == null ? '—' : Number(item.save_rate_pct).toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2})+'%'}</p>
                  <p className="mt-1 text-xs">{Number(item.saved_customers).toLocaleString('id-ID')} / {Number(item.engaged_customers).toLocaleString('id-ID')} {tx('saved / contacted','terselamatkan / dihubungi')}</p>
                </div>)}
                {saveRateRows.length===0 && <p className="text-xs opacity-60">{tx('No Circle data for this period.','Tidak ada data Circle pada periode ini.')}</p>}
              </div>}
        </div>
        {portfolioInfo.filter(k=>k.group==='Recovery' && k.title!==tx('Paid by end','Bayar hingga akhir')).map(k=>
          <div key={k.title} className="mt-3 rounded-xl bg-base-200/60 p-3" title={k.description}>
            <p className="text-xs font-semibold opacity-70">{k.title}</p>
            <p className="mt-1 text-xl font-black tabular-nums">{k.value == null ? '—' : k.value.toLocaleString('id-ID')}</p>
          </div>
        )}
      </section>
      <AgentProductivityReview
        rows={visibleProductivityRows}
        funnel={agentFunnelRows.filter(r => !organization || agents.some(a => a.email.toLowerCase() === r.agent_email.toLowerCase() && (a.organization || '').trim() === organization))}
        visited={visitedCustomerRows.filter(r => !organization || agents.some(a => a.email.toLowerCase() === r.agent_email.toLowerCase() && (a.organization || '').trim() === organization))}
        payments={conversionRows.filter(r => !organization || agents.some(a => a.email.toLowerCase() === r.agent_email.toLowerCase() && (a.organization || '').trim() === organization))}
        paymentError={paymentError}
        loading={loading}
        locale={locale}
        dailyTarget={dailyTarget}
        attendanceBreakdown={visibleAttendance}
        startDate={startDate}
        endDate={endDate}
        assignmentMonths={months}
        assignmentHistory={assignmentHistory}
        assignmentCaseMonth={assignmentCaseMonth}
        onAssignmentCaseMonthChange={setAssignmentCaseMonth}
        onOpenLocations={openLocations}
      />
      <section className={styles.printReport} aria-label={tx('Printable CRL Report','Laporan CRL untuk dicetak')}>
        <header className={styles.printHeader}>
          <div><h1>CRL Field Operations</h1><p>{tx('Superadmin Performance Report','Laporan Kinerja Superadmin')}</p></div>
          <div className={styles.printMeta}><strong>{startDate} — {endDate}</strong><span>{organization || tx('All organizations','Semua organisasi')} · {agentEmail || tx('All agents','Semua agen')}</span><span>{tx('Reporting time zone','Zona waktu pelaporan')}: WIB (UTC+7)</span></div>
        </header>
        <h2>{tx('Performance overview','Ringkasan kinerja')}</h2>
        <div className={styles.printMetrics}>{portfolioInfo.map(k=><article key={k.group+k.title}><small>{k.group}</small><b>{k.title}</b><strong>{k.value == null ? '—' : k.value.toLocaleString('id-ID')}</strong></article>)}</div>
        <h2>{tx('Agent performance and operational review','Kinerja agen dan evaluasi operasional')}</h2>
        <p className={styles.printNote}>{tx('Field activity and payment attribution follow the selected dates. Total visits include repeat visits.','Aktivitas dan atribusi pembayaran mengikuti tanggal yang dipilih. Total kunjungan termasuk kunjungan ulang.')}</p>
        <table className={styles.printTable}><thead><tr>{['Agent','PV unique','Visits','Visit unique','Met','P2P','Paid after activity','Paid Invoice (IDR)','Attend','On time','Late','Sick','Permission','No activity','Missing checkout','Gaps >3h'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{exportAgentRows.map(({r,fu,att,unique,met,ptp,paid,paidInvoiceAmount})=><tr key={r.agent_email}>{[r.agent_name||r.agent_email,fu?.unique_previsits||0,r.total_visits,unique,met,ptp,paid,paidInvoiceAmount,r.attendance_days,att?.on_time_days||0,att?.late_days||0,att?.sick_days||0,att?.permission_days||0,r.no_activity_attendance_days,r.missing_checkout_days,r.long_gap_days].map((value,i)=><td key={i}>{value}</td>)}</tr>)}</tbody>
        </table>
        <h2>{tx('Monthly Assigned', 'Penugasan Bulanan')}</h2>
        <p className={styles.printNote}>{assignmentsCoverage} {assignmentCaseMonth && `Case month ${assignmentCaseMonth}.`}</p>
        <table className={styles.printTable}>
          <thead><tr><th>{tx('Agent', 'Agen')}</th>{months.map(month =>
            <th key={month.key}>{month.label}{month.coverage === 'partial' ? '*' : ''}</th>
          )}</tr></thead>
          <tbody>{monthlyAssignmentRows.map(({agent, counts}) => (
            <tr key={agent.agent_email}>
              <td>{agent.agent_name || agent.agent_email}</td>
              {counts.map((count, index) => <td key={months[index].key}>{count}</td>)}
            </tr>
          ))}</tbody>
        </table>
        <h2 className={styles.breakBefore}>{tx('Weekly performance trend','Tren kinerja mingguan')}</h2>
        {printWeeks.length>0&&<div className={styles.printChart}>
          <div className={styles.printLegend}><span><i style={{background:'#ed008c'}}/>Pre-Visits</span><span><i style={{background:'#7c3bc4'}}/>Visits</span></div>
          <svg viewBox="0 0 720 253" role="img" aria-label={tx('Weekly Pre-Visit and Visit line chart','Grafik garis Pra-Kunjungan dan Kunjungan mingguan')}>
            {[0,0.25,0.5,0.75,1].map(t=><g key={t}><line x1="55" x2="680" y1={214-170*t} y2={214-170*t} stroke="#dedede" strokeWidth="1"/><text x="47" y={218-170*t} textAnchor="end" fontSize="11" fill="#555">{Math.round(t*printMax)}</text></g>)}
            <polyline points={printLine('pv')} fill="none" stroke="#ed008c" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
            <polyline points={printLine('visits')} fill="none" stroke="#7c3bc4" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
            {printWeeks.map((w,i)=><g key={w.start}><circle cx={printX(i)} cy={printY(w.pv)} r="4" fill="#ed008c"/><circle cx={printX(i)} cy={printY(w.visits)} r="4" fill="#7c3bc4"/><text x={printX(i)} y="238" textAnchor="middle" fontSize="11" fill="#333">{i+1}</text></g>)}
          </svg>
          <p>{tx('Week numbers correspond to the table below.','Nomor minggu sesuai tabel di bawah.')}</p>
        </div>}
        <table className={styles.printTable}><thead><tr><th>{tx('Week','Minggu')}</th><th>Pre-Visits</th><th>Visits</th><th>Visits / PV</th></tr></thead><tbody>{[...new Map(visibleWeeklyRows.map(r=>[r.week_start,r.week_end])).entries()].sort(([a],[b])=>a.localeCompare(b)).map(([start,end])=>{const matched=visibleWeeklyRows.filter(r=>r.week_start===start);const pv=matched.reduce((sum,r)=>sum+Number(r.pre_visits||0),0);const visits=matched.reduce((sum,r)=>sum+Number(r.visits||0),0);return <tr key={start}><td>{start<startDate?startDate:start} — {end>endDate?endDate:end}</td><td>{pv}</td><td>{visits}</td><td>{pv?(100*visits/pv).toFixed(1)+'%':'—'}</td></tr>})}</tbody></table>
        <p className={styles.printNote}>{tx('Visits / Pre-Visits is an activity ratio, not a sequential customer conversion rate. Partial weeks are clipped to the selected date range.','Visits / Pre-Visits adalah rasio aktivitas, bukan konversi pelanggan berurutan. Minggu parsial dibatasi rentang tanggal yang dipilih.')}</p>
        <footer className={styles.printFooter}>CRL Field Operations · {startDate} — {endDate} · {tx('Confidential internal report','Laporan internal terbatas')}</footer>
      </section>
      <WeeklyAgentActivity rows={visibleWeeklyRows} loading={loading} locale={locale} startDate={startDate} endDate={endDate}
        funnel={agentFunnelRows.filter(r => !organization || agents.some(a => a.email.toLowerCase() === r.agent_email.toLowerCase() && (a.organization || '').trim() === organization))}
        payments={conversionRows.filter(r => !organization || agents.some(a => a.email.toLowerCase() === r.agent_email.toLowerCase() && (a.organization || '').trim() === organization))}
        visited={visitedCustomerRows.filter(r => !organization || agents.some(a => a.email.toLowerCase() === r.agent_email.toLowerCase() && (a.organization || '').trim() === organization))}
        productivity={visibleProductivityRows}
        comparisonEnd={today}
      />

      {locationAgent && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 print:hidden" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setLocationAgent(null)}}>
        <section role="dialog" aria-modal="true" aria-label={tx('Agent GPS Movement','Pergerakan GPS Agen')} className="dui-card max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-base-100 shadow-xl">
          <div className="dui-card-body gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold">{locationAgent.agent_name || locationAgent.agent_email}</h2><p className="text-xs text-base-content/60">{tx('Recorded GPS movement by timestamp (WIB)','Pergerakan GPS berdasarkan waktu (WIB)')}</p></div>
              <div className="flex items-center gap-2">
                <input type="date" className="dui-input dui-input-sm" aria-label={tx('Movement date','Tanggal pergerakan')} min={startDate} max={endDate > today ? today : endDate} value={locationDay} onChange={e=>setLocationDay(e.target.value)}/>
                <button type="button" className="dui-btn dui-btn-ghost dui-btn-sm" onClick={()=>setLocationAgent(null)}><X className="h-4 w-4"/>{tx('Close','Tutup')}</button>
              </div>
            </div>
            {locationError && <p role="alert" className="text-sm text-error">{locationError}</p>}
            {locationLoading ? <p className="p-6">{tx('Loading GPS points...','Memuat titik GPS...')}</p>
            : locationRows.length ? <>
              <AgentMovementMap points={locationRows} locale={locale}/>
              <div className="flex flex-wrap items-center gap-3 text-xs"><span>🔵 {tx('First','Awal')}</span><span>🟣 {tx('Intermediate','Pertengahan')}</span><span>🔴 {tx('Latest','Terakhir')}</span><span>🟠 {tx('Low accuracy','Akurasi rendah')}</span><strong>{locationRows.length} {tx('recorded points','titik terekam')}</strong></div>
              <div className="max-h-48 overflow-auto"><table className="dui-table dui-table-xs"><thead><tr><th>#</th><th>{tx('Time (WIB)','Waktu (WIB)')}</th><th>Latitude</th><th>Longitude</th><th>{tx('Accuracy','Akurasi')}</th></tr></thead><tbody>{locationRows.map((p,i)=><tr key={p.captured_at+'-'+i}><td>{i+1}</td><td>{new Date(p.captured_at).toLocaleString(locale==='id'?'id-ID':'en-GB',{timeZone:'Asia/Jakarta',hour12:false})}</td><td>{p.latitude.toFixed(6)}</td><td>{p.longitude.toFixed(6)}</td><td>{p.accuracy_meters==null?'—':Math.round(p.accuracy_meters)+' m'}</td></tr>)}</tbody></table></div>
            </> : !locationLoading && !locationError ? <p className="p-6 text-sm">{tx('No recorded GPS points for this date.','Tidak ada titik GPS tercatat pada tanggal ini.')}</p> : null}
          </div>
        </section>
      </div>}
      <p className="text-xs text-base-content/60">{tx('Paid after visit/previsit is attributed to the most recent eligible activity, preferring a prior visit, when payment_date exists and payment happened afterward. The selected date range applies to the activity date.','Pembayaran setelah visit/previsit diatribusikan ke aktivitas terkait (mendahulukan visit), jika payment_date tersedia dan pembayaran terjadi setelahnya. Rentang tanggal berlaku pada tanggal aktivitas.')}</p>
      <p className="text-xs text-base-content/60">{tx('Target attainment is blank until a daily visit target is entered. Missing checkout excludes today. Long gap means more than 3 hours between check-in and successive recorded pre-visit/visit events, not proof of inactivity.', 'Pencapaian target kosong sampai target harian diisi. Checkout hilang tidak menghitung hari ini. Jeda >3 jam dihitung dari check-in dan antar aktivitas pra-kunjungan/kunjungan yang tercatat, bukan bukti tidak bekerja.')}</p>

      <p className="text-xs text-base-content/50">
        {tx(
          'Portfolio cards show the cohort assigned within the selected dates. Paid is verified through the end date; undated payments are displayed separately. Older transfer history may be incomplete. Field activity and attendance also follow selected dates (WIB).',
          'Kartu portofolio menampilkan customer yang ditugaskan pada rentang tanggal dipilih. Pembayaran diverifikasi sampai tanggal akhir; pembayaran tanpa tanggal ditampilkan terpisah. Riwayat transfer lama bisa tidak lengkap. Aktivitas dan absensi mengikuti tanggal laporan (WIB).'
        )}
      </p>
    </div>
  )
}

