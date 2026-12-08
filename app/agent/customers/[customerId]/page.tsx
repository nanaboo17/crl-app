import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BadgeCheck, BellRing, Building2, CheckCircle2, ClipboardList, ExternalLink, MapPin, Sparkles, Store, UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase-server'
import SuperadminPageHeader from '@/components/superadmin/SuperadminPageHeader'
import UpfrontDiscount30Card from '@/components/UpfrontDiscount30'
import { getLocale } from '@/lib/i18n/server'
import { translate } from '@/lib/i18n'
import { allMessages } from '@/lib/i18n/messages'
import FollowUpPanel from './FollowUpPanel'
import SensitiveCustomerData from './SensitiveCustomerData'
import CustomerSpeedPanel from './CustomerSpeedPanel'
import styles from './page.module.css'

const TIMEZONE = 'Asia/Jakarta'
const COMPLAINT_WEB_URL = 'https://script.google.com/macros/s/AKfycbxttere4OHOIDIj9jE5TJ5Ay9Rljps51QqiIjFFD0Bq6B8NAHaN_F7tLXlGHMXfYjaS/exec'

function complaintCustomerName(value: unknown) {
  const clean = String(value || '').trim()
  if (!clean) return 'CRL -'
  return clean.toUpperCase().startsWith('CRL - ') ? clean : `CRL - ${clean}`
}

