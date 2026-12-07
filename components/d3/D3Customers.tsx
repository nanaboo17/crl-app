'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ClipboardCheck, PhoneCall, Search, Users, Wrench } from 'lucide-react'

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
 const [ready,setReady]=useState(false)
 const [name,setName]=useState('')
 const [account,setAccount]=useState('')
 const [region,setRegion]=useState('EJ')
 const [message,setMessage]=useState('')
 useEffect(()=>{try{const stored=sessionStorage.getItem(KEY);if(stored){const result=JSON.parse(stored) as Case[];if(Array.isArray(result)&&result.length>=3)setCases(result)}}catch{}setReady(true)},[])
 useEffect(()=>{if(ready)sessionStorage.setItem(KEY,JSON.stringify(cases))},[cases,ready])
 const root='/d3/'+role
 const visible=cases.filter(c=>(c.customer+' '+c.account+' '+c.site+' '+c.region+' '+(c.circle||'')).toLowerCase().includes(search.toLowerCase()))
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
 return <main className="mx-auto max-w-6xl space-y-5 px-3 py-6 text-base-content sm:px-6">
  <header className="rounded-3xl border border-[#eadfcf] bg-gradient-to-r from-[#f0e7ff] via-[#fff3cf] to-[#e6f3e8] p-6">
   <p className="text-xs font-black uppercase tracking-widest text-[#7651c5]">D+3 Installation QA · Staging</p><h1 className="mt-1 text-3xl font-black text-[#51348e]">{sectionTitle}</h1><p className="mt-2 text-sm text-[#756b80]">Select a customer record to view the details. Complete Remote Survey before Field Verification.</p>
  </header>
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
   {([['Assigned',cases.length],['Pending',pending],['Verified',verified],['Open Issues',openIssues]] as const).map(([label,value])=><article key={label} className="dui-card border border-base-300 bg-base-100 p-4 shadow-sm"><span className="text-xs text-base-content/60">{label}</span><strong className="text-3xl">{value}</strong></article>)}
  </div>
  <section className="dui-card space-y-4 border border-base-300 bg-base-100 p-4 shadow-sm">
   <div><h2 className="text-lg font-black">Customer List</h2><p className="text-xs text-base-content/60">Selesaikan Remote Survey untuk membuka Field Verification setiap pelanggan.</p></div>
   <div className="relative"><Search size={18} className="pointer-events-none absolute left-4 top-3.5 text-base-content/50"/><input type="search" className="dui-input dui-input-bordered w-full !pl-12" placeholder="Cari pelanggan, billing account, region, site..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
   <div className="grid gap-3">{visible.map(c=><article key={c.id} className="rounded-2xl border border-base-300 bg-base-100 p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-extrabold text-primary">{c.id}</p><h3 className="text-lg font-black">{c.customer}</h3><p className="text-xs text-base-content/60">Billing Account: {c.account} · Site: {c.site}</p><p className="mt-1 text-xs text-base-content/60">Region: {c.region} → {c.circle||'Unmapped'} · Speed: {c.speed} Mbps · D+3: {due(c.activation)}</p></div><span className="dui-badge dui-badge-outline">{status(c)}</span></div>
    <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-base-200 p-3 text-xs"><div><strong>Remote Survey</strong><p>{c.remoteCompleted?'Completed':'Pending'} · {c.remoteOwner}</p></div><div><strong>Field Verification</strong><p>{!c.remoteCompleted?'Locked · Complete Remote Survey first':c.fieldCompleted?'Passed':'Unlocked · Pending'} · {c.fieldOwner}</p></div></div>
    <div className="mt-4 flex flex-wrap gap-2"><Link className="dui-btn dui-btn-primary" href={root+'/'+targetView+'?case='+encodeURIComponent(c.id)}>View Customer Details</Link>{view==='field'&&!c.remoteCompleted&&<span className="dui-badge dui-badge-warning">Field locked — remote survey required</span>}</div>
   </article>)}</div>
   {!visible.length&&<p className="py-10 text-center text-sm text-base-content/60">Tidak ada pelanggan ditemukan.</p>}
  </section>
  {role==='superadmin'&&<section className="dui-card space-y-3 border border-base-300 bg-base-100 p-4 shadow-sm">
   <h2 className="flex items-center gap-2 font-black"><Users size={18}/> Add Demo Installation</h2><div className="grid gap-3 sm:grid-cols-3"><input className="dui-input dui-input-bordered" placeholder="Customer name" value={name} onChange={e=>setName(e.target.value)}/><input className="dui-input dui-input-bordered" placeholder="Billing account" value={account} onChange={e=>setAccount(e.target.value)}/><select className="dui-select dui-select-bordered" value={region} onChange={e=>setRegion(e.target.value)}>{['JABO 1','JABO 2','WJ','CJ','EJ','NS','SS','06. North Sumatera','07. South Sumatera'].map(r=><option key={r}>{r}</option>)}</select></div><p className="text-xs">Auto-assigned circle: <strong>{circleFrom(region)||'Unmapped'}</strong></p><button type="button" className="dui-btn dui-btn-primary" onClick={addCase}>Create Demo Customer</button>
  </section>}
  {message&&<p className="dui-alert dui-alert-info" role="status">{message}</p>}
  <p className="text-xs text-base-content/60">Staging demo only. Data is saved in this browser session; no real installation customers are imported yet.</p>
 </main>
}
