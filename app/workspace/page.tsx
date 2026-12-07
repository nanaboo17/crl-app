import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { ArrowRight, ClipboardCheck, ShieldCheck, Users, Wrench } from 'lucide-react'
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
  const d3Url = agent.role === 'superadmin' ? '/d3/superadmin' : agent.role === 'agent' ? '/d3/agent' : null
  if (!d3Url) redirect(recoveryUrl)

  return <main className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-amber-50 px-4 py-10 text-slate-900 sm:py-16">
    <div className="mx-auto max-w-5xl">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-700 font-black text-white">HiFi</span><div><p className="text-sm font-black">CRL Field Operations</p><p className="text-xs text-slate-500">One account · Multiple workspaces</p></div></div>
        <span className="rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">STAGING</span>
      </div>
      <p className="text-sm font-semibold text-violet-700">Welcome back, {agent.agent_name || 'Team Member'}</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-5xl">Choose your workspace</h1>
      <p className="mt-4 max-w-2xl text-base text-slate-600">Continue to customer recovery or open the dedicated D+3 Installation Quality Assurance workspace. You can switch without signing in again.</p>
      <div className="mt-9 grid gap-5 md:grid-cols-2">
        <Link href={recoveryUrl} className="group flex min-h-72 flex-col rounded-3xl border border-violet-200 bg-white p-7 shadow-lg shadow-violet-100 transition hover:-translate-y-1 hover:border-violet-400 hover:shadow-xl focus-visible:outline-4 focus-visible:outline-violet-400">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-violet-100 text-violet-700"><Users size={28}/></span>
          <span className="mt-7 text-xs font-black uppercase tracking-widest text-violet-600">Core operations</span>
          <span className="mt-2 text-2xl font-black">CRL Recovery</span>
          <span className="mt-2 text-sm text-slate-600">Customer retention, pre-visits, field visits, churn cases and recovery reporting.</span>
          <span className="mt-auto flex items-center gap-2 pt-7 text-sm font-bold text-violet-700">Enter CRL Recovery <ArrowRight size={18} className="transition group-hover:translate-x-1"/></span>
        </Link>
        <Link href={d3Url} className="group flex min-h-72 flex-col rounded-3xl border border-amber-200 bg-white p-7 shadow-lg shadow-amber-100 transition hover:-translate-y-1 hover:border-amber-400 hover:shadow-xl focus-visible:outline-4 focus-visible:outline-amber-400">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-amber-700"><ClipboardCheck size={28}/></span>
          <span className="mt-7 text-xs font-black uppercase tracking-widest text-amber-700">Ad hoc · Long-term program</span>
          <span className="mt-2 text-2xl font-black">D+3 Installation QA</span>
          <span className="mt-2 text-sm text-slate-600">Remote customer survey, physical verification, installation evidence and issue management.</span>
          <span className="mt-auto flex items-center gap-2 pt-7 text-sm font-bold text-amber-700">Enter D+3 Workspace <ArrowRight size={18} className="transition group-hover:translate-x-1"/></span>
        </Link>
      </div>
      <p className="mt-7 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15}/> Your role is preserved across workspaces. D+3 access here is staging-only preview access, not a production permission assignment.</p>
    </div>
  </main>
}
