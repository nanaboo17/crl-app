'use client'

import Link from 'next/link'
import { useD3Translation } from '@/components/d3/useD3Translation'
import { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowRight, Building2, CheckCircle2, ClipboardCheck,
  Clock3, PhoneCall, ShieldAlert, Sparkles, TrendingUp, Wrench,
} from 'lucide-react'

type Issue={id:string;priority:string;description:string;status:string;owner:string}
type Case={
 id:string;customer:string;account:string;region:string;circle?:string|null;site:string;
 activation:string;speed:string;assignedAgent:string;
 remote:Record<string,string>;field:Record<string,string>;
 remoteCompleted:boolean;fieldCompleted:boolean;evidence:Record<string,string>;
 issues:Issue[];history:string[]
}
function normalizeCase(value: unknown):Case | null {
 if (!value || typeof value !== 'object') return null
 const raw=value as Partial<Case> & {remoteOwner?:string;fieldOwner?:string}
 if (typeof raw.id!=='string'||typeof raw.account!=='string')return null
 const issues=Array.isArray(raw.issues)?raw.issues.filter(i=>i&&typeof i==='object'):[]
 const owner=raw.assignedAgent||raw.remoteOwner||raw.fieldOwner||'Unassigned'
 return {
  id:raw.id,customer:raw.customer||raw.account,account:raw.account,
  region:raw.region||'Unmapped',circle:raw.circle||null,site:raw.site||'',
  activation:raw.activation||'',speed:raw.speed||'',assignedAgent:owner,
  remote:raw.remote&&typeof raw.remote==='object'?raw.remote:{},
  field:raw.field&&typeof raw.field==='object'?raw.field:{},
  remoteCompleted:raw.remoteCompleted===true,fieldCompleted:raw.fieldCompleted===true,
  evidence:raw.evidence&&typeof raw.evidence==='object'?raw.evidence:{},
  issues:issues.map(i=>({...i,owner})),
  history:Array.isArray(raw.history)?raw.history.filter(h=>typeof h==='string'):[],
 }
}
function loadCases():Case[] {
 try{
  const raw=window.sessionStorage.getItem(STORAGE_KEY)
  if (!raw)return examples
  const stored:unknown=JSON.parse(raw)
  if(!Array.isArray(stored))return examples
  const valid=stored.map(normalizeCase).filter((c):c is Case=>c!==null)
  return valid.length?valid:examples
 }catch{
  return examples
 }
}
const STORAGE_KEY='crl_d3_staging_draft_v1'
const examples:Case[]=[
 {id:'D3-DEMO-001',customer:'Contoh Pelanggan A',account:'DEMO-000001',region:'EJ',circle:'JAVA',site:'DEMO-EJ-01',activation:'2026-12-04',speed:'100',assignedAgent:'Agent A',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
 {id:'D3-DEMO-002',customer:'Contoh Pelanggan B',account:'DEMO-000002',region:'WJ',circle:'JAYA',site:'DEMO-WJ-02',activation:'2026-12-05',speed:'50',assignedAgent:'Agent C',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
 {id:'D3-DEMO-003',customer:'Contoh Pelanggan C',account:'DEMO-000003',region:'06. North Sumatera',circle:'SUMATRA',site:'DEMO-NS-03',activation:'2026-12-03',speed:'300',assignedAgent:'Agent D',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
]
function countPct(count:number,total:number){return total?Math.round(count/total*100):0}
function savedRemote(c:Case){return !!c.remoteCompleted||(c.history||[]).some(x=>/remote submitted|remote contact attempt/i.test(x))}
function savedField(c:Case){return !!c.fieldCompleted||(c.history||[]).some(x=>/field submitted|field verification could not proceed/i.test(x))}
function timeAgo(date:string,locale:'en'|'id'){
 const delta=Math.max(0,Math.floor((Date.now()-new Date(date).getTime())/60000))
 if(!Number.isFinite(delta))return locale==='id'?'Tercatat':'Recorded'
 if(delta<60)return delta<1?(locale==='id'?'Baru saja':'Just now'):delta+(locale==='id'?' menit lalu':'m ago')
 if(delta<1440)return Math.floor(delta/60)+(locale==='id'?' jam lalu':'h ago')
 return Math.floor(delta/1440)+(locale==='id'?' hari lalu':'d ago')
}
function displayStatus(c:Case){
 if((c.issues||[]).some(i=>i.status!=='Verified'))return 'Issue resolution required'
 if(c.remoteCompleted&&c.fieldCompleted)return 'Verified'
 if(savedField(c))return 'Field recorded'
 if(c.remoteCompleted)return 'Field pending'
 if(savedRemote(c))return 'Remote recorded'
 return 'Awaiting remote survey'
}

export default function D3Dashboard({role}:{role:'agent'|'superadmin'}){
 const {tr,locale}=useD3Translation()
 const root='/d3/'+role
 const [cases,setCases]=useState<Case[]>([])
 const [loaded,setLoaded]=useState(false)
 const [circle,setCircle]=useState('all')
 useEffect(()=>{
  const refresh=()=>{setCases(loadCases());setLoaded(true)}
  refresh()
  // Browser-session changes are written on other D+3 pages. Reload the dashboard
  // when returning from a survey, including browser back/forward navigation.
  window.addEventListener('pageshow',refresh)
  window.addEventListener('focus',refresh)
  return ()=>{
   window.removeEventListener('pageshow',refresh)
   window.removeEventListener('focus',refresh)
  }
 },[])
 const circles=useMemo(()=>Array.from(new Set(cases.map(c=>c.circle||'Unmapped'))).sort(),[cases])
 const scoped=useMemo(()=>circle==='all'?cases:cases.filter(c=>(c.circle||'Unmapped')===circle),[cases,circle])
 const total=scoped.length
 const remoteRecorded=scoped.filter(savedRemote).length
 const remoteCompleted=scoped.filter(c=>c.remoteCompleted).length
 const fieldRecorded=scoped.filter(savedField).length
 const fieldCompleted=scoped.filter(c=>c.fieldCompleted).length
 const verified=scoped.filter(c=>c.remoteCompleted&&c.fieldCompleted&&!(c.issues||[]).some(i=>i.status!=='Verified')).length
 const fieldUnlocked=scoped.filter(c=>c.remoteCompleted&&!savedField(c)).length
 const issues=scoped.flatMap(c=>(c.issues||[]).map(i=>({...i,customer:c.customer,account:c.account,caseId:c.id})))
 const openIssues=issues.filter(i=>i.status!=='Verified')
 const resolvedIssues=issues.length-openIssues.length
 const pendingRemote=scoped.filter(c=>!c.remoteCompleted).length
 const funnel=[
  {label:'Assigned installations',value:total,description:'All D+3 cases',tone:'bg-violet-500'},
  {label:'Remote surveys completed',value:remoteCompleted,description:'Field can be unlocked',tone:'bg-fuchsia-500'},
  {label:'Field verifications submitted',value:fieldRecorded,description:'Including unsuccessful inspections',tone:'bg-sky-500'},
  {label:'Fully verified',value:verified,description:'Completed without open issues',tone:'bg-emerald-500'},
 ]
 const stats=[
  {label:'Installation customers',value:total,href:root+'/customers',icon:Building2,tone:'bg-violet-100 text-violet-700',note:'D+3 assigned cases'},
  {label:'Remote surveys',value:remoteRecorded,href:root+'/remote',icon:PhoneCall,tone:'bg-fuchsia-100 text-fuchsia-700',note:tr('Completed count').replace('{count}',String(remoteCompleted))},
  {label:'Field verifications',value:fieldRecorded,href:root+'/field',icon:ClipboardCheck,tone:'bg-sky-100 text-sky-700',note:tr('Passed count').replace('{count}',String(fieldCompleted))},
  {label:'Open issues',value:openIssues.length,href:root+'/issues',icon:Wrench,tone:'bg-amber-100 text-amber-700',note:tr('Resolved count').replace('{count}',String(resolvedIssues))},
 ]
 const localizeActivity=(line:string)=>{
  if(locale!=='id')return line
  return line
   .replace(/remote submitted \(staging draft\)/gi,'Survei telepon dikirim (draft staging)')
   .replace(/field submitted \(staging draft\)/gi,'Verifikasi lapangan dikirim (draft staging)')
   .replace(/remote contact attempt/gi,'Percobaan menghubungi pelanggan')
   .replace(/field verification could not proceed:/gi,'Verifikasi lapangan tidak dapat dilanjutkan:')
   .replace(/issue raised:/gi,'Kendala dicatat:')
   .replace(/case assigned agent changed from/gi,'Agen kasus diubah dari')
   .replace(/ to /g,' menjadi ')
  }
 const recent=scoped.flatMap(c=>(c.history||[]).map((line,index)=>{
  const match=line.match(/^(\d{4}-\d{2}-\d{2}T\S+)\s*·\s*(.*)$/)
  return {id:c.id+'-'+index,at:match?.[1]||'',text:localizeActivity(match?.[2]||line),customer:c.customer,caseId:c.id}
 })).filter(e=>e.at&&!Number.isNaN(new Date(e.at).getTime())).sort((a,b)=>new Date(b.at).getTime()-new Date(a.at).getTime()).slice(0,6)
 const attention=scoped.filter(c=>!c.remoteCompleted||!c.fieldCompleted||(c.issues||[]).some(i=>i.status!=='Verified'))
  .sort((a,b)=>{
   const priority=(c:Case)=>((c.issues||[]).some(i=>i.status!=='Verified')?3:0)+(c.remoteCompleted?0:2)+(c.fieldCompleted?0:1)
   return priority(b)-priority(a)
  }).slice(0,5)
 return <main className="mx-auto max-w-7xl space-y-5 px-3 py-5 text-base-content sm:px-6 sm:py-6">
  <header className="relative overflow-hidden rounded-3xl border border-violet-200 bg-gradient-to-r from-violet-700 via-purple-600 to-fuchsia-500 p-5 text-white shadow-lg shadow-violet-100 sm:p-7">
   <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[36px] border-white/10"/>
   <div className="relative flex flex-wrap items-start justify-between gap-4">
    <div>
     <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-violet-100"><Sparkles size={15}/> {tr("D+3 Installation QA")}</p>
     <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{tr("Installation Quality Dashboard")}</h1>
     <p className="mt-2 max-w-xl text-sm text-violet-50">{tr("Monitor the customer journey from Remote Survey to Field Verification, issue resolution and final QA.")}</p>
    </div>
    <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-bold">{tr('STAGING · Session data')}</span>
   </div>
   <div className="relative mt-5 flex flex-wrap gap-2">
    <Link href={root+'/customers'} className="dui-btn dui-btn-sm border-white bg-white text-violet-800 hover:bg-violet-50">{tr("Open Customers")} <ArrowRight size={15}/></Link>
    <Link href={root+'/issues'} className="dui-btn dui-btn-sm border-white/30 bg-white/10 text-white hover:bg-white/20">{tr("Issue Monitoring")}</Link>
   </div>
  </header>

  <div className="flex flex-wrap items-center justify-between gap-2">
   <p className="text-sm text-base-content/65">{tr("Operational overview")} <span className="font-semibold text-primary">· {tr('browser-session staging records')}</span></p>
   {role==='superadmin'&&<label className="flex items-center gap-2 text-xs font-semibold">{tr('Circle')}
    <select aria-label="Filter dashboard by circle" value={circle} onChange={e=>setCircle(e.target.value)} className="dui-select dui-select-bordered dui-select-sm rounded-xl"><option value="all">{tr('All circles')}</option>{circles.map(value=><option key={value} value={value}>{value}</option>)}</select>
   </label>}
  </div>

  <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="D+3 key performance indicators">
   {stats.map(({label,value,href,icon:Icon,tone,note})=><Link key={tr(label)} href={href} className="group rounded-2xl border border-primary/10 bg-base-100 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
    <div className="flex items-start justify-between gap-2"><span className={'grid h-9 w-9 place-items-center rounded-xl '+tone}><Icon size={19}/></span><ArrowRight size={15} className="text-base-content/30 transition group-hover:translate-x-1 group-hover:text-primary"/></div>
    <p className="mt-3 text-2xl font-extrabold tabular-nums">{loaded?value.toLocaleString('id-ID'):'—'}</p>
    <p className="mt-1 text-sm font-bold" >{tr(label)}</p><p className="mt-1 text-xs text-base-content/55">{tr(note)}</p>
   </Link>)}
  </section>

  <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
   <section className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="flex items-center gap-2 text-lg font-bold"><TrendingUp size={19} className="text-primary"/> {tr("Installation QA funnel")}</h2><p className="mt-1 text-xs text-base-content/60">{tr("Track completion at each stage of the D+3 process.")}</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{countPct(verified,total)}% {tr('verified')}</span></div>
    <div className="mt-5 space-y-4">{funnel.map((f,i)=><div key={tr(f.label)}>
     <div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><div><span className="font-semibold">{i+1}. {tr(f.label)}</span><span className="ml-2 text-xs text-base-content/50">{tr(f.description)}</span></div><strong className="tabular-nums">{f.value}</strong></div>
     <div className="h-2.5 overflow-hidden rounded-full bg-base-200"><div className={'h-full rounded-full transition-all '+f.tone} style={{width:countPct(f.value,total)+'%'}}/></div>
    </div>)}</div>
    <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-primary/5 p-3 text-center">
     <div><p className="text-lg font-extrabold" >{pendingRemote}</p><p className="text-[11px] text-base-content/60">{tr("Remote pending")}</p></div>
     <div><p className="text-lg font-extrabold">{fieldUnlocked}</p><p className="text-[11px] text-base-content/60">{tr("Field unlocked")}</p></div>
     <div><p className="text-lg font-extrabold">{verified}</p><p className="text-[11px] text-base-content/60">{tr("Verified")}</p></div>
    </div>
   </section>
   <section className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm">
    <h2 className="flex items-center gap-2 text-lg font-bold"><ShieldAlert size={19} className="text-amber-600"/> {tr("Issue monitoring")}</h2>
    <p className="mt-1 text-xs text-base-content/60">{tr("Only recorded issues are counted.")}</p>
    <div className="mt-4 grid grid-cols-2 gap-3">
     <Link href={root+'/issues'} className="rounded-xl bg-amber-50 p-4"><p className="text-xs font-semibold text-amber-800">{tr("Open / unresolved")}</p><strong className="mt-1 block text-3xl font-extrabold text-amber-800">{openIssues.length}</strong></Link>
     <Link href={root+'/issues'} className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-semibold text-emerald-800">{tr("Verified resolved")}</p><strong className="mt-1 block text-3xl font-extrabold text-emerald-800">{resolvedIssues}</strong></Link>
    </div>
    <div className="mt-4 space-y-2">{(['P1','P2','P3','P4'] as const).map(priority=>{
     const num=openIssues.filter(issue=>issue.priority===priority).length
     return <div key={priority} className="flex items-center gap-3 text-xs"><span className="w-7 font-bold">{priority}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-base-200"><div className="h-full rounded-full bg-amber-400" style={{width:countPct(num,Math.max(1,openIssues.length))+'%'}}/></div><strong className="w-6 text-right">{num}</strong></div>
    })}</div>
    <Link href={root+'/issues'} className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-primary">{tr("View issue records")} <ArrowRight size={14}/></Link>
   </section>
  </div>

  <div className="grid gap-4 lg:grid-cols-2">
   <section className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm">
    <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-bold"><Clock3 size={18} className="text-primary"/> {tr("Needs attention")}</h2><Link href={root+'/customers'} className="text-xs font-bold text-primary">{tr("All customers")}</Link></div>
    <div className="mt-4 space-y-2">{attention.length?attention.map(c=><Link href={root+'/customers?case='+encodeURIComponent(c.id)} key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-base-200 px-3 py-3 transition hover:bg-primary/5">
     <div className="min-w-0"><p className="truncate text-sm font-bold">{c.customer}</p><p className="text-xs text-base-content/55">{c.account} · {c.region}</p></div>
     <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">{tr(displayStatus(c))}</span>
    </Link>):<p className="rounded-xl bg-base-200/50 p-4 text-sm text-base-content/60">{tr("No customers need attention in this scope.")}</p>}</div>
   </section>
   <section className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm">
    <h2 className="flex items-center gap-2 text-lg font-bold"><Activity size={18} className="text-primary"/> {tr("Recent activity")}</h2><p className="mt-1 text-xs text-base-content/60">{tr("Latest saved actions in this browser session.")}</p>
    <div className="mt-4 space-y-3">{recent.length?recent.map(e=><div key={e.id} className="flex gap-3 border-b border-base-200 pb-3 last:border-0">
     <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-violet-400"/>
     <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{e.text}</p><p className="mt-1 text-xs text-base-content/55">{e.customer} · {e.caseId}</p></div><span className="shrink-0 text-[11px] text-base-content/50">{timeAgo(e.at,locale)}</span>
    </div>):<p className="rounded-xl bg-base-200/50 p-4 text-sm text-base-content/60">{tr("No recorded activity yet. Saved surveys and verifications will appear here.")}</p>}</div>
   </section>
  </div>

  <section className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm">
   <h2 className="text-lg font-bold">{tr("Quick access")}</h2>
   <div className="mt-3 grid gap-3 sm:grid-cols-3">
    {[
     {href:root+'/remote',title:'Remote Survey Records',desc:'View recorded survey outcomes',icon:PhoneCall},
     {href:root+'/field',title:'Field Verification Records',desc:'Review saved field outcomes',icon:ClipboardCheck},
     {href:root+'/issues',title:'Issues & Follow-up',desc:'Manage open issues and closures',icon:Wrench},
    ].map(({href,title,desc,icon:Icon})=><Link key={href} href={href} className="group flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/5 p-3 hover:bg-primary/10">
     <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-base-100 text-primary"><Icon size={19}/></span>
     <div className="min-w-0 flex-1"><p className="text-sm font-bold">{tr(title)}</p><p className="text-xs text-base-content/60">{tr(desc)}</p></div><ArrowRight size={15} className="text-primary group-hover:translate-x-1"/>
    </Link>)}
   </div>
  </section>
  <p className="text-center text-xs text-base-content/50">{tr('Staging demo only')} · {tr('Data remains in this browser session. D+3 records are not yet stored in Supabase.')}</p>
 </main>
}
