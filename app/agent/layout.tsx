import { Plus_Jakarta_Sans } from 'next/font/google'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import SuperadminShell from '@/components/superadmin/SuperadminShell'
import AgentFormTooltips from '@/components/agent/AgentFormTooltips'
import AgentLocationTracker from '@/components/agent/AgentLocationTracker'
import AgentPdpAcknowledgement from '@/components/agent/AgentPdpAcknowledgement'

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

export default async function AgentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user?.email) {
    redirect('/login')
  }

  const normalizedEmail = user.email.trim().toLowerCase()
  const { data: agent } = await supabase
    .from('agents')
    .select('agent_name, email, role, active')
    .ilike('email', normalizedEmail)
    .maybeSingle()

  if (!agent || !agent.active) {
    redirect('/auth/route')
  }

  if (agent.role !== 'agent') {
    redirect(agent.role === 'superadmin' ? '/superadmin' : '/admin')
  }

  return (
    <div
      className={jakarta.variable}
      style={{
        fontFamily:
          'var(--font-jakarta), Inter, ui-sans-serif, system-ui, sans-serif',
      }}
    >
      <AgentFormTooltips />
      <AgentPdpAcknowledgement />
      <SuperadminShell
        agentName={agent.agent_name ?? 'Agent'}
        email={agent.email}
        mode="agent"
      >
        <AgentLocationTracker />
        {children}
      </SuperadminShell>
    </div>
  )
}