export default async function AgentCustomerDetailPage({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params
  const supabase = await createClient()
  const locale = await getLocale()
  const t = (key: string, params?: Record<string, string | number>) => translate(locale, allMessages, key, params)
  const tx = (en: string, id: string) => (locale === 'id' ? id : en)
  const formatWibDateTime = (value: string | null) => value ? `${new Date(value).toLocaleString(locale === 'id' ? 'id-ID' : 'en-GB', { timeZone: TIMEZONE, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })} WIB` : '-'

  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login')
  const email = user.email.trim().toLowerCase()
  const { data: agent } = await supabase.from('agents').select('role, active').eq('email', email).maybeSingle()
  if (!agent || !agent.active || agent.role !== 'agent') redirect('/auth/route')

  const decodedCustomerId = decodeURIComponent(customerId)
  const customerLookupColumn = /^CRL\d{8}$/.test(decodedCustomerId) ? 'crl_id' : 'customer_id'
  const { data: customer, error } = await supabase.from('customers').select('*').eq(customerLookupColumn, decodedCustomerId).eq('agent_email', email).eq('actionable', true).maybeSingle()
  if (error) return <ErrorBlock message={error.message} backHref="/agent/customers" t={t} />
  if (!customer) return <ErrorBlock message={t('agent.customer.notFound')} backHref="/agent/customers" t={t} />

  const [{ data: preVisits }, { data: visits }, { data: followups }] = await Promise.all([
    supabase.from('pre_visits').select('previsit_id,previsit_status,created_at,updated_at,appointment_date,rescheduled_contact_date,reschedule_date,contact_result').eq('crl_id', customer.crl_id).eq('agent_email', email).order('created_at', { ascending: false }),
    supabase.from('visits').select('visit_id,visit_date,visit_status_kunjungan,conversation_result,visit_result').eq('crl_id', customer.crl_id).eq('agent_email', email).order('visit_date', { ascending: false }),
    supabase.from('customer_followups').select('followup_id,due_at,note,status,created_at,completed_at').eq('crl_id', customer.crl_id).eq('agent_email', email).order('due_at', { ascending: true }),
  ])

  const preVisit = preVisits?.[0] ?? null
  const visit = visits?.[0] ?? null
  const formatDate = (value: string | null) => value ? new Date(value).toLocaleDateString('id-ID', { timeZone: TIMEZONE }) : '-'
  const formatMoney = (value: number | string | null) => `Rp${Number(value ?? 0).toLocaleString('id-ID')}`
  const priority = customer.priority_rank
  const days = customer.days_left_to_churn
  const area = customer.sub_district || customer.district || customer.city || '-'
  const customerRouteId = customer.crl_id
  const preVisitHref = `/agent/customers/${encodeURIComponent(customerRouteId)}/pre-visit`
  const prefixedComplaintName = complaintCustomerName(customer.customer_name)

  const complaintParams = new URLSearchParams({
    billingId: String(customer.customer_id || ''),
    customerName: prefixedComplaintName,
    name: prefixedComplaintName,
    city: String(customer.city || ''),
    phone: String(customer.phone_number || ''),
    phoneNum: String(customer.phone_number || ''),
    caseDetail: 'CRL - ',
    locale,
  })
  const complaintHref = `${COMPLAINT_WEB_URL}?${complaintParams.toString()}`

  const preVisitTimeline = (preVisits || []).flatMap((row: any) => {
    const items = []
    if (row.created_at) items.push({ at: row.created_at, title: tx('Pre-visit submitted', 'Pre-visit dikirim'), detail: row.previsit_status || row.contact_result || '' })
    if (row.appointment_date) items.push({ at: row.appointment_date, title: tx('Appointment scheduled', 'Janji kunjungan dijadwalkan'), detail: row.previsit_status || '' })
    const rescheduleAt = row.reschedule_date || row.rescheduled_contact_date
    if (rescheduleAt) items.push({ at: rescheduleAt, title: tx('Follow-up contact scheduled', 'Kontak tindak lanjut dijadwalkan'), detail: row.contact_result || '' })
    return items
  })

  const timeline = [
    customer.assignment_date ? { at: customer.assignment_date, title: tx('Customer assigned', 'Pelanggan ditugaskan'), detail: email } : null,
    ...preVisitTimeline,
    ...(visits || []).map((v) => ({ at: v.visit_date, title: tx('Visit submitted', 'Kunjungan dikirim'), detail: `${v.visit_id} · ${v.visit_result || v.visit_status_kunjungan || v.conversation_result || ''}` })),
    ...(followups || []).map((row: any) => ({ at: row.due_at, title: row.status === 'completed' ? tx('Follow-up completed', 'Tindak lanjut selesai') : tx('Follow-up reminder', 'Pengingat tindak lanjut'), detail: row.note })),
  ].filter(Boolean).sort((a: any, b: any) => new Date(a.at).getTime() - new Date(b.at).getTime()) as { at: string; title: string; detail: string }[]

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 sm:p-6 lg:p-8">
      <SuperadminPageHeader breadcrumbs={[{ label: t('agent.customer.breadcrumbAgent'), href: '/agent', icon: UserRound }, { label: t('agent.customer.breadcrumbCustomers'), href: '/agent/customers', icon: Building2 }, { label: customer.customer_name }]} title={customer.customer_name} description={`${customer.customer_id} · ${area}`} />
      <section aria-label={t('agent.customer.summaryAria')} className="dui-stats dui-stats-vertical sm:dui-stats-horizontal w-full overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm"><div className="dui-stat"><div className="dui-stat-title">{t('agent.customer.statPriority')}</div><div className={`dui-stat-value ${priority < 3 ? 'text-error' : priority === 3 ? 'text-warning' : ''}`}>{priority ?? '-'}</div></div><div className="dui-stat"><div className="dui-stat-title">{t('agent.customer.statDaysToChurn')}</div><div className={`dui-stat-value ${days !== null && days <= 7 ? 'text-error' : ''}`}>{days ?? '-'}</div></div><div className="dui-stat"><div className="dui-stat-title">{t('agent.customer.statVisitStatus')}</div><div className="dui-stat-value text-2xl">{visit ? <CheckCircle2 className="inline-block h-8 w-8 text-success" /> : <MapPin className="inline-block h-8 w-8 text-primary" />}</div><div className="dui-stat-desc">{visit ? t('agent.customer.visited') : t('agent.customer.notVisited')}</div></div></section>
      <UpfrontDiscount30Card customer={customer} locale={locale}/>
      {visit ? <div className="dui-alert dui-alert-success"><CheckCircle2 className="h-5 w-5 shrink-0" /><span>{t('agent.customer.visitComplete')}{visit.visit_date ? ` · ${formatWibDateTime(visit.visit_date)}` : ''}{visit.visit_status_kunjungan ? ` · ${visit.visit_status_kunjungan}` : ''}</span></div> : <div className="dui-alert dui-alert-info"><MapPin className="h-5 w-5 shrink-0" /><span>{t('agent.customer.visitTimeDue')}</span></div>}
      {customer.is_reengagement === true && String(customer.payment_status || '').toLowerCase() !== 'paid' && (
        <section aria-label={tx('Re-engagement actions','Aksi Re-engagement')} className="dui-card border border-warning/30 bg-base-100 shadow-sm">
          <div className="dui-card-body gap-3">
            <div>
              <span className="dui-badge dui-badge-warning dui-badge-soft">Re-engagement</span>
              <h2 className="mt-2 text-base font-bold">{tx('Continue customer recovery','Lanjutkan pemulihan pelanggan')}</h2>
              <p className="mt-1 text-sm text-base-content/65">{tx('Record a new contact attempt or another physical visit. Existing pre-visits and visits remain in the history.','Catat percobaan kontak baru atau kunjungan lapangan ulang. Riwayat pra-kunjungan dan kunjungan sebelumnya tetap tersimpan.')}</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Link href={preVisitHref+'?reengagement=1'} className="dui-btn dui-btn-outline w-full gap-2"><ClipboardList className="h-5 w-5" />{tx('New Pre-Visit','Pra-Kunjungan Baru')}</Link>
              <Link href={`/agent/customers/${encodeURIComponent(customerRouteId)}/visit?reengagement=1`} className="dui-btn dui-btn-primary w-full gap-2"><MapPin className="h-5 w-5" />{tx('New Field Visit','Kunjungan Lapangan Baru')}</Link>
            </div>
          </div>
        </section>
      )}
      <section className={styles.timelineCard}><div className={styles.sectionHeading}><BellRing /><div><h2>{tx('Customer timeline', 'Linimasa pelanggan')}</h2><p>{tx('Assignment, pre-visit, visit and follow-up activity in one place.', 'Penugasan, pre-visit, kunjungan, dan tindak lanjut dalam satu tempat.')}</p></div></div><div className={styles.timeline}>{timeline.map((item, index) => <div className={styles.timelineItem} key={`${item.at}-${index}`}><div className={styles.timelineRail}><span className={styles.timelineDot} />{index < timeline.length - 1 && <span className={styles.timelineLine} />}</div><div className={styles.timelineContent}><strong>{item.title}</strong><span>{formatWibDateTime(item.at)}</span>{item.detail && <span>{item.detail}</span>}</div></div>)}</div></section>
      <FollowUpPanel customerId={customer.customer_id} crlId={customer.crl_id} agentEmail={email} initialRows={(followups || []).map((row: any) => ({ followup_id: row.followup_id, due_at: row.due_at, note: row.note, status: row.status }))} locale={locale} />

      <CustomerSpeedPanel customerId={customer.customer_id} crlId={customer.crl_id} routeId={customerRouteId} currentSpeed={customer.speed == null ? null : Number(customer.speed)} initialDownload={customer.speed_test_download_mbps == null ? null : Number(customer.speed_test_download_mbps)} initialUpload={customer.speed_test_upload_mbps == null ? null : Number(customer.speed_test_upload_mbps)} />

      <SensitiveCustomerData customerId={customer.customer_id} crlId={customer.crl_id} agentEmail={email} locale={locale} contactItems={[[t('agent.customer.phoneMain'), customer.phone_number],[t('agent.customer.phoneAlt1'), customer.alternative_phone_1],[t('agent.customer.phoneAlt2'), customer.alternative_phone_2],[t('agent.customer.phoneAlt3'), customer.alternative_phone_3],[t('agent.customer.address'), customer.service_address]]} locationItems={[[t('agent.customer.region'), customer.region],[t('agent.customer.city'), customer.city],[t('agent.customer.district'), customer.district],[t('agent.customer.subDistrict'), customer.sub_district]]} canStartPreVisit={!visit && !preVisit} preVisitHref={preVisitHref} initiallyUnlocked={Boolean(preVisit)} />

      <section className="dui-card border border-base-300 bg-base-100 shadow-sm"><div className="dui-card-body gap-3"><div><h2 className="text-base font-bold">{tx('Customer Complaint', 'Komplain Pelanggan')}</h2><p className="text-sm text-base-content/60">{tx('Name, city, BA ID and phone number will be prefilled in the complaint form.', 'Nama, kota, BA ID, dan nomor telepon akan terisi otomatis di form komplain.')}</p></div><a href={complaintHref} className="dui-btn dui-btn-primary w-full gap-2"><ExternalLink className="h-5 w-5" />{tx('Create / Check Customer Complaint', 'Buat / Cek Komplain Pelanggan')}</a></div></section>

      <InfoCard title={t('agent.customer.cardSales')} icon={Store}><InfoGrid t={t} items={[[tx('Package Name', 'Nama Paket'), customer.product],[t('agent.customer.aeName'), customer.ae_name],[t('agent.customer.tlName'), customer.tl_name],[t('agent.customer.smName'), customer.sm_name],[t('agent.customer.salesChannel'), customer.sales_channel],[t('agent.customer.billingCycle'), customer.billing_cycle]]} /></InfoCard>
      <InfoCard title={t('agent.customer.cardBilling')} icon={Building2}><InfoGrid t={t} items={[[t('agent.customer.invoiceDate'), formatDate(customer.invoice_date)],[t('agent.customer.dueDate'), formatDate(customer.payment_due_date)],[t('agent.customer.suspensionDate'), formatDate(customer.suspension_date)],[t('agent.customer.estimatedChurn'), formatDate(customer.estimated_churn_date)],[t('agent.customer.invoiceAmount'), formatMoney(customer.invoice_amount)],[t('agent.customer.paymentStatus'), customer.payment_status ? customer.payment_status.toUpperCase() : t('agent.customer.notSet')],[t('agent.customer.tenure'), customer.customer_tenure],[t('agent.customer.visitStatus'), customer.visit_status || t('agent.customer.notStarted')]]} /></InfoCard>
      <InfoCard title={t('agent.customer.cardOffer')} icon={Sparkles}><InfoGrid t={t} items={[[t('agent.customer.recommendedOffer'), customer.recommended_offer],[t('agent.customer.maximumOffer'), customer.maximum_offer]]} /></InfoCard>

      {visit ? (<section className="dui-card border border-base-300 bg-base-100 shadow-sm"><div className="dui-card-body"><Link href={`/agent/customers/${encodeURIComponent(customerRouteId)}/visit-result`} className="dui-btn dui-btn-primary w-full"><BadgeCheck className="h-5 w-5" />{t('agent.customer.viewVisitResult')}</Link><Link href={`/agent/customers/${encodeURIComponent(customerRouteId)}/visit`} className="dui-btn dui-btn-outline w-full"><MapPin className="h-5 w-5" />{tx('Record another visit', 'Catat kunjungan lagi')}</Link></div></section>) : preVisit ? (<section className="dui-card border border-base-300 bg-base-100 shadow-sm"><div className="dui-card-body">{preVisit.previsit_status !== 'Ready for Visit' && preVisit.previsit_status !== 'Direct Visit' ? <Link href={preVisitHref} className="dui-btn dui-btn-secondary w-full"><ClipboardList className="h-5 w-5" />{t('agent.customer.continuePreVisit')}</Link> : <><div className="flex items-center gap-2 rounded-box bg-success/10 px-4 py-3 text-sm font-semibold text-success"><CheckCircle2 className="h-5 w-5" />{t('agent.customer.preVisitReady')}</div><Link href={`/agent/customers/${encodeURIComponent(customerRouteId)}/visit`} className="dui-btn dui-btn-primary w-full"><MapPin className="h-5 w-5" />{t('agent.customer.startVisit')}</Link></>}</div></section>) : null}
    </div>
  )
}

