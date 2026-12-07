import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { ArrowRight, FolderKanban, ShieldCheck, Users } from 'lucide-react'
import { rolePath, type AppRole } from '@/lib/role'

export default async function WorkspacePicker() {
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

  return <main className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-amber-50 px-4 py-6 text-slate-900 sm:py-8">
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl text-xs bg-violet-700 font-black text-white">HiFi</span><div><p className="text-xs font-black">CRL Field Operations</p><p className="text-[11px] text-slate-500">One account · Multiple workspaces</p></div></div>
        <span className="rounded-full border border-amber-200 bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-900">STAGING</span>
      </div>
      <p className="text-xs font-semibold text-violet-700">Welcome back, {agent.agent_name || 'Team Member'}</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Choose your workspace</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">Continue to customer recovery or choose an Ad Hoc project. You can switch without signing in again.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link href={recoveryUrl} className="group flex flex-col rounded-2xl border border-violet-200 bg-white p-4 shadow-sm shadow-violet-100 transition hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md focus-visible:outline-4 focus-visible:outline-violet-400">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-700"><Users size={20}/></span>
          <span className="mt-3 text-[10px] font-bold uppercase tracking-wider text-violet-600">Core operations</span>
          <span className="mt-1 text-lg font-bold">CRL Recovery</span>
          <span className="mt-1 text-xs leading-relaxed text-slate-600">Customer retention, pre-visits, field visits, churn cases and recovery reporting.</span>
          <span className="mt-auto flex items-center gap-2 pt-4 text-xs font-bold text-violet-700">Enter CRL Recovery <ArrowRight size={15} className="transition group-hover:translate-x-1"/></span>
        </Link>
        <Link href={adHocUrl} className="group flex flex-col rounded-2xl border border-amber-200 bg-white p-4 shadow-sm shadow-amber-100 transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md focus-visible:outline-4 focus-visible:outline-amber-400">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-700"><FolderKanban size={20}/></span>
          <span className="mt-3 text-[10px] font-bold uppercase tracking-wider text-amber-700">Project workspace</span>
          <span className="mt-1 text-lg font-bold">Ad Hoc Projects</span>
          <span className="mt-1 text-xs leading-relaxed text-slate-600">Browse available Ad Hoc projects, including the D+3 Installation Survey workflow.</span>
          <span className="mt-auto flex items-center gap-2 pt-4 text-xs font-bold text-amber-700">Select an Ad Hoc Project <ArrowRight size={15} className="transition group-hover:translate-x-1"/></span>
        </Link>
      </div>
      <p className="mt-4 flex items-center gap-2 text-[11px] text-slate-500"><ShieldCheck size={15}/> Your role is preserved across workspaces. Ad Hoc project access here is a staging-only preview, not a production permission assignment.</p>
    </div>
  </main>
}
