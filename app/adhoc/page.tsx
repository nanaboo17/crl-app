import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, ArrowRight, ClipboardCheck, FolderKanban, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase-server'

/**
 * Ad Hoc is a project directory, not a project itself.
 * Add future project cards here without changing the Workspace picker.
 */
export default async function AdHocProjectPicker() {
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
    ? '/d3/superadmin/customers'
    : '/d3/agent/customers'

  return (
    <main className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-amber-50 px-4 py-10 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <Link href="/workspace" className="mb-8 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100">
          <ArrowLeft size={17} /> Back to Workspaces
        </Link>
        <div className="mb-9 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-700 text-white"><FolderKanban size={25}/></span>
            <div><p className="text-sm font-black">CRL Field Operations</p><p className="text-xs text-slate-500">Ad Hoc · Project Directory</p></div>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">STAGING</span>
        </div>

        <p className="text-sm font-semibold text-violet-700">Welcome back, {agent.agent_name || 'Team Member'}</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-5xl">Select an Ad Hoc Project</h1>
        <p className="mt-4 max-w-2xl text-base text-slate-600">
          Choose a project to view its customers and workflows. Each project has its own operational pages.
        </p>

        <div className="mt-9 grid gap-5 md:grid-cols-2">
          <Link href={projectUrl} className="group flex min-h-72 flex-col rounded-3xl border border-violet-200 bg-white p-7 shadow-lg shadow-violet-100 transition hover:-translate-y-1 hover:border-violet-400 hover:shadow-xl focus-visible:outline-4 focus-visible:outline-violet-400">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-violet-100 text-violet-700"><ClipboardCheck size={28}/></span>
            <span className="mt-7 text-xs font-black uppercase tracking-widest text-violet-600">Installation Quality Assurance</span>
            <span className="mt-2 text-2xl font-black">D+3 Installation Survey</span>
            <span className="mt-2 text-sm text-slate-600">Installation customer records, remote surveys, field verification, and issues &amp; follow-up. Field Verification unlocks after Remote Survey completion.</span>
            <span className="mt-auto flex items-center gap-2 pt-7 text-sm font-bold text-violet-700">Open D+3 Installation Survey <ArrowRight size={18} className="transition group-hover:translate-x-1"/></span>
          </Link>
        </div>

        <p className="mt-7 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15}/> Ad Hoc access is currently a staging preview. Project-specific permissions and live D+3 data are not yet configured.</p>
      </div>
    </main>
  )
}