function ErrorBlock({ message, backHref, t }: { message: string; backHref: string; t: (key: string, params?: Record<string, string | number>) => string }) { return <div className="mx-auto w-full max-w-4xl p-4 sm:p-6 lg:p-8"><Link href={backHref} className="dui-btn dui-btn-ghost dui-btn-sm mb-4">{t('agent.customer.back')}</Link><div className="dui-alert dui-alert-error"><span>{message}</span></div></div> }
function InfoCard({ title, icon: Icon, children }: { title: string; icon: typeof MapPin; children: React.ReactNode }) { return <section className="dui-card border border-base-300 bg-base-100 shadow-sm"><div className="dui-card-body"><h2 className="flex items-center gap-2 text-base font-bold"><Icon className="h-5 w-5 text-primary" />{title}</h2><div className="mt-1">{children}</div></div></section> }
function InfoGrid({ t, items }: { t: (key: string, params?: Record<string, string | number>) => string; items: [string, any][] }) { const addressKey = t('agent.customer.address'); return <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">{items.map(([label, value]) => <div key={label} className={label === addressKey ? 'sm:col-span-2' : ''}><dt className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">{label}</dt><dd className="mt-1 text-sm font-medium break-words">{value === null || value === undefined || value === '' ? '-' : String(value)}</dd></div>)}</dl> }
