'use client'

import { useSearchParams } from 'next/navigation'
import D3Customers from '@/components/d3/D3Customers'
import D3DraftWorkspace from '@/components/d3/D3DraftWorkspace'

type Role = 'agent' | 'superadmin'
type View = 'remote' | 'field' | 'issues'

/** All D+3 menu destinations open with a customer directory, never an arbitrary case. */
export default function D3StageEntry({role,view}:{role:Role;view:View}) {
  const params=useSearchParams()
  const caseId=params.get('case')
  if(!caseId)return <D3Customers role={role} view={view}/>
  return <D3DraftWorkspace role={role} formStage={view==='field'?'field':'remote'} pageView={view==='issues'?'issues':'survey'} />
}
