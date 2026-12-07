import { Suspense } from 'react'
import D3Customers from '@/components/d3/D3Customers'
export default function Page(){return <Suspense fallback={<div className="p-6">Loading D+3...</div>}><D3Customers role="superadmin" /></Suspense>}
