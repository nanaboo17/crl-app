'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeftRight, ChartNoAxesColumn, ChevronRight, ClipboardCheck, House, LayoutDashboard, Menu, PhoneCall, ShieldCheck, Users, Wrench, X } from 'lucide-react'

type UserRole = 'agent' | 'superadmin'
export default function D3WorkspaceShell({children,role,name,email,circle}:{children:React.ReactNode;role:UserRole;name:string;email:string;circle:string|null}) {
  const pathname=usePathname()
  const [open,setOpen]=useState(false)
  const root=role==='agent'?'/d3/agent':'/d3/superadmin'
  const nav=[
    {href:root,label:'Dashboard & Cases',icon:LayoutDashboard},
    {href:root+'?section=remote',label:'Remote Survey',icon:PhoneCall},
    {href:root+'?section=field',label:'Field Verification',icon:ClipboardCheck},
    {href:root+'?section=issues',label:'Issues & Follow-up',icon:Wrench},
    ...(role==='superadmin'?[{href:root+'?section=assignments',label:'Assignments',icon:Users}]:[]),
  ]
  const menu=<div className="flex h-full flex-col bg-slate-900 text-white">
    <div className="border-b border-white/10 px-5 py-6"><p className="text-xs font-black uppercase tracking-widest text-amber-300">Indosat HiFi</p><p className="mt-2 text-xl font-black">D+3 Installation QA</p><p className="mt-1 text-xs text-slate-300">Dedicated ad hoc workspace</p></div>
    <nav aria-label="D+3 workspace navigation" className="flex-1 space-y-1 p-3">
      {nav.map(n=>{const Icon=n.icon;return <Link onClick={()=>setOpen(false)} key={n.href} href={n.href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10"><Icon size={18}/>{n.label}</Link>})}
    </nav>
    <div className="space-y-3 border-t border-white/10 p-4">
      <Link onClick={()=>setOpen(false)} href="/workspace" className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-900 hover:bg-amber-300"><ArrowLeftRight size={17}/> Switch Workspace</Link>
      <p className="break-all text-xs text-slate-300">{name}<span className="block text-slate-400">{email}</span><span className="block">{circle?'CIRCLE '+circle:role==='superadmin'?'NATIONAL':'Agent'}</span></p>
    </div>
  </div>
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{menu}</aside>
    {open&&<div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Close D+3 menu" onClick={()=>setOpen(false)} className="absolute inset-0 bg-black/60"/><aside className="absolute inset-y-0 left-0 w-72 max-w-[90vw]">{menu}</aside></div>}
    <div className="min-h-screen lg:pl-64">
      <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
        <div className="flex items-center gap-3"><button type="button" className="rounded-xl p-2 text-slate-800 lg:hidden" aria-label="Open D+3 menu" onClick={()=>setOpen(true)}><Menu size={22}/></button><House size={19} className="text-amber-600"/><div><p className="text-sm font-black">D+3 Installation QA</p><p className="text-xs text-slate-500">{role==='superadmin'?'Superadmin':'Field Agent'} · Staging Preview</p></div></div>
        <Link href="/workspace" className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 sm:flex"><ArrowLeftRight size={16}/> Switch Workspace</Link>
      </header>
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900">STAGING PROTOTYPE · Demo data and browser-session changes only · Production is unchanged</div>
      <main className="min-w-0">{children}</main>
    </div>
  </div>
}
