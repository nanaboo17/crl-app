'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronDown, ChevronUp, ClipboardCheck, Filter, LockKeyhole, PhoneCall, Search, Users, Wrench } from 'lucide-react'

type Case = {
 id:string; customer:string; account:string; region:string; circle?:string|null; site:string;
 activation:string; speed:string; remoteOwner:string; fieldOwner:string;
 remote:Record<string,string>; field:Record<string,string>;
 remoteCompleted:boolean; fieldCompleted:boolean; evidence:Record<string,string>;
 issues:Array<{id:string;priority:string;description:string;status:string;owner:string}>;
 history:string[];
}
const KEY='crl_d3_staging_draft_v1'
const samples:Case[]=[
 {id:'D3-DEMO-001',customer:'Contoh Pelanggan A',account:'DEMO-000001',region:'EJ',circle:'JAVA',site:'DEMO-EJ-01',activation:'2026-12-04',speed:'100',remoteOwner:'Agent A',fieldOwner:'Agent B',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
 {id:'D3-DEMO-002',customer:'Contoh Pelanggan B',account:'DEMO-000002',region:'WJ',circle:'JAYA',site:'DEMO-WJ-02',activation:'2026-12-05',speed:'50',remoteOwner:'Agent C',fieldOwner:'Agent C',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
 {id:'D3-DEMO-003',customer:'Contoh Pelanggan C',account:'DEMO-000003',region:'06. North Sumatera',circle:'SUMATRA',site:'DEMO-NS-03',activation:'2026-12-03',speed:'300',remoteOwner:'Agent D',fieldOwner:'Agent E',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
]
function circleFrom(region:string) {
 const v=region.trim().toUpperCase().replace(/^\d{1,2}[.\s-]+/,'').replace(/[_-]/g,' ').replace(/\s+/g,' ')
 if(['JABO 1','JABO 2','WJ','WEST JAVA'].includes(v))return 'JAYA'
 if(['CJ','EJ','CENTRAL JAVA','EAST JAVA'].includes(v))return 'JAVA'
 if(['NS','SS','NORTH SUMATERA','SOUTH SUMATERA'].includes(v))return 'SUMATRA'
 return null
}
function due(value:string) {const d=new Date(value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+3);return d.toISOString().slice(0,10)}
function status(c:Case){return c.issues.some(i=>i.status!=='Verified')?'Issue Resolution Required':c.remoteCompleted&&c.fieldCompleted?'Verified':c.remoteCompleted||c.fieldCompleted?'In Progress':'Pending'}
export default function D3Customers({role,view='customers'}:{role:'agent'|'superadmin';view?:'customers'|'remote'|'field'|'issues'}) {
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
 const [name,setName]=useState('')
 const [account,setAccount]=useState('')
 const [region,setRegion]=useState('EJ')
 const [message,setMessage]=useState('')
 useEffect(()=>{try{const stored=sessionStorage.getItem(KEY);if(stored){const result=JSON.parse(stored) as Case[];if(Array.isArray(result)&&result.length>=3)setCases(result)}}catch{}setReady(true)},[])
 useEffect(()=>{if(ready)sessionStorage.setItem(KEY,JSON.stringify(cases))},[cases,ready])
 const root='/d3/'+role
 const regionOptions=Array.from(new Set(cases.map(c=>c.region))).sort()
 const owners=Array.from(new Set(cases.flatMap(c=>[c.remoteOwner,c.fieldOwner]).filter(Boolean))).sort()
 const workflowStatus=(c:Case)=>{
  if(view==='remote')return c.remoteCompleted?'Completed':'Pending'
  if(view==='field')return !c.remoteCompleted?'Locked':c.fieldCompleted?'Completed':'Pending'
  if(view==='issues')return c.issues.some(i=>i.status!=='Verified')?'Open':c.issues.length?'Resolved':'No Issues'
  return status(c)
 }
 const statusOptions=view==='remote'?['Pending','Completed']:view==='field'?['Locked','Pending','Completed']:view==='issues'?['Open','Resolved','No Issues']:['Pending','In Progress','Verified','Issue Resolution Required']
 const counts=Object.fromEntries(statusOptions.map(value=>[value,cases.filter(c=>workflowStatus(c)===value).length]))
 const visible=cases.filter(c=>{
  const text=(c.customer+' '+c.account+' '+c.id+' '+c.site+' '+c.region+' '+(c.circle||'')+' '+c.remoteOwner+' '+c.fieldOwner).toLowerCase()
  return text.includes(search.trim().toLowerCase())
   &&(regionFilter==='all'||c.region===regionFilter)
   &&(ownerFilter==='all'||c.remoteOwner===ownerFilter||c.fieldOwner===ownerFilter)
   &&(statusFilter==='all'||workflowStatus(c)===statusFilter)
 })
 const selectedCase=cases.find(c=>c.id===selectedId)
 const sectionTitle={customers:'Installation Customers',remote:'Remote Surveys',field:'Field Verification',issues:'Issues & Follow-up'}[view]
 const targetView=view==='customers'?'customers':view
 const verified=cases.filter(c=>status(c)==='Verified').length
 const pending=cases.filter(c=>status(c)==='Pending').length
 const openIssues=cases.reduce((count,c)=>count+c.issues.filter(i=>i.status!=='Verified').length,0)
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
    <span className="dui-badge dui-badge-outline mt-3">{status(c)}</span>
   </header>
   <div className="grid gap-3 sm:grid-cols-2">
    <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="font-bold">Remote Survey</h2><p className="my-2 text-sm">{c.remoteCompleted?'Completed':'Pending'} · {c.remoteOwner}</p><Link className="dui-btn dui-btn-primary w-full" href={root+'/remote?case='+encodeURIComponent(c.id)}>Open Remote Survey</Link></section>
    <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="font-bold">Field Verification</h2><p className="my-2 text-sm">{!c.remoteCompleted?'Locked until Remote Survey completed':c.fieldCompleted?'Completed':'Unlocked · Pending'} · {c.fieldOwner}</p>{c.remoteCompleted?<Link className="dui-btn dui-btn-primary w-full" href={root+'/field?case='+encodeURIComponent(c.id)}>Open Field Verification</Link>:<span className="dui-btn dui-btn-disabled w-full">Field Locked</span>}</section>
   </div>
   <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="font-bold">Issues & Follow-up</h2><p className="my-2 text-sm">{c.issues.filter(i=>i.status!=='Verified').length} open issue(s) · {c.history.length} recorded activity item(s)</p><Link className="dui-btn dui-btn-outline w-full" href={root+'/issues?case='+encodeURIComponent(c.id)}>Open Issues & Follow-up</Link></section>
   <p className="text-xs text-base-content/60">D+3 staging demonstration — records are stored only in this browser session.</p>
  </main>
 }
 function addCase(){
  if(!name.trim()||!account.trim()){setMessage('Nama pelanggan dan billing account harus diisi.');return}
  if(cases.some(c=>c.account===account.trim())){setMessage('Billing account sudah ada.');return}
  const circle=circleFrom(region);if(!circle){setMessage('Region belum dipetakan.');return}
  const item:Case={id:'D3-DEMO-'+Date.now(),customer:name.trim(),account:account.trim(),region,circle,site:'DEMO-SITE',activation:new Date().toISOString().slice(0,10),speed:'100',remoteOwner:'Unassigned',fieldOwner:'Unassigned',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]}
  setCases(old=>[item,...old]);setName('');setAccount('');setMessage('Demo pelanggan ditambahkan dan otomatis dipetakan ke '+circle)
 }
 return <main className="mx-auto max-w-7xl space-y-5 px-3 py-6 text-base-content sm:px-6">
  <header className="mb-2 space-y-1">
   <p className="text-xs font-bold uppercase tracking-widest text-primary">D+3 Installation QA · Staging</p>
   <h1 className="text-2xl font-bold text-base-content">{sectionTitle}</h1>
   <p className="text-sm text-base-content/60">Select a customer to view details and continue the workflow.</p>
  </header>
  <section className="space-y-5 rounded-[28px] border border-primary/15 bg-base-100/95 p-4 shadow-sm sm:p-6">
   <h2 className="flex items-center gap-2 text-base font-bold text-primary"><Filter size={19}/> Filter Customers</h2>
   <form className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(170px,220px)_minmax(170px,220px)_auto]" onSubmit={event=>{event.preventDefault();setSearch(draftSearch);setRegionFilter(draftRegion);setOwnerFilter(draftOwner);setExpanded(null)}}>
    <div className="relative"><Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary/70"/><input type="search" aria-label="Search customers" className="dui-input dui-input-bordered h-12 w-full rounded-2xl !pl-12" placeholder="Search name, account, case ID, agent, or area..." value={draftSearch} onChange={event=>setDraftSearch(event.target.value)}/></div>
    <select aria-label="Filter region" className="dui-select dui-select-bordered h-12 w-full rounded-2xl" value={draftRegion} onChange={event=>setDraftRegion(event.target.value)}><option value="all">All regions</option>{regionOptions.map(option=><option key={option} value={option}>{option}</option>)}</select>
    <select aria-label="Filter agent" className="dui-select dui-select-bordered h-12 w-full rounded-2xl" value={draftOwner} onChange={event=>setDraftOwner(event.target.value)}><option value="all">All agents</option>{owners.map(option=><option key={option} value={option}>{option}</option>)}</select>
    <button type="submit" className="dui-btn dui-btn-primary h-12 rounded-2xl px-6">Apply</button>
   </form>
   <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by customer status">
    {[{value:'all',label:'All',count:cases.length},...statusOptions.map(value=>({value,label:value,count:counts[value]||0}))].map(tab=><button key={tab.value} type="button" aria-pressed={statusFilter===tab.value} onClick={()=>{setStatusFilter(tab.value);setExpanded(null)}} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition-colors ${statusFilter===tab.value?'border-primary bg-primary text-primary-content':'border-primary/15 bg-base-100 text-base-content hover:bg-primary/5'}`}>
     {tab.label}<span className={`rounded-full px-2 py-1 text-xs ${statusFilter===tab.value?'bg-base-100/20 text-primary-content':'bg-primary/10 text-primary'}`}>{tab.count.toLocaleString('id-ID')}</span>
    </button>)}
   </div>
   <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
    <div><h2 className="text-xl font-semibold text-primary">Customer List</h2><p className="mt-1 text-sm text-base-content/60">Each installation case appears once. Click the customer card to see more details.</p></div>
    <span className="rounded-full bg-primary/10 px-4 py-2 text-sm font-bold text-primary">{visible.length.toLocaleString('id-ID')} customers</span>
   </div>
   <div className="space-y-3">
   {visible.map((c,index)=>{
    const isExpanded=expanded===c.id
    const openCount=c.issues.filter(i=>i.status!=='Verified').length
    return <article key={c.id} className="overflow-hidden rounded-[24px] border border-primary/15 bg-base-100 transition-shadow hover:shadow-sm">
     <button type="button" aria-expanded={isExpanded} aria-controls={'d3-customer-'+c.id} onClick={()=>setExpanded(isExpanded?null:c.id)} className="flex w-full flex-wrap items-center gap-3 p-4 text-left sm:gap-4 sm:px-5 sm:py-5">
      <span aria-hidden="true" className={`h-12 w-12 shrink-0 rounded-2xl ${['bg-violet-100','bg-green-100','bg-amber-100','bg-sky-100'][index%4]}`}/>
      <span className="min-w-0 flex-[2_1_200px]"><strong className="block truncate text-base font-extrabold text-base-content">{c.customer}</strong><span className="text-sm text-base-content/60">{c.account}</span></span>
      <span className="min-w-0 flex-[1_1_170px] text-sm text-base-content/70"><span className="block">{c.region} · {c.circle||'Unmapped'}</span><span className="block truncate">{c.site}</span></span>
      <span className="flex flex-wrap items-center gap-2">
       <span className="rounded-full bg-sky-100 px-3 py-2 text-xs font-bold text-blue-700">D+3</span>
       <span className="rounded-full bg-violet-100 px-3 py-2 text-xs font-bold text-violet-700">{workflowStatus(c)}</span>
       {openCount>0&&<span className="rounded-full bg-amber-100 px-3 py-2 text-xs font-bold text-amber-800">{openCount} issues</span>}
      </span>
      <span className="ml-auto text-primary">{isExpanded?<ChevronUp size={20}/>:<ChevronDown size={20}/>}</span>
     </button>
     {isExpanded&&<div id={'d3-customer-'+c.id} className="space-y-4 border-t border-primary/10 bg-base-200/25 px-5 py-5">
      <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
       <div><span className="block text-xs text-base-content/60">Case ID</span><strong>{c.id}</strong></div>
       <div><span className="block text-xs text-base-content/60">Installation Date</span><strong>{c.activation}</strong></div>
       <div><span className="block text-xs text-base-content/60">D+3 Due</span><strong>{due(c.activation)}</strong></div>
       <div><span className="block text-xs text-base-content/60">Package</span><strong>{c.speed} Mbps</strong></div>
       <div><span className="block text-xs text-base-content/60">Remote Survey</span><strong>{c.remoteCompleted?'Completed':'Pending'} · {c.remoteOwner}</strong></div>
       <div><span className="block text-xs text-base-content/60">Field Verification</span><strong>{!c.remoteCompleted?'Locked':c.fieldCompleted?'Completed':'Pending'} · {c.fieldOwner}</strong></div>
       <div><span className="block text-xs text-base-content/60">Open issues</span><strong>{openCount}</strong></div>
       <div><span className="block text-xs text-base-content/60">Current Status</span><strong>{status(c)}</strong></div>
      </div>
      <div className="flex flex-wrap gap-2">
       <Link href={root+'/customers?case='+encodeURIComponent(c.id)} className="dui-btn dui-btn-primary">View Customer Details</Link>
       <Link href={root+'/remote?case='+encodeURIComponent(c.id)} className="dui-btn dui-btn-outline"><PhoneCall size={16}/> Remote Survey</Link>
       {c.remoteCompleted?<Link href={root+'/field?case='+encodeURIComponent(c.id)} className="dui-btn dui-btn-outline"><ClipboardCheck size={16}/> Field Verification</Link>:<span className="dui-btn dui-btn-disabled" title="Complete Remote Survey first"><LockKeyhole size={16}/> Field Locked</span>}
       <Link href={root+'/issues?case='+encodeURIComponent(c.id)} className="dui-btn dui-btn-outline"><Wrench size={16}/> Issues &amp; Follow-up</Link>
      </div>
     </div>}
    </article>
   })}
   {!visible.length&&<div className="rounded-2xl border border-dashed border-base-300 py-12 text-center text-sm text-base-content/60">No customers match the selected filters.</div>}
   </div>
  </section>
  {role==='superadmin'&&<section className="dui-card space-y-3 border border-base-300 bg-base-100 p-4 shadow-sm">
   <h2 className="flex items-center gap-2 font-black"><Users size={18}/> Add Demo Installation</h2><div className="grid gap-3 sm:grid-cols-3"><input className="dui-input dui-input-bordered" placeholder="Customer name" value={name} onChange={e=>setName(e.target.value)}/><input className="dui-input dui-input-bordered" placeholder="Billing account" value={account} onChange={e=>setAccount(e.target.value)}/><select className="dui-select dui-select-bordered" value={region} onChange={e=>setRegion(e.target.value)}>{['JABO 1','JABO 2','WJ','CJ','EJ','NS','SS','06. North Sumatera','07. South Sumatera'].map(r=><option key={r}>{r}</option>)}</select></div><p className="text-xs">Auto-assigned circle: <strong>{circleFrom(region)||'Unmapped'}</strong></p><button type="button" className="dui-btn dui-btn-primary" onClick={addCase}>Create Demo Customer</button>
  </section>}
  {message&&<p className="dui-alert dui-alert-info" role="status">{message}</p>}
  <p className="text-xs text-base-content/60">Staging demo only. Data is saved in this browser session; no real installation customers are imported yet.</p>
 </main>
}
