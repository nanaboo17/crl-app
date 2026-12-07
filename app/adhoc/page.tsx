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
    <main className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-amber-50 px-4 py-6 text-slate-900 sm:py-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/workspace" className="mb-5 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100">
          <ArrowLeft size={17} /> Back to Workspaces
        </Link>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-violet-700 text-white"><FolderKanban size={21}/></span>
            <div><p className="text-sm font-black">CRL Field Operations</p><p className="text-xs text-slate-500">Ad Hoc · Project Directory</p></div>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">STAGING</span>
        </div>

        <p className="text-sm font-semibold text-violet-700">Welcome back, {agent.agent_name || 'Team Member'}</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Select an Ad Hoc Project</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Choose a project to view its customers and workflows. Each project has its own operational pages.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link href={projectUrl} className="group flex flex-col rounded-2xl border border-violet-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md focus-visible:outline-4 focus-visible:outline-violet-400">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-700"><ClipboardCheck size={21}/></span>
            <span className="mt-3 text-[10px] font-bold uppercase tracking-widest text-violet-600">Installation Quality Assurance</span>
            <span className="mt-1 text-lg font-bold">D+3 Installation Survey</span>
            <span className="mt-2 text-xs leading-relaxed text-slate-600">Remote Survey, Field Verification, and Issues &amp; Follow-up.</span>
            <span className="mt-auto flex items-center gap-2 pt-4 text-xs font-bold text-violet-700">Open D+3 Installation Survey <ArrowRight size={18} className="transition group-hover:translate-x-1"/></span>
          </Link>
        </div>

        <p className="mt-5 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15}/> Ad Hoc access is currently a staging preview. Project-specific permissions and live D+3 data are not yet configured.</p>
      </div>
    </main>
  )
}
