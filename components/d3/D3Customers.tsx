'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useD3Translation } from '@/components/d3/useD3Translation'
import { ChevronDown, ChevronUp, ClipboardCheck, Filter, LockKeyhole, PhoneCall, Search, Wrench } from 'lucide-react'

type Case = {
 id:string; customer:string; account:string; region:string; circle?:string|null; site:string;
 activation:string; speed:string; assignedAgent:string;
 remote:Record<string,string>; field:Record<string,string>;
 remoteCompleted:boolean; fieldCompleted:boolean; evidence:Record<string,string>;
 issues:Array<{id:string;priority:string;description:string;status:string;owner:string}>;
 history:string[];
}
function normalizeCase(c:Case):Case {
 const legacy=c as Case & {remoteOwner?:string;fieldOwner?:string}
 const {remoteOwner:_remoteOwner,fieldOwner:_fieldOwner,...rest}=legacy
 const owner=legacy.assignedAgent||legacy.remoteOwner||legacy.fieldOwner||'Unassigned'
 return {...rest,assignedAgent:owner,issues:(rest.issues||[]).map(issue=>({...issue,owner}))}
}
const KEY='crl_d3_staging_draft_v1'
const samples:Case[]=[
 {id:'D3-DEMO-001',customer:'Contoh Pelanggan A',account:'DEMO-000001',region:'EJ',circle:'JAVA',site:'DEMO-EJ-01',activation:'2026-12-04',speed:'100',assignedAgent:'Agent A',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
 {id:'D3-DEMO-002',customer:'Contoh Pelanggan B',account:'DEMO-000002',region:'WJ',circle:'JAYA',site:'DEMO-WJ-02',activation:'2026-12-05',speed:'50',assignedAgent:'Agent C',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
 {id:'D3-DEMO-003',customer:'Contoh Pelanggan C',account:'DEMO-000003',region:'06. North Sumatera',circle:'SUMATRA',site:'DEMO-NS-03',activation:'2026-12-03',speed:'300',assignedAgent:'Agent D',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
]
function due(value:string) {const d=new Date(value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+3);return d.toISOString().slice(0,10)}
function status(c:Case){return c.issues.some(i=>i.status!=='Verified')?'Issue Resolution Required':c.remoteCompleted&&c.fieldCompleted?'Verified':c.remoteCompleted||c.fieldCompleted?'In Progress':'Pending'}

function hasSavedStageRecord(c:Case, view:'customers'|'remote'|'field'|'issues') {
 // Stage pages are record histories, not queues of all installation customers.
 // A few staging sessions contain saved completion flags without corresponding audit history.
 if (view==='remote') return c.remoteCompleted || c.history.some(entry=>/remote submitted|remote contact attempt/i.test(entry))
 if (view==='field') return c.fieldCompleted || c.history.some(entry=>/field submitted|field verification could not proceed/i.test(entry))
 if (view==='issues') return c.issues.length > 0
 return true
}

export default function D3Customers({role,view='customers'}:{role:'agent'|'superadmin';view?:'customers'|'remote'|'field'|'issues'}) {
 const {tr}=useD3Translation()
 const params=useSearchParams()
 const selectedId=params.get('case')
 const [cases,setCases]=useState<Case[]>(samples)
 const [search,setSearch]=useState('')
 const [draftSearch,setDraftSearch]=useState('')
 const [draftRegion,setDraftRegion]=useState('all')
 const [draftOwner,setDraftOwner]=useState('all')
 const [regionFilter,setRegionFilter]=useState('all')
 const [ownerFilter,setOwnerFilter]=useState('all')
 const [statusFilter,setStatusFilter]=useState('all')
 const [expanded,setExpanded]=useState<string|null>(null)
 const [ready,setReady]=useState(false)
 useEffect(()=>{try{const stored=sessionStorage.getItem(KEY);if(stored){const result=JSON.parse(stored) as Case[];if(Array.isArray(result)&&result.length>=3)setCases(result.map(normalizeCase))}}catch{}setReady(true)},[])
 useEffect(()=>{if(ready)sessionStorage.setItem(KEY,JSON.stringify(cases))},[cases,ready])
 const root='/d3/'+role
 const stageRecords=cases.filter(c=>hasSavedStageRecord(c,view))
 const regionOptions=Array.from(new Set(stageRecords.map(c=>c.region))).sort()
 const owners=Array.from(new Set(stageRecords.map(c=>c.assignedAgent).filter(Boolean))).sort()
 const workflowStatus=(c:Case)=>{
  if(view==='remote')return c.remoteCompleted?'Completed':'Pending'
  if(view==='field')return !c.remoteCompleted?'Locked':c.fieldCompleted?'Completed':'Pending'
  if(view==='issues')return c.issues.some(i=>i.status!=='Verified')?'Open':c.issues.length?'Resolved':'No Issues'
  return status(c)
 }
 const statusOptions=view==='remote'?['Pending','Completed']:view==='field'?['Locked','Pending','Completed']:view==='issues'?['Open','Resolved']:['Pending','In Progress','Verified','Issue Resolution Required']
 const counts=Object.fromEntries(statusOptions.map(value=>[value,stageRecords.filter(c=>workflowStatus(c)===value).length]))
 const visible=stageRecords.filter(c=>{
  const text=(c.customer+' '+c.account+' '+c.id+' '+c.site+' '+c.region+' '+(c.circle||'')+' '+c.assignedAgent).toLowerCase()
  return text.includes(search.trim().toLowerCase())
   &&(regionFilter==='all'||c.region===regionFilter)
   &&(ownerFilter==='all'||c.assignedAgent===ownerFilter)
   &&(statusFilter==='all'||workflowStatus(c)===statusFilter)
 })
 const selectedCase=cases.find(c=>c.id===selectedId)
 const sectionTitle={customers:'Installation Customers',remote:'Remote Surveys',field:'Field Verification',issues:'Issues & Follow-up'}[view]
 if(selectedId && view==='customers') {
  if(!ready)return <main className="mx-auto max-w-4xl p-6"><span className="dui-loading dui-loading-spinner"/> Loading customer...</main>
  if(!selectedCase)return <main className="mx-auto max-w-4xl space-y-4 p-6"><Link href={root+'/customers'} className="dui-btn dui-btn-outline">← Customers</Link><p>Customer not found in this staging session.</p></main>
  const c=selectedCase
  return <main className="mx-auto max-w-4xl space-y-5 px-3 py-6 sm:px-6">
   <Link href={root+'/customers'} className="dui-btn dui-btn-ghost">← Back to Customers</Link>
   <header className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm">
    <p className="text-xs font-bold uppercase tracking-wider text-primary">{c.id} · {c.account}</p>
    <h1 className="mt-1 text-2xl font-black">{c.customer}</h1>
    <p className="mt-2 text-sm text-base-content/65">Site: {c.site} · Region: {c.region} · Circle: {c.circle||'Unmapped'} · Package: {c.speed} Mbps</p>
    <p className="mt-1 text-sm text-base-content/65">Installation: {c.activation} · D+3: {due(c.activation)}</p>
    <span className="dui-badge dui-badge-outline mt-3">{tr(status(c))}</span>
   </header>
   <div className="rounded-xl bg-base-200/60 p-3 text-sm"><span className="text-base-content/60">Assigned agent: </span><strong>{c.assignedAgent}</strong></div>
   <div className="grid gap-3 sm:grid-cols-2">
    <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="font-bold">{tr("Remote Survey")}</h2><p className="my-2 text-sm" >{tr(c.remoteCompleted?'Completed':'Pending')} · {c.assignedAgent}</p><Link className="dui-btn dui-btn-primary w-full" href={root+'/remote?case='+encodeURIComponent(c.id)}>{tr("Open Remote Survey")}</Link></section>
    <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="font-bold">{tr("Field Verification")}</h2><p className="my-2 text-sm" >{tr(!c.remoteCompleted?'Locked until Remote Survey completed':c.fieldCompleted?'Completed':'Unlocked · Pending')} · {c.assignedAgent}</p>{c.remoteCompleted?<Link className="dui-btn dui-btn-primary w-full" href={root+'/field?case='+encodeURIComponent(c.id)}>{tr("Open Field Verification")}</Link>:<span className="dui-btn dui-btn-disabled w-full">Field Locked</span>}</section>
   </div>
   <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="font-bold">{tr("Issues & Follow-up")}</h2><p className="my-2 text-sm">{c.issues.filter(i=>i.status!=='Verified').length} open issue(s) · {c.history.length} recorded activity item(s)</p><Link className="dui-btn dui-btn-outline w-full" href={root+'/issues?case='+encodeURIComponent(c.id)}>{tr("Open Issues & Follow-up")}</Link></section>
   <p className="text-xs text-base-content/60">D+3 staging demonstration — records are stored only in this browser session.</p>
  </main>
 }
 return <main className="mx-auto max-w-7xl space-y-5 px-3 py-6 text-base-content sm:px-6">
  <header className="mb-2 space-y-1">
   <p className="text-xs font-bold uppercase tracking-widest text-primary">D+3 Installation QA · Staging</p>
   <h1 className="text-2xl font-bold text-base-content">{tr(sectionTitle)}</h1>
   <p className="text-sm text-base-content/60">{view==='remote'||view==='field'||view==='issues'?'{tr('Only saved records appear here. Start new activities from Installation Customers.')}':'{tr('Select a customer to view details and continue the workflow.')}'}</p>
  </header>
  <section className="space-y-3 rounded-2xl border border-primary/15 bg-base-100/95 p-3 shadow-sm sm:p-4">
   <h2 className="flex items-center gap-2 text-base font-bold text-primary"><Filter size={19}/> {tr("Filter Customers")}</h2>
   <form className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(170px,220px)_minmax(170px,220px)_auto]" onSubmit={event=>{event.preventDefault();setSearch(draftSearch);setRegionFilter(draftRegion);setOwnerFilter(draftOwner);setExpanded(null)}}>
    <div className="relative"><Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary/70"/><input type="search" aria-label="Search customers" className="dui-input dui-input-bordered h-12 w-full rounded-2xl !pl-12" placeholder={tr('Search name, account, case ID, agent, or area...')} value={draftSearch} onChange={event=>setDraftSearch(event.target.value)}/></div>
    <select aria-label="Filter region" className="dui-select dui-select-bordered h-12 w-full rounded-2xl" value={draftRegion} onChange={event=>setDraftRegion(event.target.value)}><option value="all">{tr('All regions')}</option>{regionOptions.map(option=><option key={option} value={option}>{option}</option>)}</select>
    <select aria-label="Filter agent" className="dui-select dui-select-bordered h-12 w-full rounded-2xl" value={draftOwner} onChange={event=>setDraftOwner(event.target.value)}><option value="all">{tr('All agents')}</option>{owners.map(option=><option key={option} value={option}>{option}</option>)}</select>
    <button type="submit" className="dui-btn dui-btn-primary h-12 rounded-2xl px-6">{tr("Apply")}</button>
   </form>
   <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by customer status">
    {[{value:'all',label:'All',count:stageRecords.length},...statusOptions.map(value=>({value,label:value,count:counts[value]||0}))].map(tab=><button key={tab.value} type="button" aria-pressed={statusFilter===tab.value} onClick={()=>{setStatusFilter(tab.value);setExpanded(null)}} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition-colors ${statusFilter===tab.value?'border-primary bg-primary text-primary-content':'border-primary/15 bg-base-100 text-base-content hover:bg-primary/5'}`}>
     {tr(tab.label)}<span className={`rounded-full px-2 py-1 text-xs ${statusFilter===tab.value?'bg-base-100/20 text-primary-content':'bg-primary/10 text-primary'}`}>{tab.count.toLocaleString('id-ID')}</span>
    </button>)}
   </div>
   <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
    <div><h2 className="text-lg font-semibold text-primary">{tr("Customer List")}</h2><p className="mt-0.5 text-xs text-base-content/60">{view==='remote'||view==='field'||view==='issues'?'Only customers with a saved '+(view==='remote'?'Remote Survey':view==='field'?'Field Verification':'Issue & Follow-up')+' record are listed.':'{tr('Each installation case appears once. Click the customer card to see more details.')}'}</p></div>
    <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">{visible.length.toLocaleString('id-ID')} {tr('customers')}</span>
   </div>
   <div className="space-y-2">
   {visible.map((c,index)=>{
    const isExpanded=expanded===c.id
    const openCount=c.issues.filter(i=>i.status!=='Verified').length
    return <article key={c.id} className="overflow-hidden rounded-2xl border border-primary/15 bg-base-100 transition-shadow hover:shadow-sm">
     <button type="button" aria-expanded={isExpanded} aria-controls={'d3-customer-'+c.id} onClick={()=>setExpanded(isExpanded?null:c.id)} className="flex w-full flex-wrap items-center gap-2 px-3 py-2.5 text-left sm:gap-3 sm:px-4 sm:py-3">
      <span aria-hidden="true" className={`h-9 w-9 shrink-0 rounded-xl ${['bg-violet-100','bg-green-100','bg-amber-100','bg-sky-100'][index%4]}`}/>
      <span className="min-w-0 flex-[2_1_180px]"><strong className="block truncate text-sm font-bold text-base-content">{c.customer}</strong><span className="text-xs text-base-content/60">{c.account}</span></span>
      <span className="min-w-0 flex-[1_1_150px] text-xs text-base-content/70"><span className="block">{c.region} · {c.circle||'Unmapped'}</span><span className="block truncate">{c.site}</span></span>
      <span className="flex flex-wrap items-center gap-1.5">
       <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-blue-700">D+3</span>
       <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[11px] font-bold text-violet-700">{tr(workflowStatus(c))}</span>
       {openCount>0&&<span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">{openCount} issues</span>}
      </span>
      <span className="ml-auto text-primary">{isExpanded?<ChevronUp size={17}/>:<ChevronDown size={17}/>}</span>
     </button>
     {isExpanded&&<div id={'d3-customer-'+c.id} className="space-y-3 border-t border-primary/10 bg-base-200/25 px-4 py-3">
      <p className="text-xs">Assigned agent: <strong>{c.assignedAgent}</strong></p>
      <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
       <div><span className="block text-xs text-base-content/60">{tr("Case ID")}</span><strong>{c.id}</strong></div>
       <div><span className="block text-xs text-base-content/60">{tr("Installation Date")}</span><strong>{c.activation}</strong></div>
       <div><span className="block text-xs text-base-content/60">{tr("D+3 Due")}</span><strong>{due(c.activation)}</strong></div>
       <div><span className="block text-xs text-base-content/60">{tr("Package")}</span><strong>{c.speed} Mbps</strong></div>
       <div><span className="block text-xs text-base-content/60">{tr("Remote Survey")}</span><strong >{tr(c.remoteCompleted?'Completed':'Pending')}</strong></div>
       <div><span className="block text-xs text-base-content/60">{tr("Field Verification")}</span><strong >{tr(!c.remoteCompleted?'Locked':c.fieldCompleted?'Completed':'Pending')}</strong></div>
       <div><span className="block text-xs text-base-content/60">{tr("Open issues")}</span><strong>{openCount}</strong></div>
       <div><span className="block text-xs text-base-content/60">{tr("Current Status")}</span><strong >{tr(status(c))}</strong></div>
      </div>
      <div className="flex flex-wrap gap-2">
       <Link href={root+'/customers?case='+encodeURIComponent(c.id)} className="dui-btn dui-btn-primary">{tr("View Customer Details")}</Link>
       <Link href={root+'/remote?case='+encodeURIComponent(c.id)} className="dui-btn dui-btn-outline"><PhoneCall size={16}/> {tr("Remote Survey")}</Link>
       {c.remoteCompleted?<Link href={root+'/field?case='+encodeURIComponent(c.id)} className="dui-btn dui-btn-outline"><ClipboardCheck size={16}/> {tr("Field Verification")}</Link>:<span className="dui-btn dui-btn-disabled" title="Complete Remote Survey first"><LockKeyhole size={16}/> Field Locked</span>}
       <Link href={root+'/issues?case='+encodeURIComponent(c.id)} className="dui-btn dui-btn-outline"><Wrench size={16}/> Issues &amp; Follow-up</Link>
      </div>
     </div>}
    </article>
   })}
   {!visible.length&&<div className="rounded-2xl border border-dashed border-base-300 py-12 text-center text-sm text-base-content/60">{stageRecords.length===0?'No saved records yet. Complete the '+(view==='remote'?'Remote Survey':view==='field'?'Field Verification':'Issue & Follow-up')+' from Installation Customers first.':'No records match the selected filters.'}</div>}
   </div>
  </section>
 </main>
}
