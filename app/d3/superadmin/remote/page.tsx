import { Suspense } from 'react'
import D3StageEntry from '@/components/d3/D3StageEntry'

export default function Page() {
  return <Suspense fallback={<div className="p-6">Loading remote customers...</div>}><D3StageEntry role="superadmin" view="remote" /></Suspense>
}
