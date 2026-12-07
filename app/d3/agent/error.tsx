'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertCircle, RefreshCw } from 'lucide-react'

export default function D3AgentError({error,reset}:{error:Error & {digest?:string};reset:()=>void}){
 useEffect(()=>{console.error('D+3 Agent dashboard error:',error)},[error])
 return <main className="mx-auto max-w-3xl px-4 py-12">
  <div className="rounded-2xl border border-error/20 bg-base-100 p-6 shadow-sm">
   <AlertCircle size={30} className="text-error"/>
   <h1 className="mt-3 text-xl font-bold">D+3 Dashboard could not load</h1>
   <p className="mt-2 text-sm text-base-content/70">The dashboard encountered an error. Your existing survey and verification records have not been deleted.</p>
   <div className="mt-5 flex flex-wrap gap-2">
    <button type="button" onClick={reset} className="dui-btn dui-btn-primary"><RefreshCw size={16}/> Retry Dashboard</button>
    <Link href="/d3/agent/customers" className="dui-btn dui-btn-outline">Open Installation Customers</Link>
   </div>
  </div>
 </main>
}
