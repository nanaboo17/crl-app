'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, ArrowLeftRight, ArrowRight, Camera, CheckCircle2, ClipboardCheck, FileImage, Phone, Save, ShieldAlert, Wrench } from 'lucide-react'

type Stage = 'remote' | 'field'
type Question = { id: string; section: string; label: string; kind?: 'select' | 'text' | 'number' | 'date' | 'file'; options?: string[]; required?: boolean }
type Issue = { id: string; priority: string; description: string; status: string; owner: string }
type Case = { id: string; customer: string; account: string; region: string; circle?: string | null; site: string; activation: string; speed: string; remoteOwner: string; fieldOwner: string; remote: Record<string,string>; field: Record<string,string>; remoteCompleted: boolean; fieldCompleted: boolean; evidence: Record<string,string>; issues: Issue[]; history: string[] }
const remoteQuestions: Question[] = [
  {id:'R01',section:'A · Contact',label:'Apakah pelanggan berhasil dihubungi?',options:['Berhasil','Tidak dijawab','Nomor salah','Tidak aktif']},
  {id:'R02',section:'A · Contact',label:'Siapa yang menerima panggilan?',options:['Pelanggan','Keluarga','Perwakilan','Lainnya']},
  {id:'R03',section:'A · Contact',label:'Apakah responden dapat mengonfirmasi kondisi internet?',options:['Ya','Tidak']},
  {id:'R04',section:'A · Contact',label:'Apakah pelanggan bersedia mengikuti survei?',options:['Ya','Tidak']},
  {id:'R05',section:'A · Contact',label:'Apakah alamat pemasangan sudah sesuai?',options:['Ya','Tidak']},
  {id:'R05a',section:'A · Contact',label:'Koreksi alamat pemasangan',kind:'text'},
  {id:'R06',section:'B · Installation',label:'Pemasangan sesuai jadwal?',options:['Ya','Tidak']},
  {id:'R07',section:'B · Installation',label:'Teknisi menjelaskan penggunaan Wi-Fi dan modem?',options:['Ya','Tidak','Sebagian']},
  {id:'R08',section:'B · Installation',label:'Area instalasi ditinggalkan rapi?',options:['Ya','Tidak']},
  {id:'R09',section:'B · Installation',label:'Kerusakan atau kendala akibat pemasangan?',options:['Tidak','Ya']},
  {id:'R09a',section:'B · Installation',label:'Jelaskan kerusakan/kendala',kind:'text'},
  {id:'R10',section:'B · Installation',label:'Kepuasan proses pemasangan (1–5)',options:['1','2','3','4','5']},
  {id:'R11',section:'C · First 3 days',label:'Internet HiFi saat ini dapat digunakan?',options:['Ya','Tidak','Kadang-kadang']},
  {id:'R12',section:'C · First 3 days',label:'Internet terputus dalam 3 hari terakhir?',options:['Tidak','1–2 kali','Sering']},
  {id:'R13',section:'C · First 3 days',label:'Kecepatan sesuai kebutuhan?',options:['Ya','Tidak','Belum yakin']},
  {id:'R14',section:'C · First 3 days',label:'Jangkauan Wi-Fi?',options:['Semua area','Sebagian area','Tidak menjangkau']},
  {id:'R15',section:'C · First 3 days',label:'Ada kendala lainnya?',options:['Tidak','Ya']},
  {id:'R16',section:'C · First 3 days',label:'Jenis kendala (pisahkan dengan koma)',kind:'text'},
  {id:'R17',section:'C · First 3 days',label:'Kepuasan layanan HiFi (1–5)',options:['1','2','3','4','5']},
  {id:'R18',section:'D · Follow-up',label:'Kendala sudah dilaporkan sebelumnya?',options:['Ya','Tidak']},
  {id:'R19',section:'D · Follow-up',label:'Status penyelesaian kendala?',options:['Selesai','Belum','Sebagian']},
  {id:'R20',section:'D · Follow-up',label:'Kesediaan kunjungan field?',options:['Bersedia','Reschedule','Menolak']},
  {id:'R20a',section:'D · Follow-up',label:'Jadwal kunjungan field',kind:'date'},
  {id:'R21',section:'D · Follow-up',label:'Masukan tambahan',kind:'text',required:false},
]
const fieldQuestions: Question[] = [
  {id:'F01',section:'A · Location',label:'Lokasi pelanggan berhasil dikunjungi?',options:['Ya','Tidak']},
  {id:'F02',section:'A · Location',label:'Pelanggan/perwakilan di lokasi?',options:['Ya','Tidak']},
  {id:'F03',section:'A · Location',label:'Izin untuk pemeriksaan instalasi?',options:['Granted','Declined']},
  {id:'F04',section:'A · Location',label:'Alamat sesuai sistem?',options:['Match','Mismatch']},
  {id:'F05',section:'A · Location',label:'GPS coordinates (latitude, longitude, accuracy)',kind:'text'},
  {id:'F06',section:'A · Location',label:'Visit time',kind:'text'},
  ...[
   ['F07','Kondisi fisik ONT/modem'],['F08','Penempatan dan ventilasi ONT'],['F09','Kondisi kabel fiber'],
   ['F10','Cable routing dan pelindung'],['F11','Konektor dan entry point'],['F12','Keamanan kabel terbuka'],
   ['F13','Indikator PON/LOS'],['F14','Kerapian dan workmanship'],
  ].map(([id,label])=>({id,section:'B · Physical',label,options:['Pass','Fail','Unable to inspect']})),
  {id:'F15',section:'C · ONT & optical',label:'ONT manufacturer/model',kind:'text'},
  {id:'F16',section:'C · ONT & optical',label:'ONT serial cocok?',options:['Match','Mismatch']},
  {id:'F17',section:'C · ONT & optical',label:'PON connection',options:['Online','Offline','Unstable']},
  {id:'F18',section:'C · ONT & optical',label:'Optical RX (dBm)',kind:'number'},
  {id:'F19',section:'C · ONT & optical',label:'Optical result',options:['Pass (approved threshold)','Fail','Pending threshold review']},
  {id:'F20',section:'C · ONT & optical',label:'WAN/internet status',options:['Connected','Not connected']},
  {id:'F21',section:'D · Speed',label:'Subscribed speed (Mbps)',kind:'number'},
  {id:'F22',section:'D · Speed',label:'Download (Mbps)',kind:'number'},
  {id:'F23',section:'D · Speed',label:'Upload (Mbps)',kind:'number'},
  {id:'F24',section:'D · Speed',label:'Ping (ms)',kind:'number'},
  {id:'F25',section:'D · Speed',label:'Test connection',options:['Ethernet','Wi-Fi 5 GHz','Wi-Fi 2.4 GHz']},
  {id:'F26',section:'D · Speed',label:'Test device and Wi-Fi band',kind:'text'},
  {id:'F27',section:'D · Speed',label:'Test server/reference',kind:'text'},
  {id:'F28',section:'D · Speed',label:'Throughput result',options:['Pass (approved threshold)','Fail','Needs review']},
  {id:'F29',section:'E · Wi-Fi',label:'Signal at main usage area',options:['Pass','Fail','Unable to inspect']},
  {id:'F30',section:'E · Wi-Fi',label:'Weak-signal area',kind:'text',required:false},
  {id:'F31',section:'E · Wi-Fi',label:'Connection stability',options:['Stable','Unstable']},
  {id:'F32',section:'F · Customer confirmation',label:'Customer confirms inspection findings?',options:['Confirmed','Disagrees','Declined']},
]
function getCircleFromRegion(region: string): 'JAYA' | 'JAVA' | 'SUMATRA' | null {
  const v = region.toUpperCase().trim().replace(/^\d{1,2}[.\s-]+/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
  if (['JAYA','JABO 1','JABO1','JABODETABEK 1','JABODETABEK1','JABO 2','JABO2','JABODETABEK 2','JABODETABEK2','WJ','WEST JAVA','JAWA BARAT'].includes(v)) return 'JAYA'
  if (['JAVA','CJ','CENTRAL JAVA','JAWA TENGAH','EJ','EAST JAVA','JAWA TIMUR'].includes(v)) return 'JAVA'
  if (['SUMATRA','NS','NORTH SUMATERA','NORTH SUMATRA','SUMATERA UTARA','SUMATRA UTARA','SS','SOUTH SUMATERA','SOUTH SUMATRA','SUMATERA SELATAN','SUMATRA SELATAN'].includes(v)) return 'SUMATRA'
  return null
}
const withCircle = (c: Case): Case => ({ ...c, circle: getCircleFromRegion(c.region) })
const evidenceLabels = ['ONT / Modem','Fiber routing','PON / LOS','Speed test','Wi-Fi coverage','Installation overview']
const initialCases: Case[] = [
  {id:'D3-DEMO-001',customer:'Contoh Pelanggan A',account:'DEMO-000001',region:'EJ',site:'DEMO-EJ-01',activation:'2026-12-04',speed:'100',remoteOwner:'Agent A',fieldOwner:'Agent B',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
  {id:'D3-DEMO-002',customer:'Contoh Pelanggan B',account:'DEMO-000002',region:'WJ',site:'DEMO-WJ-02',activation:'2026-12-05',speed:'50',remoteOwner:'Agent C',fieldOwner:'Agent C',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
  {id:'D3-DEMO-003',customer:'Contoh Pelanggan C',account:'DEMO-000003',region:'06. North Sumatera',site:'DEMO-NS-03',activation:'2026-12-03',speed:'300',remoteOwner:'Agent D',fieldOwner:'Agent E',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
]
function dueDate(v:string) { const d=new Date(v+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+3);return d.toISOString().slice(0,10) }
function caseStatus(c:Case) {
  if(c.issues.some(i=>i.status!=='Verified'))return 'Issue Resolution Required'
  if(c.remoteCompleted&&c.fieldCompleted)return 'Verified'
  return c.remoteCompleted||c.fieldCompleted?'In Progress':'Pending'
}
function requires(question:Question, answers:Record<string,string>) {
  if(question.id==='R05a')return answers.R05==='Tidak'
  if(question.id==='R09a')return answers.R09==='Ya'
  if(question.id==='R16')return answers.R15==='Ya'
  if(question.id==='R19')return answers.R18==='Ya'
  if(question.id==='R20a')return answers.R20==='Bersedia'||answers.R20==='Reschedule'
  if(question.id==='R21'||question.id==='F30')return false
  return question.required!==false
}
function visible(question:Question,answers:Record<string,string>) {
  if(question.id==='R05a'||question.id==='R09a'||question.id==='R16'||question.id==='R19'||question.id==='R20a')return requires(question,answers)
  if(question.id.startsWith('R')&&question.id!=='R01'&&answers.R01&&answers.R01!=='Berhasil')return false
  return true
}
function autoIssues(c:Case,stage:Stage) {
 const result:Issue[]=[]
 const answers=stage==='remote'?c.remote:c.field
 const checks=stage==='remote'
  ? [['R09','Ya','Reported installation damage'],['R11','Tidak','Internet unavailable'],['R12','Sering','Recurring disconnections'],['R14','Tidak menjangkau','Wi-Fi unavailable']]
  : [['F17','Offline','PON offline'],['F20','Not connected','WAN disconnected'],['F28','Fail','Throughput below approved criteria'],['F31','Unstable','Unstable connectivity'],['F16','Mismatch','ONT serial mismatch']]
 for(const [id,value,label] of checks)if(answers[id]===value&&!c.issues.some(i=>i.description===label))result.push({id:'ISS-'+Date.now()+'-'+id,priority:id==='R11'||id==='F17'||id==='F20'?'P1':'P2',description:label,status:'Open',owner:c.fieldOwner})
 if(stage==='field')for(const id of ['F07','F08','F09','F10','F11','F12','F13','F14','F19','F29']){
  if(answers[id]==='Fail'&&!c.issues.some(i=>i.description===id+' failed'))result.push({id:'ISS-'+Date.now()+'-'+id,priority:id==='F13'||id==='F19'?'P1':'P3',description:id+' failed',status:'Open',owner:c.fieldOwner})
 }
 return result
}
export default function D3DraftWorkspace({role}:{role:'agent'|'superadmin'}) {
 const routeParams = useSearchParams()
 const section = routeParams.get('section')
 useEffect(()=>{
   if(section==='remote'||section==='field'){setStage(section);setStepIndex(0)}
   if(section==='issues'||section==='assignments') {
     requestAnimationFrame(()=>document.getElementById(section==='issues'?'d3-issues':'d3-assignments')?.scrollIntoView({behavior:'smooth',block:'start'}))
   }
 },[section])
 const [cases,setCases]=useState<Case[]>(initialCases.map(withCircle))
 const [selected,setSelected]=useState('D3-DEMO-001')
 const [stage,setStage]=useState<Stage>('remote')
 const [stepIndex,setStepIndex]=useState(0)
 const [previews,setPreviews]=useState<Record<string,string>>({})
 const [submitting,setSubmitting]=useState(false)
 const [search,setSearch]=useState('')
 const [notice,setNotice]=useState('')
 const [reassignReason,setReassignReason]=useState('')
 const [newOwner,setNewOwner]=useState('')
 const [issueText,setIssueText]=useState('')
 const [issuePriority,setIssuePriority]=useState('P2')
 const [loaded,setLoaded]=useState(false)
 const [newRegion,setNewRegion]=useState('EJ')
 const [newAccount,setNewAccount]=useState('')
 const [newCustomer,setNewCustomer]=useState('')
 useEffect(()=>{try{const saved=window.sessionStorage.getItem('crl_d3_staging_draft_v1');if(saved){const rows=JSON.parse(saved) as Case[];if(Array.isArray(rows)&&rows.length>=3)setCases(rows.map(withCircle))}}catch{}setLoaded(true)},[])
 useEffect(()=>{if(loaded)window.sessionStorage.setItem('crl_d3_staging_draft_v1',JSON.stringify(cases))},[cases,loaded])
 const current=cases.find(c=>c.id===selected)||cases[0]
 const answers=stage==='remote'?current.remote:current.field
 const questions=stage==='remote'?remoteQuestions:fieldQuestions
 const sections=Array.from(new Set(questions.map(q=>q.section)))
 const activeSection=sections[Math.min(stepIndex,sections.length-1)]
 const sectionQuestions=questions.filter(q=>q.section===activeSection&&visible(q,answers))
 const answered=questions.filter(q=>requires(q,answers)&&visible(q,answers)&&String(answers[q.id]||'').trim()).length
 const requiredCount=questions.filter(q=>requires(q,answers)&&visible(q,answers)).length
 const update=(patch:Partial<Case>)=>setCases(list=>list.map(c=>c.id===current.id?withCircle({...c,...patch}):c))
 const updateAnswer=(id:string,value:string)=>update({[stage]:{...answers,[id]:value}})
 const completed=cases.filter(c=>caseStatus(c)==='Verified').length
 const pending=cases.filter(c=>caseStatus(c)==='Pending').length
 const issues=cases.reduce((n,c)=>n+c.issues.filter(i=>i.status!=='Verified').length,0)
 function addDemoCase() {
  if(!newCustomer.trim()||!newAccount.trim()){setNotice('Customer name and billing account are required.');return}
  const circle=getCircleFromRegion(newRegion)
  if(!circle){setNotice('Region is not mapped to a CRL circle.');return}
  if(cases.some(c=>c.account===newAccount.trim())){setNotice('Demo billing account already exists.');return}
  const id='D3-DEMO-'+String(Date.now())
  const created: Case=withCircle({id,customer:newCustomer.trim(),account:newAccount.trim(),region:newRegion,site:'DEMO-SITE',activation:new Date().toISOString().slice(0,10),speed:'100',remoteOwner:'Unassigned',fieldOwner:'Unassigned',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[new Date().toISOString()+' · Circle auto-assigned to '+circle+' from region '+newRegion]})
  setCases(list=>[...list,created])
  setSelected(id);setNewCustomer('');setNewAccount('')
  setNotice('Demo installation routed automatically: '+newRegion+' → '+circle+'. Assign remote/field agents within that circle.')
 }
 function captureGps() {
  if(!navigator.geolocation){setNotice('GPS is unavailable on this device.');return}
  navigator.geolocation.getCurrentPosition(p=>{
    update({field:{...current.field,F05:p.coords.latitude.toFixed(6)+', '+p.coords.longitude.toFixed(6)+' ±'+Math.round(p.coords.accuracy)+'m',F06:new Date().toISOString()}})
    setNotice('GPS and timestamp captured for demo inspection.')
  },err=>setNotice('GPS capture failed: '+err.message),{enableHighAccuracy:true,timeout:20000,maximumAge:0})
 }
 function goNextStep(){
  const missing=sectionQuestions.filter(q=>requires(q,answers)&&!String(answers[q.id]||'').trim())
  if(missing.length){setNotice('Lengkapi pertanyaan wajib di langkah ini: '+missing.map(q=>q.id).join(', '));return}
  setNotice('')
  setStepIndex(i=>Math.min(i+1,sections.length-1))
 }
 function recordContactAttempt(){
  const status=current.remote.R01
  if(!status||status==='Berhasil'){setNotice('Pilih hasil kontak yang tidak berhasil pada R01.');return}
  update({history:[...current.history,new Date().toISOString()+' · Remote contact attempt: '+status]})
  setNotice('Upaya kontak tersimpan sebagai riwayat. Remote survey tetap Pending dan wajib diulang.')
 }
 function changeStage(next:Stage){setStage(next);setStepIndex(0);setNotice('')}
 function submitStage() {
  if(submitting)return
  setSubmitting(true)
  try {
   const missing=questions.filter(q=>visible(q,answers)&&requires(q,answers)&&!String(answers[q.id]||'').trim())
   if(stage==='remote'&&(answers.R01!=='Berhasil'||answers.R03!=='Ya'||answers.R04!=='Ya')){setNotice('Remote survey belum lengkap: kontak/responden belum memenuhi syarat. Simpan draft dan jadwalkan ulang.');return}
   if(stage==='field'&&(answers.F01!=='Ya'||answers.F02!=='Ya'||answers.F03!=='Granted')){setNotice('Field verification belum dapat diselesaikan: akses/persetujuan inspeksi belum terpenuhi.');return}
   if(missing.length){setNotice('Isi field wajib: '+missing.map(q=>q.id).join(', '));return}
   if(stage==='field'&&evidenceLabels.some(x=>!current.evidence[x])){setNotice('Enam kategori evidence wajib sebelum menyelesaikan field verification.');return}
   const found=autoIssues(current,stage)
   const failed=stage==='field'&&(['F07','F08','F09','F10','F11','F12','F13','F14','F19','F28','F29'].some(id=>answers[id]==='Fail'||answers[id]==='Needs review'||answers[id]==='Pending threshold review')||answers.F17!=='Online'||answers.F20!=='Connected'||answers.F31!=='Stable')
   update({[stage+'Completed']:stage==='remote'?true:!failed,issues:[...current.issues,...found],history:[...current.history,new Date().toISOString()+' · '+stage+' submitted (staging draft)']})
   setNotice(found.length?'Saved. '+found.length+' issue(s) created.':'Saved '+stage+' stage.'+(failed?' Technical review required.':''))
  } finally {setSubmitting(false)}
 }
 function reassign(){
  if(!newOwner.trim()||!reassignReason.trim()){setNotice('Masukkan nama/email owner baru dan alasan reassignment.');return}
  if(!current.circle){setNotice('Circle must be mapped before reassignment.');return}
  const key=stage==='remote'?'remoteOwner':'fieldOwner'
  update({[key]:newOwner.trim(),history:[...current.history,new Date().toISOString()+' · '+stage+' reassigned from '+current[key]+' to '+newOwner.trim()+' · '+reassignReason.trim()]})
  setNewOwner('');setReassignReason('');setNotice('Ownership updated for '+stage+' activity only.')
 }
 function addIssue(){
  if(!issueText.trim())return
  update({issues:[...current.issues,{id:'ISS-'+Date.now(),description:issueText.trim(),priority:issuePriority,status:'Open',owner:current.fieldOwner}],history:[...current.history,new Date().toISOString()+' · Issue raised: '+issueText.trim()]})
  setIssueText('');setNotice('Issue added to case.')
 }
 function updateIssue(id:string,status:string){update({issues:current.issues.map(i=>i.id===id?{...i,status}:i),history:[...current.history,new Date().toISOString()+' · '+id+' → '+status]})}
 return <div className="mx-auto max-w-7xl space-y-5 px-3 py-6 text-base-content sm:px-6">
  <header className="rounded-3xl border border-violet-200 bg-gradient-to-r from-violet-100 via-amber-50 to-sky-100 p-5 text-slate-800 shadow-sm sm:p-7">
   <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[.16em] text-violet-700">CRL FIELD APP · STAGING PROTOTYPE</p><h1 className="mt-1 text-3xl font-black tracking-tight">D+3 Installation QA</h1><p className="mt-2 text-sm text-slate-600">Mandatory remote + field inspection · Flexible ownership · Technical evidence · Escalation</p></div><span className="rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">DEMO DATA ONLY</span></div>
  </header>
  <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm"><strong>Prototype:</strong> These are fictional cases. Changes are saved in this browser tab session for review only. No real customer data, assignment, attendance, photo upload, or Supabase D+3 records are created. Technical pass/fail thresholds are not yet configured.</p>
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['Eligible',cases.length],['Pending',pending],['Verified',completed],['Open issues',issues]].map(([label,value])=><div key={label} className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm"><p className="text-xs font-semibold text-base-content/60">{label}</p><p className="mt-1 text-3xl font-black">{value}</p></div>)}</div>
  <div className="grid gap-4 lg:grid-cols-[310px_minmax(0,1fr)]">
   <aside className="space-y-3 rounded-2xl border border-base-300 bg-base-100 p-4"><label className="block text-sm font-bold">Installation cases</label><input className="dui-input dui-input-bordered w-full" placeholder="Search customer / site" value={search} onChange={e=>setSearch(e.target.value)}/>{cases.filter(c=>(c.customer+' '+c.account+' '+c.site+' '+c.region+' '+(c.circle||'')).toLowerCase().includes(search.toLowerCase())).map(c=><button key={c.id} type="button" onClick={()=>{setSelected(c.id);setNotice('')}} className={'w-full rounded-xl border p-3 text-left transition '+(selected===c.id?'border-primary bg-primary/10':'border-base-300 hover:bg-base-200')}><p className="font-bold">{c.customer}</p><p className="text-xs text-base-content/60">{c.account} · {c.region} → {c.circle||'Unmapped'}</p><p className="mt-1 text-xs">D+3: {dueDate(c.activation)} · {caseStatus(c)}</p></button>)}{role==='superadmin'&&<div className="space-y-2 rounded-xl border border-primary/20 bg-primary/5 p-3"><p className="text-sm font-bold">Create demo installation & auto-assign circle</p><input className="dui-input dui-input-bordered w-full" placeholder="Customer name" value={newCustomer} onChange={e=>setNewCustomer(e.target.value)}/><input className="dui-input dui-input-bordered w-full" placeholder="Demo billing account" value={newAccount} onChange={e=>setNewAccount(e.target.value)}/><select className="dui-select dui-select-bordered w-full" value={newRegion} onChange={e=>setNewRegion(e.target.value)}>{['JABO 1','JABO 2','WJ','CJ','EJ','NS','SS','06. North Sumatera','07. South Sumatera'].map(x=><option key={x}>{x}</option>)}</select><p className="text-xs font-semibold">Automatically routed to: {getCircleFromRegion(newRegion)||'Unmapped'}</p><button type="button" className="dui-btn dui-btn-primary w-full" onClick={addDemoCase}>Create demo case</button></div>}<button type="button" className="dui-btn dui-btn-outline w-full" onClick={()=>{setCases(initialCases.map(withCircle));setNotice('Demo reset to sample cases.')}}>Reset demo data</button></aside>
   <section className="min-w-0 space-y-4">
    <div className="rounded-2xl border border-base-300 bg-base-100 p-4"><div className="flex flex-wrap justify-between gap-2"><div><p className="text-xs text-base-content/60">{current.id} · {current.site}</p><h2 className="text-xl font-black">{current.customer}</h2><p className="text-sm text-base-content/60">Activation: {current.activation} · D+3: {dueDate(current.activation)} · Package: {current.speed} Mbps · Circle: {current.circle||'UNMAPPED'}</p></div><span className="h-fit rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800">{caseStatus(current)}</span></div><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-xl bg-base-200 p-3"><p className="text-xs text-base-content/60">Remote owner</p><p className="font-bold">{current.remoteOwner}</p><p className="text-xs">{current.remoteCompleted?'Completed':'Not complete'}</p></div><div className="rounded-xl bg-base-200 p-3"><p className="text-xs text-base-content/60">Field owner</p><p className="font-bold">{current.fieldOwner}</p><p className="text-xs">{current.fieldCompleted?'Passed':'Not passed'}</p></div></div></div>
    <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
     <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-base-200 p-2">
       <button type="button" className={'flex min-h-14 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition '+(stage==='remote'?'bg-primary text-primary-content shadow-md':'bg-base-100 text-base-content')} onClick={()=>changeStage('remote')}><Phone size={18}/> 01 · Remote Survey</button>
       <button type="button" className={'flex min-h-14 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition '+(stage==='field'?'bg-primary text-primary-content shadow-md':'bg-base-100 text-base-content')} onClick={()=>changeStage('field')}><ClipboardCheck size={18}/> 02 · Field Verification</button>
     </div>
     <div className="mb-5 space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
       <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-black uppercase tracking-widest text-primary">CRL-STYLE GUIDED SURVEY</p><h3 className="text-xl font-black">{stage==='remote'?'Survei Pelanggan D+3':'Verifikasi Instalasi D+3'}</h3></div><span className="dui-badge dui-badge-primary dui-badge-outline">Langkah {stepIndex+1} dari {sections.length}</span></div>
       <p className="text-xs text-base-content/70">{stage==='remote'?'Hubungi pelanggan, catat pengalaman instalasi dan kondisi layanan tiga hari pertama.':'Periksa instalasi, perangkat dan kualitas koneksi secara langsung.'}</p>
       <div className="h-2 overflow-hidden rounded-full bg-base-300"><div className="h-full rounded-full bg-primary transition-all" style={{width:`${((stepIndex+1)/sections.length)*100}%`}} /></div>
       <div className="flex flex-wrap gap-1.5">{sections.map((section,index)=><button key={section} type="button" onClick={()=>{setStepIndex(index);setNotice('')}} aria-current={stepIndex===index?'step':undefined} className={'rounded-full border px-3 py-2 text-xs font-bold transition '+(stepIndex===index?'border-primary bg-primary text-primary-content':'border-base-300 bg-base-100 text-base-content/70 hover:border-primary/40')}>{index+1}. {section.split(' · ')[1]||section}</button>)}</div>
       <p className="text-xs text-base-content/60">{answered} dari {requiredCount} jawaban wajib telah diisi · Draft tersimpan otomatis di sesi browser.</p>
     </div>
     <section aria-label={activeSection} className="dui-card mb-5 border border-base-300 bg-base-100 shadow-sm">
      <div className="dui-card-body gap-5">
       <div className="flex items-center gap-3 border-b border-base-300 pb-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary font-black text-primary-content">{stepIndex+1}</span><div><h3 className="text-lg font-black">{activeSection.split(' · ')[1]||activeSection}</h3><p className="text-xs text-base-content/60">Pilih jawaban yang paling sesuai dengan kondisi pelanggan.</p></div></div>
       {sectionQuestions.map(q=><div key={q.id} className="dui-fieldset gap-2 border-b border-base-200 pb-5 last:border-0 last:pb-0">
        <label className="dui-fieldset-label !justify-start !text-sm !font-bold" htmlFor={'d3-'+q.id}><span className="mr-2 rounded-lg bg-base-200 px-2 py-1 font-mono text-xs font-bold text-primary">{q.id}</span>{q.label}{requires(q,answers)&&<span className="text-error"> *</span>}</label>
        {q.options?
         <div role="group" aria-label={q.label} className={'grid gap-2 '+(q.options.length<=3?'grid-cols-2 sm:grid-cols-3':'grid-cols-2 sm:grid-cols-3')}>
          {q.options.map(o=><button key={o} type="button" aria-pressed={answers[q.id]===o} onClick={()=>updateAnswer(q.id,o)} className={'min-h-12 rounded-xl border-2 px-3 py-3 text-left text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary '+(answers[q.id]===o?'border-primary bg-primary/10 text-primary shadow-sm':'border-base-300 bg-base-100 text-base-content hover:border-primary/40')}>{answers[q.id]===o?<CheckCircle2 size={16} className="mr-2 inline"/>:null}{o}</button>)}
         </div>:
         q.kind==='text'&&(['R05a','R09a','R16','R21','F30'].includes(q.id))?<textarea id={'d3-'+q.id} rows={3} className="dui-textarea dui-textarea-bordered w-full" value={answers[q.id]||''} onChange={e=>updateAnswer(q.id,e.target.value)} placeholder="Tuliskan detailnya..." />:
         <input id={'d3-'+q.id} className="dui-input dui-input-bordered min-h-12 w-full" type={q.kind==='number'?'number':q.kind==='date'?'datetime-local':'text'} value={answers[q.id]||''} onChange={e=>updateAnswer(q.id,e.target.value)} placeholder={q.kind==='number'?'Masukkan hasil pengukuran':'Isi jawaban'} />}
       </div>)}
       {stage==='remote'&&stepIndex===0&&answers.R01&&answers.R01!=='Berhasil'&&
         <div className="dui-alert dui-alert-warning flex-col items-start"><ShieldAlert size={19}/><p className="text-sm">Pelanggan belum berhasil dihubungi. Simpan upaya kontak; survei tetap Pending dan dapat dilanjutkan pada kontak berikutnya.</p><button type="button" className="dui-btn dui-btn-outline" onClick={recordContactAttempt}>Simpan Upaya Kontak</button></div>}
       {stage==='field'&&stepIndex===0&&<div className="rounded-xl border border-info/30 bg-info/5 p-3"><button type="button" className="dui-btn dui-btn-outline w-full" onClick={captureGps}>Capture GPS & Waktu Kunjungan</button><p className="mt-2 text-xs text-base-content/60">Gunakan izin lokasi perangkat. Hasil GPS dan waktu akan mengisi F05 dan F06 otomatis.</p></div>}
      </div>
     </section>
     {stage==='field'&&stepIndex===sections.length-1&&
      <section className="dui-card mb-5 border border-base-300 bg-base-100 shadow-sm"><div className="dui-card-body gap-4"><div className="flex items-center gap-2"><Camera className="text-primary" size={22}/><div><h3 className="font-black">Bukti Foto Kunjungan</h3><p className="text-xs text-base-content/60">Enam kategori wajib seperti form Visit CRL. Prototype hanya mencatat nama file; foto tidak diunggah ke server.</p></div></div><div className="grid gap-3 sm:grid-cols-2">{evidenceLabels.map(label=><label key={label} className="block rounded-xl border-2 border-dashed border-base-300 bg-base-200/50 p-3"><span className="mb-2 flex items-center gap-2 text-sm font-bold"><FileImage size={16} className="text-primary"/>{label} <span className="text-error">*</span></span><input type="file" accept="image/*" capture="environment" className="dui-file-input dui-file-input-bordered w-full max-w-full" onChange={e=>update({evidence:{...current.evidence,[label]:e.target.files?.[0]?.name||''}})}/>{current.evidence[label]&&<p className="mt-2 text-xs font-semibold text-success">✓ {current.evidence[label]}</p>}</label>)}</div></div></section>}
     {notice&&<div role="status" className="dui-alert dui-alert-info mb-4 text-sm">{notice}</div>}
     <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-base-300 bg-base-100/95 p-3 shadow-xl backdrop-blur">
       <button type="button" className="dui-btn dui-btn-outline min-w-28" disabled={stepIndex===0} onClick={()=>{setStepIndex(i=>Math.max(0,i-1));setNotice('')}}><ArrowLeft size={17}/> Sebelumnya</button>
       <span className="hidden text-xs font-semibold text-base-content/60 sm:block">Langkah {stepIndex+1}/{sections.length}</span>
       {stepIndex<sections.length-1?
         <button type="button" className="dui-btn dui-btn-primary min-w-32" onClick={goNextStep}>Selanjutnya <ArrowRight size={17}/></button>:
         <button type="button" className="dui-btn dui-btn-primary min-w-32" onClick={submitStage} disabled={submitting||role==='superadmin'}>{submitting?<span className="dui-loading dui-loading-spinner dui-loading-sm"/>:<CheckCircle2 size={17}/>} {submitting?'Menyimpan...':'Kirim '+(stage==='remote'?'Survei':'Verifikasi')}</button>}
     </div>
    </div>
    <div className="grid gap-4 xl:grid-cols-2">
     <section id="d3-issues" className="scroll-mt-24 rounded-2xl border border-base-300 bg-base-100 p-4"><h3 className="mb-3 flex items-center gap-2 font-black"><Wrench size={17}/> Issue & escalation</h3><div className="space-y-2">{current.issues.length===0?<p className="text-sm text-base-content/60">No issues recorded.</p>:current.issues.map(i=><div key={i.id} className="rounded-xl border border-base-300 p-3 text-sm"><p className="font-bold">{i.priority} · {i.description}</p><p className="text-xs text-base-content/60">Owner: {i.owner}</p><select className="dui-select dui-select-bordered mt-2 w-full" value={i.status} onChange={e=>updateIssue(i.id,e.target.value)}>{['Open','Assigned','In Progress','Resolved','Verified'].map(s=><option key={s}>{s}</option>)}</select></div>)}</div><div className="mt-3 space-y-2"><input className="dui-input dui-input-bordered w-full" placeholder="New issue description" value={issueText} onChange={e=>setIssueText(e.target.value)}/><div className="flex gap-2"><select className="dui-select dui-select-bordered" value={issuePriority} onChange={e=>setIssuePriority(e.target.value)}>{['P1','P2','P3','P4'].map(p=><option key={p}>{p}</option>)}</select><button type="button" className="dui-btn dui-btn-outline" onClick={addIssue}>Add issue</button></div></div></section>
     <section id="d3-assignments" className="scroll-mt-24 rounded-2xl border border-base-300 bg-base-100 p-4"><h3 className="mb-3 flex items-center gap-2 font-black"><ArrowLeftRight size={17}/> Flexible reassignment</h3><p className="mb-3 text-xs text-base-content/60">Case belongs to circle {current.circle||'UNMAPPED'} (region: {current.region}). Reassignment stays in this circle. The prototype does not verify real agent membership.</p><input className="dui-input dui-input-bordered mb-2 w-full" placeholder="New agent name / email" value={newOwner} onChange={e=>setNewOwner(e.target.value)}/><textarea className="dui-textarea dui-textarea-bordered mb-2 w-full" placeholder="Reason for reassignment" value={reassignReason} onChange={e=>setReassignReason(e.target.value)}/><button type="button" className="dui-btn dui-btn-outline" disabled={role!=='superadmin'} onClick={reassign}>Reassign {stage} owner</button>{role==='agent'&&<p className="mt-2 text-xs text-base-content/60">Only Superadmin can commit reassignment. Agent may request via supervisor.</p>}</section>
    </div>
    <section className="rounded-2xl border border-base-300 bg-base-100 p-4"><h3 className="font-black">Audit history (demo)</h3>{current.history.length?<ul className="mt-2 space-y-1 text-xs text-base-content/70">{current.history.slice().reverse().map((v,i)=><li key={i}>{v}</li>)}</ul>:<p className="mt-2 text-sm text-base-content/60">No actions recorded yet.</p>}</section>
   </section>
  </div>
 </div>
}
