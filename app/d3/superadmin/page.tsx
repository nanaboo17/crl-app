import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import D3DraftWorkspace from '@/components/d3/D3DraftWorkspace'
export default async function D3SuperadminPage(){
 const supabase=await createClient()
 const {data:{user}}=await supabase.auth.getUser()
 if(!user?.email)redirect('/login?next=/workspace')
 const {data:account}=await supabase.from('agents').select('role,active')
   .ilike('email',user.email.trim().toLowerCase()).maybeSingle()
 if(!account?.active)redirect('/auth/route')
 if(account.role!=='superadmin')redirect(account.role==='agent'?'/d3/agent':account.role==='superadmin'?'/d3/superadmin':'/workspace')
 return <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading D+3 survey...</div>}><D3DraftWorkspace role="superadmin" /></Suspense>
}
