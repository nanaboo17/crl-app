import Link from 'next/link'
import D3Preferences from '@/components/d3/D3Preferences'
import { getLocale } from '@/lib/i18n/server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { ArrowRight, FolderKanban, ShieldCheck, Users } from 'lucide-react'
import { rolePath, type AppRole } from '@/lib/role'

export default async function WorkspacePicker() {
  const locale = await getLocale()
  const tx = (en: string, id: string) => locale === 'id' ? id : en
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login?next=/workspace')
  const { data: agent } = await supabase.from('agents')
    .select('agent_name, role, active')
    .ilike('email', user.email.trim().toLowerCase()).maybeSingle()
  if (!agent?.active || !['agent','admin','superadmin'].includes(agent.role)) redirect('/auth/route')
  const recoveryUrl = rolePath(agent.role as AppRole)
  // Staging preview grants D+3 access to active agents and superadmins only.
  // Independent workspace membership requires a future database-backed permissions migration.
  const adHocUrl = ['agent','superadmin'].includes(agent.role) ? '/adhoc' : null
  if (!adHocUrl) redirect(recoveryUrl)

  return <main className="workspace-ui relative min-h-screen overflow-hidden bg-[#f3edff] px-4 py-6 text-slate-900 sm:py-8">
    <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-fuchsia-300/40 blur-3xl" />
    <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-16 h-96 w-96 rounded-full bg-sky-300/45 blur-3xl" />
    <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-amber-200/40 blur-3xl" />
    <div className="relative mx-auto max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-700 text-xs font-black text-white shadow-md shadow-violet-300">HiFi</span><div><p className="text-xs font-black">{tx("CRL Field Operations","CRL Operasional Lapangan")}</p><p className="text-[11px] text-slate-500">{tx("One account · Multiple workspaces","Satu akun · Banyak workspace")}</p></div></div>
        <div className="flex items-center gap-2"><D3Preferences /><span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-900">STAGING</span></div>
      </div>
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-700 via-purple-600 to-fuchsia-500 px-5 py-5 text-white shadow-lg shadow-violet-200 sm:px-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full border-[25px] border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-[-70px] right-32 h-36 w-36 rounded-full bg-amber-300/25 blur-xl" />
        <div className="relative">
          <p className="text-xs font-semibold text-violet-100">{tx('Welcome back,','Selamat datang kembali,')} {agent.agent_name || 'Team Member'}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{tx("Choose your workspace","Pilih Workspace")} <span aria-hidden="true">✦</span></h1>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-violet-50">{tx("Continue to customer recovery or choose an Ad Hoc project. Switch anytime without signing in again.","Lanjutkan pemulihan pelanggan atau pilih proyek Ad Hoc. Berpindah kapan saja tanpa login ulang.")}</p>
        </div>
      </header>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Link href={recoveryUrl} className="group relative flex flex-col overflow-hidden rounded-2xl border border-violet-200 bg-gradient-to-br from-white via-[#fbf7ff] to-[#e8deff] p-4 shadow-md shadow-violet-200/70 transition hover:-translate-y-1 hover:border-violet-400 hover:shadow-lg focus-visible:outline-4 focus-visible:outline-violet-400">
          <span aria-hidden="true" className="absolute -right-6 -top-9 h-28 w-28 rounded-full bg-violet-200/60" />
          <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-violet-600 text-white"><Users size={20}/></span>
          <span className="relative mt-3 text-[10px] font-bold uppercase tracking-wider text-violet-700">{tx("Core operations","Operasional inti")}</span>
          <span className="relative mt-1 text-lg font-extrabold">{tx("CRL Recovery","Pemulihan CRL")}</span>
          <span className="relative mt-1 text-xs leading-relaxed text-slate-600">{tx("Retention, pre-visits, field visits, churn cases, and recovery reports.","Retensi, pra-kunjungan, kunjungan lapangan, kasus churn, dan laporan pemulihan.")}</span>
          <span className="relative mt-auto flex items-center gap-2 pt-4 text-xs font-bold text-violet-700">{tx("Enter CRL Recovery","Buka Pemulihan CRL")} <ArrowRight size={15} className="transition group-hover:translate-x-1"/></span>
        </Link>
        <Link href={adHocUrl} className="group relative flex flex-col overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-[#fff9e9] via-[#fff0e9] to-[#ffe1f1] p-4 shadow-md shadow-amber-200/60 transition hover:-translate-y-1 hover:border-amber-400 hover:shadow-lg focus-visible:outline-4 focus-visible:outline-amber-400">
          <span aria-hidden="true" className="absolute -right-6 -top-9 h-28 w-28 rounded-full bg-amber-200/70" />
          <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-orange-500 text-white"><FolderKanban size={20}/></span>
          <span className="relative mt-3 text-[10px] font-bold uppercase tracking-wider text-orange-700">{tx("Project workspace","Workspace proyek")}</span>
          <span className="relative mt-1 text-lg font-extrabold">{tx("Ad Hoc Projects","Proyek Ad Hoc")}</span>
          <span className="relative mt-1 text-xs leading-relaxed text-slate-600">{tx("Pick an Ad Hoc project, including the D+3 Installation Survey.","Pilih proyek Ad Hoc, termasuk Survei Instalasi D+3.")}</span>
          <span className="relative mt-auto flex items-center gap-2 pt-4 text-xs font-bold text-orange-700">{tx("Select a project","Pilih proyek")} <ArrowRight size={15} className="transition group-hover:translate-x-1"/></span>
        </Link>
      </div>
      <p className="mt-4 flex items-start gap-2 text-[11px] text-slate-500"><ShieldCheck size={15} className="shrink-0"/> {tx('Your role is preserved across workspaces. Ad Hoc project access is a staging-only preview.','Peran tetap sama di semua workspace. Akses Ad Hoc saat ini hanya pratinjau staging.')}</p>
    </div>
  </main>
}
