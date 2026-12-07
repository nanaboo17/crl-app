import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import D3WorkspaceShell from '@/components/d3/D3WorkspaceShell'

export default async function D3Layout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login?next=/workspace')
  const { data: agent } = await supabase.from('agents')
    .select('agent_name, email, role, active, circle_id')
    .ilike('email', user.email.trim().toLowerCase()).maybeSingle()
  if (!agent?.active) redirect('/auth/route')
  if (agent.role !== 'agent' && agent.role !== 'superadmin') redirect('/workspace')
  // This is a staging prototype. Per-workspace membership will be enforced
  // once D+3 permission records are provisioned separately from production.
  let circleCode: string | null = null
  if (agent.circle_id) {
    const { data: circle } = await supabase.from('circles')
      .select('code').eq('id', agent.circle_id).maybeSingle()
    circleCode = circle?.code ?? null
  }
  return <D3WorkspaceShell role={agent.role} name={agent.agent_name || 'CRL Team'} email={agent.email} circle={circleCode}>{children}</D3WorkspaceShell>
}
