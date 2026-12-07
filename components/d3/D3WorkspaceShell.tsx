'use client'

import SuperadminShell from '@/components/superadmin/SuperadminShell'
import { d3AgentConfig, d3SuperadminConfig } from '@/components/shell/config'

type UserRole = 'agent' | 'superadmin'

/**
 * D+3 remains a separate workspace, but shares the exact same navigation,
 * top bar, fonts, theme, responsive drawer and content chrome as CRL.
 */
export default function D3WorkspaceShell({
  children, role, name, email, circle,
}: {
  children: React.ReactNode
  role: UserRole
  name: string
  email: string
  circle: string | null
}) {
  return <SuperadminShell
    agentName={name}
    email={email}
    mode={role}
    scopeLabel={circle ? 'CIRCLE '+circle : role==='superadmin' ? 'NATIONAL' : undefined}
    configOverride={role==='agent'?d3AgentConfig:d3SuperadminConfig}
  >
    <div className="border-b border-warning/30 bg-warning/10 px-4 py-2 text-center text-xs font-semibold text-base-content">
      D+3 STAGING PROTOTYPE · Sample cases only · No production customer records
    </div>
    <div className="d3-ui">{children}</div>
  </SuperadminShell>
}
