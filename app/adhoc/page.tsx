import Link from 'next/link'
import D3Preferences from '@/components/d3/D3Preferences'
import { getLocale } from '@/lib/i18n/server'
import { redirect } from 'next/navigation'
import { ArrowLeft, ArrowRight, ClipboardCheck, FolderKanban, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase-server'

/**
 * Ad Hoc is a project directory, not a project itself.
 * Add future project cards here without changing the Workspace picker.
 */
export default async function AdHocProjectPicker() {
  const locale = await getLocale()
  const tx = (en: string, id: string) => locale === 'id' ? id : en
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login?next=/adhoc')

  const { data: agent } = await supabase.from('agents')
    .select('agent_name,role,active')
    .ilike('email', user.email.trim().toLowerCase())
    .maybeSingle()

  if (!agent?.active) redirect('/auth/route')
  if (agent.role !== 'agent' && agent.role !== 'superadmin') redirect('/workspace')

  const projectUrl = agent.role === 'superadmin'
    ? '/d3/superadmin'
    : '/d3/agent'

  return (
    <main className="adhoc-ui relative min-h-screen overflow-hidden bg-[#f7f2ff] px-4 py-5 text-slate-900 sm:px-6 sm:py-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-fuchsia-200/60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-20 top-72 h-72 w-72 rounded-full bg-sky-200/60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-amber-100/80 blur-3xl" />

      <div className="relative mx-auto max-w-4xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link href="/workspace" className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-violet-700 shadow-sm transition hover:bg-violet-100">
            <ArrowLeft size={15} /> {tx("Workspaces","Workspace")}
          </Link>
          <div className="flex items-center gap-2"><D3Preferences /><span className="rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-[10px] font-bold tracking-wide text-amber-900">STAGING</span></div>
        </div>

        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-700 via-purple-600 to-fuchsia-500 px-5 py-5 text-white shadow-lg shadow-violet-200/60 sm:px-7 sm:py-6">
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full border-[30px] border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-[-70px] right-32 h-36 w-36 rounded-full bg-amber-300/20 blur-xl" />
          <div className="relative flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/20"><FolderKanban size={21}/></span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-100">{tx("CRL Field Operations · Ad Hoc","CRL Operasional Lapangan · Ad Hoc")}</p>
              <h1 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">{tx("Pick your next project","Pilih proyek selanjutnya")} <span aria-hidden="true">✦</span></h1>
              <p className="mt-1 max-w-lg text-xs leading-relaxed text-violet-50">{tx('Hi,','Halo,')} {agent.agent_name || 'Team Member'}! {tx('Choose a project to explore its customers and workflows.','Pilih proyek untuk melihat pelanggan dan alur kerjanya.')}</p>
            </div>
          </div>
        </section>

        <div className="mb-3 mt-5 flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="text-sm font-extrabold text-slate-900">{tx("Available projects","Proyek tersedia")}</h2><p className="text-xs text-slate-500">{tx("Choose a project to get started","Pilih proyek untuk mulai")}</p></div>
          <span className="rounded-full bg-violet-200/70 px-3 py-1 text-[11px] font-bold text-violet-800">{tx("1 project","1 proyek")}</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link href={projectUrl} className="group relative flex flex-col overflow-hidden rounded-2xl border border-violet-200/80 bg-gradient-to-br from-white via-[#fff8fe] to-[#eee9ff] p-4 shadow-md shadow-violet-100/70 transition hover:-translate-y-1 hover:border-violet-400 hover:shadow-lg hover:shadow-violet-200/60 focus-visible:outline-4 focus-visible:outline-violet-400">
            <span aria-hidden="true" className="absolute -right-7 -top-8 h-28 w-28 rounded-full bg-fuchsia-200/45" />
            <div className="relative flex items-center justify-between gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-600 text-white shadow-sm"><ClipboardCheck size={19}/></span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">{tx("Available","Tersedia")}</span>
            </div>
            <span className="relative mt-3 text-[10px] font-bold uppercase tracking-wider text-violet-600">{tx("Installation QA","QA Instalasi")}</span>
            <span className="relative mt-1 text-base font-extrabold leading-tight text-slate-900">{tx("D+3 Installation Survey","Survei Instalasi D+3")}</span>
            <span className="relative mt-2 text-xs leading-relaxed text-slate-600">{tx("Remote Survey · Field Verification · Issues &amp; Follow-up","Survei Telepon · Verifikasi Lapangan · Kendala &amp; Tindak Lanjut")}</span>
            <span className="relative mt-4 inline-flex items-center gap-2 text-xs font-extrabold text-violet-700">{tx("Open project","Buka proyek")} <ArrowRight size={15} className="transition group-hover:translate-x-1"/></span>
          </Link>
        </div>

        <p className="mt-4 flex items-start gap-2 text-[11px] text-slate-500"><ShieldCheck size={14} className="mt-0.5 shrink-0"/> {tx('Staging preview — live D+3 data and project-specific permissions are not yet configured.','Pratinjau staging — data langsung D+3 dan izin khusus proyek belum tersedia.')}</p>
      </div>
    </main>
  )
}
