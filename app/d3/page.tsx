import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
export default async function D3Root(){
 const supabase=await createClient()
 const { data:{user} }=await supabase.auth.getUser()
 if(!user?.email) redirect('/login?next=/workspace')
 const {data:agent}=await supabase.from('agents').select('role,active').ilike('email',user.email.trim().toLowerCase()).maybeSingle()
 if(!agent?.active) redirect('/auth/route')
 if(agent.role==='superadmin')redirect('/d3/superadmin')
 if(agent.role==='agent')redirect('/d3/agent')
 redirect('/workspace')
}
