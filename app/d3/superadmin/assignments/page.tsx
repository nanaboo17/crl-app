import { Suspense } from 'react'
import D3DraftWorkspace from '@/components/d3/D3DraftWorkspace'
export default function Page(){return <Suspense fallback={<div className="p-6">Loading D+3...</div>}><D3DraftWorkspace role="superadmin" formStage="remote" pageView="assignments" /></Suspense>}
