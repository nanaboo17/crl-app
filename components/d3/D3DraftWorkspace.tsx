'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useD3Translation } from '@/components/d3/useD3Translation'
import { ArrowLeftRight, Camera, CheckCircle2, ClipboardCheck, FileImage, Phone, Save, ShieldAlert, Wrench } from 'lucide-react'
import crlForm from '@/app/agent/customers/[customerId]/pre-visit/page.module.css'
import D3PhotoCapture from '@/components/d3/D3PhotoCapture'

type Stage = 'remote' | 'field'
type Question = { id: string; section: string; label: string; kind?: 'select' | 'text' | 'number' | 'date' | 'file'; options?: string[]; required?: boolean }
type Issue = { id: string; priority: string; description: string; status: string; owner: string }
type Case = { id: string; customer: string; account: string; region: string; circle?: string | null; site: string; activation: string; speed: string; assignedAgent: string; remote: Record<string,string>; field: Record<string,string>; remoteCompleted: boolean; fieldCompleted: boolean; evidence: Record<string,string>; issues: Issue[]; history: string[] }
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
const withCircle = (c: Case): Case => {
  const legacy=c as Case & {remoteOwner?:string;fieldOwner?:string}
  const {remoteOwner: _remoteOwner,fieldOwner: _fieldOwner,...data}=legacy
  const owner=legacy.assignedAgent||legacy.remoteOwner||legacy.fieldOwner||'Unassigned'
  return {...data,assignedAgent:owner,issues:(data.issues||[]).map(issue=>({...issue,owner})),circle:getCircleFromRegion(c.region)}
}
const evidenceLabels = ['ONT / Modem','Fiber routing','PON / LOS','Speed test','Wi-Fi coverage','Installation overview']
const initialCases: Case[] = [
  {id:'D3-DEMO-001',customer:'Contoh Pelanggan A',account:'DEMO-000001',region:'EJ',site:'DEMO-EJ-01',activation:'2026-12-04',speed:'100',assignedAgent:'Agent A',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
  {id:'D3-DEMO-002',customer:'Contoh Pelanggan B',account:'DEMO-000002',region:'WJ',site:'DEMO-WJ-02',activation:'2026-12-05',speed:'50',assignedAgent:'Agent C',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
  {id:'D3-DEMO-003',customer:'Contoh Pelanggan C',account:'DEMO-000003',region:'06. North Sumatera',site:'DEMO-NS-03',activation:'2026-12-03',speed:'300',assignedAgent:'Agent D',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[]},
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
function fieldAccessBlock(answers: Record<string,string>) {
 if (answers.F01 === 'Tidak') return { id:'F01', reason:'Lokasi pelanggan tidak berhasil dikunjungi' }
 if (answers.F02 === 'Tidak') return { id:'F02', reason:'Pelanggan/perwakilan tidak ada di lokasi' }
 if (answers.F03 === 'Declined') return { id:'F03', reason:'Pelanggan menolak izin pemeriksaan' }
 return null
}
function autoIssues(c:Case,stage:Stage) {
 const result:Issue[]=[]
 const answers=stage==='remote'?c.remote:c.field
 const checks=stage==='remote'
  ? [['R09','Ya','Reported installation damage'],['R11','Tidak','Internet unavailable'],['R12','Sering','Recurring disconnections'],['R14','Tidak menjangkau','Wi-Fi unavailable']]
  : [['F17','Offline','PON offline'],['F20','Not connected','WAN disconnected'],['F28','Fail','Throughput below approved criteria'],['F31','Unstable','Unstable connectivity'],['F16','Mismatch','ONT serial mismatch']]
 for(const [id,value,label] of checks)if(answers[id]===value&&!c.issues.some(i=>i.description===label))result.push({id:'ISS-'+Date.now()+'-'+id,priority:id==='R11'||id==='F17'||id==='F20'?'P1':'P2',description:label,status:'Open',owner:c.assignedAgent})
 if(stage==='field')for(const id of ['F07','F08','F09','F10','F11','F12','F13','F14','F19','F29']){
  if(answers[id]==='Fail'&&!c.issues.some(i=>i.description===id+' failed'))result.push({id:'ISS-'+Date.now()+'-'+id,priority:id==='F13'||id==='F19'?'P1':'P3',description:id+' failed',status:'Open',owner:c.assignedAgent})
 }
 return result
}
export default function D3DraftWorkspace({role,formStage,pageView}:{role:'agent'|'superadmin';formStage?:'remote'|'field';pageView?:'survey'|'issues'|'assignments'}) {
 const {tr,q:translateQuestion}=useD3Translation()
 const routeParams = useSearchParams()
 const section = routeParams.get('section')
 const caseId = routeParams.get('case')
 const root='/d3/'+role
 useEffect(()=>{
   if(section==='remote'||section==='field'){setStage(section)}
   if(section==='issues'||section==='assignments') {
     requestAnimationFrame(()=>document.getElementById(section==='issues'?'d3-issues':'d3-assignments')?.scrollIntoView({behavior:'smooth',block:'start'}))
   }
 },[section])
 const [cases,setCases]=useState<Case[]>(initialCases.map(withCircle))
 const [selected,setSelected]=useState('D3-DEMO-001')
 const [stage,setStage]=useState<Stage>(formStage||'remote')
 const [submitting,setSubmitting]=useState(false)
 const [fieldSubmission,setFieldSubmission]=useState<{kind:'verified'|'review'|'unsuccessful';reason?:string}|null>(null)
 const [photoPreviews,setPhotoPreviews]=useState<Record<string,string>>({})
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
 useEffect(()=>{if(caseId)setSelected(caseId)},[caseId])
 useEffect(()=>{if(formStage)setStage(formStage)},[formStage])
 useEffect(()=>{try{const saved=window.sessionStorage.getItem('crl_d3_staging_draft_v1');if(saved){const rows=JSON.parse(saved) as Case[];if(Array.isArray(rows)&&rows.length>=3)setCases(rows.map(withCircle))}}catch{}setLoaded(true)},[])
 useEffect(()=>{if(loaded)window.sessionStorage.setItem('crl_d3_staging_draft_v1',JSON.stringify(cases))},[cases,loaded])
 const current=cases.find(c=>c.id===selected)||cases[0]
 const answers=stage==='remote'?current.remote:current.field
 const questions=stage==='remote'?remoteQuestions:fieldQuestions
 const sections=Array.from(new Set(questions.map(q=>q.section)))
 const answered=questions.filter(q=>requires(q,answers)&&visible(q,answers)&&String(answers[q.id]||'').trim()).length
 const requiredCount=questions.filter(q=>requires(q,answers)&&visible(q,answers)).length
 const update=(patch:Partial<Case>)=>setCases(list=>list.map(c=>c.id===current.id?withCircle({...c,...patch}):c))
 const updateAnswer=(id:string,value:string)=>{setNotice('');update(stage==='remote'?{remote:{...answers,[id]:value},remoteCompleted:false,fieldCompleted:false}:{field:{...answers,[id]:value},fieldCompleted:false})}
 const completed=cases.filter(c=>caseStatus(c)==='Verified').length
 const pending=cases.filter(c=>caseStatus(c)==='Pending').length
 const issues=cases.reduce((n,c)=>n+c.issues.filter(i=>i.status!=='Verified').length,0)
 function addDemoCase() {
  if(!newCustomer.trim()||!newAccount.trim()){setNotice('Customer name and billing account are required.');return}
  const circle=getCircleFromRegion(newRegion)
  if(!circle){setNotice('Region is not mapped to a CRL circle.');return}
  if(cases.some(c=>c.account===newAccount.trim())){setNotice('Demo billing account already exists.');return}
  const id='D3-DEMO-'+String(Date.now())
  const created: Case=withCircle({id,customer:newCustomer.trim(),account:newAccount.trim(),region:newRegion,site:'DEMO-SITE',activation:new Date().toISOString().slice(0,10),speed:'100',assignedAgent:'Unassigned',remote:{},field:{},remoteCompleted:false,fieldCompleted:false,evidence:{},issues:[],history:[new Date().toISOString()+' · Circle auto-assigned to '+circle+' from region '+newRegion]})
  setCases(list=>[...list,created])
  setSelected(id);setNewCustomer('');setNewAccount('')
  setNotice('Demo installation routed automatically: '+newRegion+' → '+circle+'. Assign remote/field agents within that circle.')
 }
 function onEvidenceSelected(label:string,file:File|null){
  const key=current.id+'::'+label
  setPhotoPreviews(prev=>{
   const previous=prev[key]
   if(previous)URL.revokeObjectURL(previous)
   return {...prev,[key]:file?URL.createObjectURL(file):''}
  })
  update({evidence:{...current.evidence,[label]:file?.name||''}})
 }
 function captureGps() {
  if(!navigator.geolocation){setNotice('GPS is unavailable on this device.');return}
  navigator.geolocation.getCurrentPosition(p=>{
    update({field:{...current.field,F05:p.coords.latitude.toFixed(6)+', '+p.coords.longitude.toFixed(6)+' ±'+Math.round(p.coords.accuracy)+'m',F06:new Date().toISOString()}})
    setNotice('')
  },err=>setNotice('GPS capture failed: '+err.message),{enableHighAccuracy:true,timeout:20000,maximumAge:0})
 }
 function recordContactAttempt(){
  const status=current.remote.R01
  if(!status||status==='Berhasil'){setNotice('Pilih hasil kontak yang tidak berhasil pada R01.');return}
  update({history:[...current.history,new Date().toISOString()+' · Remote contact attempt: '+status]})
  setNotice('Upaya kontak tersimpan sebagai riwayat. Remote survey tetap Pending dan wajib diulang.')
 }
 function changeStage(next:Stage){setStage(next);setNotice('')}
 function submitStage() {
  if(stage==='field'&&!current.remoteCompleted){setNotice('Selesaikan Remote Survey sebelum melakukan Field Verification.');return}
  if(submitting)return
  setSubmitting(true)
  try {
   const missing=questions.filter(q=>visible(q,answers)&&requires(q,answers)&&!String(answers[q.id]||'').trim())
   if(stage==='remote'&&(answers.R01!=='Berhasil'||answers.R03!=='Ya'||answers.R04!=='Ya')){setNotice('Remote survey belum lengkap: kontak/responden belum memenuhi syarat. Simpan draft dan jadwalkan ulang.');return}
   // Record access/consent failures as legitimate incomplete inspections, not as form errors.
   // Do not claim the field check passed; create an issue for follow-up instead.
   const accessBlock=stage==='field'?fieldAccessBlock(answers):null
   if(accessBlock){
    const description='Field verification blocked: '+accessBlock.reason
    const issueExists=current.issues.some(i=>i.description===description&&i.status!=='Verified')
    const issue:Issue={id:'ISS-'+Date.now()+'-'+accessBlock.id,priority:'P2',description,status:'Open',owner:current.assignedAgent}
    update({fieldCompleted:false,issues:issueExists?current.issues:[...current.issues,issue],history:[...current.history,new Date().toISOString()+' · Field verification could not proceed: '+accessBlock.reason]})
    setNotice('')
    setFieldSubmission({kind:'unsuccessful',reason:accessBlock.reason})
    return
   }
   if(stage==='field'&&(answers.F01!=='Ya'||answers.F02!=='Ya'||answers.F03!=='Granted')){
    setNotice('Konfirmasi kunjungan, keberadaan pelanggan, dan izin inspeksi belum lengkap.');return
   }
   if(missing.length){setNotice('Isi field wajib: '+missing.map(q=>q.id).join(', '));return}
   if(stage==='field'&&evidenceLabels.some(x=>!current.evidence[x])){setNotice('Enam kategori evidence wajib sebelum menyelesaikan field verification.');return}
   const found=autoIssues(current,stage)
   const failed=stage==='field'&&(['F07','F08','F09','F10','F11','F12','F13','F14','F19','F28','F29'].some(id=>answers[id]==='Fail'||answers[id]==='Needs review'||answers[id]==='Pending threshold review')||answers.F17!=='Online'||answers.F20!=='Connected'||answers.F31!=='Stable')
   update({[stage+'Completed']:stage==='remote'?true:!failed,issues:[...current.issues,...found],history:[...current.history,new Date().toISOString()+' · '+stage+' submitted (staging draft)']})
   if(stage==='field'){
    setNotice('')
    setFieldSubmission({kind:failed||found.length>0?'review':'verified'})
   }else{
    setNotice(found.length?'Saved. '+found.length+' issue(s) created.':'Saved '+stage+' stage.')
   }
  } finally {setSubmitting(false)}
 }
 function reassign(){
  if(!newOwner.trim()||!reassignReason.trim()){setNotice('Masukkan nama/email agent baru dan alasan reassignment.');return}
  if(!current.circle){setNotice('Circle must be mapped before reassignment.');return}
  const next=newOwner.trim()
  update({assignedAgent:next,issues:current.issues.map(i=>({...i,owner:next})),history:[...current.history,new Date().toISOString()+' · Case assigned agent changed from '+current.assignedAgent+' to '+next+' · '+reassignReason.trim()]})
  setNewOwner('');setReassignReason('');setNotice('One agent now owns the full case: Remote Survey, Field Verification and Issues.')
 }
 function addIssue(){
  if(!issueText.trim())return
  update({issues:[...current.issues,{id:'ISS-'+Date.now(),description:issueText.trim(),priority:issuePriority,status:'Open',owner:current.assignedAgent}],history:[...current.history,new Date().toISOString()+' · Issue raised: '+issueText.trim()]})
  setIssueText('');setNotice('Issue added to case.')
 }
 function updateIssue(id:string,status:string){update({issues:current.issues.map(i=>i.id===id?{...i,status}:i),history:[...current.history,new Date().toISOString()+' · '+id+' → '+status]})}
 if(caseId&&loaded&&!cases.some(c=>c.id===caseId))return <main className="mx-auto max-w-3xl space-y-4 px-4 py-10"><Link href={root+'/customers'} className="dui-btn dui-btn-outline">← Installation Customers</Link><section className="rounded-2xl border border-base-300 bg-base-100 p-6"><h1 className="text-xl font-bold">Customer not found</h1><p className="mt-2 text-sm">This case is not available in the current staging session. Select a customer from the list.</p></section></main>
 if(formStage==='field'&&!loaded)return <main className="mx-auto max-w-3xl px-4 py-10"><div className="dui-card border border-base-300 bg-base-100 p-6 shadow-sm"><p className="dui-loading dui-loading-spinner dui-loading-md"/> Memeriksa status Remote Survey...</div></main>
 if(formStage==='field'&&!current.remoteCompleted)return <main className="mx-auto max-w-3xl space-y-4 px-4 py-10 text-base-content">
  <Link href={root+'/customers'} className="dui-btn dui-btn-outline">← Installation Customers</Link>
  <section className="dui-card border border-warning/40 bg-base-100 p-6 shadow-sm">
   <div className="flex items-center gap-3"><ShieldAlert size={28} className="text-warning"/><div><p className="text-xs font-bold uppercase tracking-widest text-warning">FIELD VERIFICATION LOCKED</p><h1 className="text-2xl font-black">Remote Survey harus selesai terlebih dahulu</h1></div></div>
   <p className="mt-4 text-sm text-base-content/70">Pelanggan: <strong>{current.customer}</strong> · {current.account}. Field Verification hanya dapat dimulai setelah Remote Survey untuk pelanggan ini disubmit dengan lengkap.</p>
   <div className="mt-5 flex flex-wrap gap-3"><Link className="dui-btn dui-btn-primary" href={root+'/remote?case='+encodeURIComponent(current.id)}><Phone size={17}/> Isi Remote Survey</Link><Link className="dui-btn dui-btn-outline" href={root+'/customers'}>Kembali ke Customers</Link></div>
  </section>
 </main>
 if(formStage==='field' && (!pageView || pageView==='survey')) return (
  <main className="mx-auto max-w-2xl space-y-4 px-3 py-5 text-base-content sm:px-6">
   <Link href={root+'/field'} className="dui-btn dui-btn-ghost dui-btn-sm">← Field Verification customers</Link>
   <header className="rounded-2xl border border-primary/15 bg-base-100 px-4 py-3">
    <p className="text-[11px] font-bold uppercase tracking-wide text-primary">D+3 · Field Verification</p>
    <h1 className="mt-1 text-lg font-bold">{current.customer}</h1>
    <p className="text-xs text-base-content/60">{current.account} · {current.region} · {current.site}</p>
   </header>
   {fieldSubmission ? <section className="overflow-hidden rounded-3xl border border-success/20 bg-base-100 shadow-md">
    <div className="bg-gradient-to-br from-emerald-50 via-white to-violet-50 px-6 py-10 text-center sm:px-10">
     <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 size={34}/></div>
     <p className="mt-4 text-xs font-bold uppercase tracking-[.14em] text-emerald-700">{tr("Record saved")}</p>
     <h2 className="mt-2 text-2xl font-black text-base-content" >{tr(fieldSubmission.kind==='unsuccessful'?'Unsuccessful Inspection Saved':fieldSubmission.kind==='review'?'Field Verification Submitted':'Field Verification Completed')}</h2>
     <p className="mt-3 text-sm text-base-content/70" >{tr(fieldSubmission.kind==='unsuccessful'?'The inspection outcome has been recorded for follow-up. The customer has not been marked Verified.':fieldSubmission.kind==='review'?'Your inspection was submitted and requires technical review or issue resolution. The customer has not been marked Verified.':'The field verification was successfully submitted.')}</p>
     {fieldSubmission.reason&&<p className="mx-auto mt-4 max-w-lg rounded-xl border border-warning/25 bg-warning/10 p-3 text-sm">{fieldSubmission.reason}</p>}
     <div className="mx-auto mt-5 max-w-md rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-left text-sm">
      <p className="font-bold">{current.customer}</p>
      <p className="mt-1 text-base-content/60">Billing Account: {current.account}</p>
      <p className="text-base-content/60">Case ID: {current.id}</p>
     </div>
     <div className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
      <Link href={root+'/field'} className="dui-btn dui-btn-primary flex-1">{tr("Back to Field Records")}</Link>
      <Link href={root+'/customers?case='+encodeURIComponent(current.id)} className="dui-btn dui-btn-outline flex-1">{tr("Customer Details")}</Link>
     </div>
    </div>
    <p className="border-t border-base-200 px-5 py-3 text-center text-xs text-base-content/60">Saved in this browser session for staging review. Not yet stored in Supabase.</p>
   </section> : <D3FieldWizard
    key={current.id}
    customer={current}
    onAnswer={updateAnswer}
    onEvidence={onEvidenceSelected}
    onGps={captureGps}
    photoPreviews={photoPreviews}
    onSubmit={submitStage}
    submitting={submitting}
    notice={notice}
    disabled={role==='superadmin'}
   />}
  </main>
 )
 return <div className="mx-auto max-w-7xl space-y-5 px-3 py-6 text-base-content sm:px-6">
  <div className="flex flex-wrap gap-2"><Link className="dui-btn dui-btn-outline" href={root+'/customers'}>← Installation Customers</Link><Link className="dui-btn dui-btn-outline" href={root+'/remote?case='+encodeURIComponent(current.id)}>{tr("Remote Survey")}</Link><Link className="dui-btn dui-btn-outline" href={root+'/field?case='+encodeURIComponent(current.id)}>{tr("Field Verification")}</Link></div>
  <header className="rounded-3xl border border-violet-200 bg-gradient-to-r from-violet-100 via-amber-50 to-sky-100 p-5 text-slate-800 shadow-sm sm:p-7">
   <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[.16em] text-violet-700">CRL FIELD APP · STAGING PROTOTYPE</p><h1 className="mt-1 text-3xl font-black tracking-tight">D+3 Installation QA</h1><p className="mt-2 text-sm text-slate-600">Mandatory remote + field inspection · Flexible ownership · Technical evidence · Escalation</p></div><span className="rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">DEMO DATA ONLY</span></div>
  </header>
  <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm"><strong>Prototype:</strong> These are fictional cases. Changes are saved in this browser tab session for review only. No real customer data, assignment, attendance, photo upload, or Supabase D+3 records are created. Technical pass/fail thresholds are not yet configured.</p>
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['Eligible',cases.length],['Pending',pending],['Verified',completed],['Open issues',issues]].map(([label,value])=><div key={label} className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm"><p className="text-xs font-semibold text-base-content/60">{label}</p><p className="mt-1 text-3xl font-black">{value}</p></div>)}</div>
  <div className="grid gap-4">
   <aside className="hidden space-y-3 rounded-2xl border border-base-300 bg-base-100 p-4"><label className="block text-sm font-bold">Installation cases</label><input className="dui-input dui-input-bordered w-full" placeholder="Search customer / site" value={search} onChange={e=>setSearch(e.target.value)}/>{cases.filter(c=>(c.customer+' '+c.account+' '+c.site+' '+c.region+' '+(c.circle||'')).toLowerCase().includes(search.toLowerCase())).map(c=><button key={c.id} type="button" onClick={()=>{setSelected(c.id);setNotice('')}} className={'w-full rounded-xl border p-3 text-left transition '+(selected===c.id?'border-primary bg-primary/10':'border-base-300 hover:bg-base-200')}><p className="font-bold">{c.customer}</p><p className="text-xs text-base-content/60">{c.account} · {c.region} → {c.circle||'Unmapped'}</p><p className="mt-1 text-xs">D+3: {dueDate(c.activation)} · {caseStatus(c)}</p></button>)}{role==='superadmin'&&<div className="space-y-2 rounded-xl border border-primary/20 bg-primary/5 p-3"><p className="text-sm font-bold">Create demo installation & auto-assign circle</p><input className="dui-input dui-input-bordered w-full" placeholder="Customer name" value={newCustomer} onChange={e=>setNewCustomer(e.target.value)}/><input className="dui-input dui-input-bordered w-full" placeholder="Demo billing account" value={newAccount} onChange={e=>setNewAccount(e.target.value)}/><select className="dui-select dui-select-bordered w-full" value={newRegion} onChange={e=>setNewRegion(e.target.value)}>{['JABO 1','JABO 2','WJ','CJ','EJ','NS','SS','06. North Sumatera','07. South Sumatera'].map(x=><option key={x}>{x}</option>)}</select><p className="text-xs font-semibold">Automatically routed to: {getCircleFromRegion(newRegion)||'Unmapped'}</p><button type="button" className="dui-btn dui-btn-primary w-full" onClick={addDemoCase}>Create demo case</button></div>}<button type="button" className="dui-btn dui-btn-outline w-full" onClick={()=>{setCases(initialCases.map(withCircle));setNotice('Demo reset to sample cases.')}}>Reset demo data</button></aside>
   <section className="min-w-0 space-y-4">
    <label className="block rounded-2xl border border-base-300 bg-base-100 p-4 text-sm font-bold">
      Selected Installation Customer
      <select aria-label="Select D+3 customer" value={current.id} onChange={e=>{setSelected(e.target.value);setNotice('')}} className="dui-select dui-select-bordered mt-2 w-full">
        {cases.map(c=><option key={c.id} value={c.id}>{c.customer} · {c.account} · {c.region}</option>)}
      </select>
    </label>
    {(pageView==='issues'||pageView==='assignments')&&notice&&<div className="dui-alert dui-alert-info text-sm" role="status">{notice}</div>}
    <div className="rounded-2xl border border-base-300 bg-base-100 p-4"><div className="flex flex-wrap justify-between gap-2"><div><p className="text-xs text-base-content/60">{current.id} · {current.site}</p><h2 className="text-xl font-black">{current.customer}</h2><p className="text-sm text-base-content/60">Activation: {current.activation} · D+3: {dueDate(current.activation)} · Package: {current.speed} Mbps · Circle: {current.circle||'UNMAPPED'}</p></div><span className="h-fit rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800">{caseStatus(current)}</span></div><div className="mt-4 rounded-xl bg-base-200 p-3"><p className="text-xs text-base-content/60">{tr("Assigned agent (Remote + Field)")}</p><p className="font-bold">{current.assignedAgent}</p><p className="text-xs">Remote: {current.remoteCompleted?'Completed':'Pending'} · Field: {current.fieldCompleted?'Passed':'Pending'}</p></div></div>
{(!pageView||pageView==='survey')&&<div className="rounded-2xl border border-base-300 bg-base-100 p-4">
     <div className="mb-4 hidden flex-wrap gap-2">
      <button type="button" className={'dui-btn '+(stage==='remote'?'dui-btn-primary':'dui-btn-outline')} onClick={()=>changeStage('remote')}><Phone size={17}/> Survei Telepon</button>
      <button type="button" className={'dui-btn '+(stage==='field'?'dui-btn-primary':'dui-btn-outline')} onClick={()=>changeStage('field')}><ClipboardCheck size={17}/> Verifikasi Lapangan</button>
     </div>
     <div className={crlForm.form}>
      <div className={crlForm.customerCard}>
       <span>DATA PELANGGAN · D+3 INSTALLATION</span>
       <strong>{current.customer}</strong>
       <small>Billing Account: {current.account} · Site: {current.site} · Region: {current.region} · Circle: {current.circle||'Belum dipetakan'}</small>
       <small>Instalasi: {current.activation} · Target D+3: {dueDate(current.activation)} · Paket: {current.speed} Mbps</small>
       <small>Assigned agent: {current.assignedAgent}</small>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl bg-base-100 px-2 py-1 text-xs font-semibold text-base-content/60">
       <span>{stage==='remote'?'Survei pelanggan D+3':'Pemeriksaan instalasi D+3'}</span>
       <span>{answered}/{requiredCount} pertanyaan wajib diisi</span>
      </div>
      {sections.map((section,index)=>{
        const visibleQuestions=questions.filter(q=>q.section===section&&visible(q,answers))
        if(!visibleQuestions.length)return null
        return <section key={section} className={crlForm.stepCard}>
         <div className={crlForm.stepTitle}>
          <span>{index+1}</span>
          <div><h2>{section.split(' · ')[1]||section}</h2>
           <p>{stage==='remote'?'Jawab sesuai informasi yang disampaikan pelanggan.':'Isi sesuai hasil pemeriksaan langsung di lokasi.'}</p>
          </div>
         </div>
         {visibleQuestions.map(q=>q.options?
          <div key={q.id} className={crlForm.question}>
           <label>{translateQuestion(q.label)}{requires(q,answers)?' *':''}</label>
           <div className={crlForm.choiceGrid} role="group" aria-label={translateQuestion(q.label)}>
            {q.options.map(option=><button type="button" key={option} aria-pressed={answers[q.id]===option}
              className={answers[q.id]===option?crlForm.selected:''}
              onClick={()=>updateAnswer(q.id,option)} >{translateQuestion(option)}</button>)}
           </div>
          </div>
          :<div key={q.id} className={crlForm.field}>
           <label htmlFor={'d3-'+q.id}>{translateQuestion(q.label)}{requires(q,answers)?' *':''}</label>
           {q.kind==='text'&&['R05a','R09a','R16','R21','F30'].includes(q.id)?
             <textarea id={'d3-'+q.id} rows={3} value={answers[q.id]||''} onChange={e=>updateAnswer(q.id,e.target.value)}/>:
             <input id={'d3-'+q.id} type={q.kind==='number'?'number':q.kind==='date'?'datetime-local':'text'}
             value={answers[q.id]||''} onChange={e=>updateAnswer(q.id,e.target.value)} />}
          </div>)}
         {stage==='remote'&&index===0&&answers.R01&&answers.R01!=='Berhasil'&&<div className="mt-4 space-y-3">
           <div className={crlForm.statusBox}><span>Hasil Kontak</span><strong>Belum berhasil dihubungi</strong><small>Simpan percobaan kontak. Survei telepon tetap pending.</small></div>
           <button type="button" className="dui-btn dui-btn-outline w-full" onClick={recordContactAttempt}>Simpan Upaya Kontak</button>
         </div>}
         {stage==='field'&&index===0&&<div className="mt-4 space-y-2">
           <button type="button" className="dui-btn dui-btn-outline w-full" onClick={captureGps}>Ambil GPS & Waktu Kunjungan</button>
           <p className="text-xs text-base-content/60">Sama seperti form Visit CRL, lokasi diambil dari perangkat saat kunjungan.</p>
         </div>}
        </section>
      })}
      {stage==='field'&&<section className={crlForm.stepCard}>
        <div className={crlForm.stepTitle}><span>{sections.length+1}</span><div>
         <h2>Bukti Foto Kunjungan</h2>
         <p>Pilih foto untuk keenam kategori pemeriksaan. Prototype hanya menyimpan nama file dalam sesi browser.</p>
        </div></div>
        <div className="grid gap-3 sm:grid-cols-2">
         {evidenceLabels.map(label=><label key={label} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-base-300 bg-base-200/50 p-3">
          <span className="flex items-center gap-2 text-xs font-black"><Camera size={17}/>{label} *</span>
          <input type="file" accept="image/*" capture="environment" className="dui-file-input dui-file-input-bordered w-full" onChange={e=>onEvidenceSelected(label,e.target.files?.[0]||null)}/>
          {photoPreviews[current.id+'::'+label]&&<img src={photoPreviews[current.id+'::'+label]} alt={'Preview '+label} className="max-h-44 w-full rounded-xl object-contain"/>}
          {current.evidence[label]&&<div className="flex items-center justify-between gap-2"><small className="min-w-0 truncate text-success">{current.evidence[label]}</small><button type="button" className="dui-btn dui-btn-outline dui-btn-xs" onClick={()=>onEvidenceSelected(label,null)}>Hapus</button></div>}
         </label>)}
        </div>
       </section>}
      <section className={crlForm.stepCard}>
       <div className={crlForm.stepTitle}><span>✓</span><div><h2>Penutupan</h2><p>Status dihitung dari hasil survei, pemeriksaan dan kendala terbuka.</p></div></div>
       <div className={crlForm.statusBox}><span>Status D+3</span><strong>{caseStatus(current)}</strong><small>Kedua tahap tetap wajib diselesaikan untuk status Verified.</small></div>
      </section>
      {notice&&<div role="status" className={crlForm.error}>{notice}</div>}
      <button type="button" className={crlForm.submitButton} onClick={submitStage} disabled={submitting||role==='superadmin'}>
       {submitting?'Menyimpan…':stage==='remote'?'Simpan Survei Telepon':'Simpan Verifikasi Lapangan'}
      </button>
      {stage==='remote'&&current.remoteCompleted&&<div className="rounded-xl border border-success/30 bg-success/10 p-4"><p className="mb-3 flex items-center gap-2 text-sm font-bold"><CheckCircle2 size={18}/> Remote Survey Completed — Field Verification unlocked.</p><Link href={root+'/field?case='+encodeURIComponent(current.id)} className="dui-btn dui-btn-primary w-full"><ClipboardCheck size={17}/> Continue to Field Verification</Link></div>}
      <p className="text-center text-xs text-base-content/60"><Save size={14} className="mr-1 inline"/>Draft tersimpan di browser untuk kebutuhan review staging.</p>
     </div>
    </div>}
    <div className="grid gap-4 xl:grid-cols-2">
     {(pageView==='issues')&&<section id="d3-issues" className="scroll-mt-24 rounded-2xl border border-base-300 bg-base-100 p-4"><h3 className="mb-3 flex items-center gap-2 font-black"><Wrench size={17}/> Issue & escalation</h3><div className="space-y-2">{current.issues.length===0?<p className="text-sm text-base-content/60">No issues recorded.</p>:current.issues.map(i=><div key={i.id} className="rounded-xl border border-base-300 p-3 text-sm"><p className="font-bold">{i.priority} · {i.description}</p><p className="text-xs text-base-content/60">Owner: {i.owner}</p><select className="dui-select dui-select-bordered mt-2 w-full" value={i.status} onChange={e=>updateIssue(i.id,e.target.value)}>{['Open','Assigned','In Progress','Resolved','Verified'].map(s=><option key={s}>{s}</option>)}</select></div>)}</div><div className="mt-3 space-y-2"><input className="dui-input dui-input-bordered w-full" placeholder="New issue description" value={issueText} onChange={e=>setIssueText(e.target.value)}/><div className="flex gap-2"><select className="dui-select dui-select-bordered" value={issuePriority} onChange={e=>setIssuePriority(e.target.value)}>{['P1','P2','P3','P4'].map(p=><option key={p}>{p}</option>)}</select><button type="button" className="dui-btn dui-btn-outline" onClick={addIssue}>{tr("Add issue")}</button></div></div></section>}
     {(pageView==='assignments')&&<section id="d3-assignments" className="scroll-mt-24 rounded-2xl border border-base-300 bg-base-100 p-4"><h3 className="mb-3 flex items-center gap-2 font-black"><ArrowLeftRight size={17}/> Case agent reassignment</h3><p className="mb-3 text-xs text-base-content/60">Case belongs to circle {current.circle||'UNMAPPED'} (region: {current.region}). Reassignment stays in this circle. The prototype does not verify real agent membership.</p><input className="dui-input dui-input-bordered mb-2 w-full" placeholder="New agent name / email" value={newOwner} onChange={e=>setNewOwner(e.target.value)}/><textarea className="dui-textarea dui-textarea-bordered mb-2 w-full" placeholder="Reason for reassignment" value={reassignReason} onChange={e=>setReassignReason(e.target.value)}/><button type="button" className="dui-btn dui-btn-outline" disabled={role!=='superadmin'} onClick={reassign}>{tr("Reassign case agent")}</button>{role==='agent'&&<p className="mt-2 text-xs text-base-content/60">Only Superadmin can commit reassignment. Agent may request via supervisor.</p>}</section>}
    </div>
    {(pageView==='issues'||pageView==='assignments')&&<section className="rounded-2xl border border-base-300 bg-base-100 p-4"><h3 className="font-black">{tr("Audit history (demo)")}</h3>{current.history.length?<ul className="mt-2 space-y-1 text-xs text-base-content/70">{current.history.slice().reverse().map((v,i)=><li key={i}>{v}</li>)}</ul>:<p className="mt-2 text-sm text-base-content/60">No actions recorded yet.</p>}</section>}
   </section>
  </div>
 </div>
}

/**
 * Progressive field checklist: one answer or photo at a time.
 * The selected case stays fixed; status and submission rules are shared with the existing workflow.
 */
function D3FieldWizard({
 customer, onAnswer, onEvidence, onGps, photoPreviews, onSubmit, submitting, notice, disabled,
}:{
 customer:Case
 onAnswer:(id:string,value:string)=>void
 onEvidence:(label:string,file:File|null)=>void
 onGps:()=>void
 photoPreviews:Record<string,string>
 onSubmit:()=>void
 submitting:boolean
 notice:string
 disabled:boolean
}) {
 const {tr,q:translateQuestion}=useD3Translation()
 const [step,setStep]=useState(0)
 const [stepError,setStepError]=useState('')
 const activeQuestions=fieldQuestions.filter(q=>q.id!=='F05'&&q.id!=='F06'&&visible(q,customer.field))
 const totalSteps=1+activeQuestions.length+evidenceLabels.length+1
 const index=Math.min(step,totalSteps-1)
 const isCapture=index===0
 const question=index>0&&index<=activeQuestions.length?activeQuestions[index-1]:null
 const photoIndex=index-activeQuestions.length-1
 const photoLabel=photoIndex>=0&&photoIndex<evidenceLabels.length?evidenceLabels[photoIndex]:null
 const accessBlock=fieldAccessBlock(customer.field)
 const isReview=index===totalSteps-1
 const percentage=Math.round(((index+1)/totalSteps)*100)

 function advance(value?:string) {
  if(isCapture&&(!customer.field.F05||!customer.field.F06)){
   setStepError('Capture GPS dan waktu kunjungan terlebih dahulu.')
   return
  }
  if(question&&requires(question,customer.field)&&!String(value??customer.field[question.id]??'').trim()){
   setStepError('Lengkapi jawaban ini untuk melanjutkan.')
   return
  }
  if(photoLabel&&!customer.evidence[photoLabel]){
   setStepError('Tambahkan foto sebelum melanjutkan.')
   return
  }
  setStepError('')
  setStep(i=>Math.min(i+1,totalSteps-1))
 }
 function recordAnswer(id:string,value:string,autoNext=false) {
  onAnswer(id,value)
  setStepError('')
  // If the customer cannot be inspected, stop the 30-question workflow immediately.
  // The review screen records an incomplete inspection for follow-up.
  if ((id==='F01'&&value==='Tidak')||(id==='F02'&&value==='Tidak')||(id==='F03'&&value==='Declined')) {
   setStep(totalSteps-1)
   return
  }
  if(autoNext)advance(value)
 }
 const progressDescription=tr(isCapture?'Location check-in':isReview?'Review & submit':photoLabel?'Photo evidence':question?.section.split(' · ')[1]||'Field verification')
 return <section className="overflow-hidden rounded-2xl border border-primary/15 bg-base-100 shadow-sm">
  <div className="border-b border-primary/10 bg-gradient-to-r from-violet-50 to-fuchsia-50 px-4 py-4 sm:px-5">
   <div className="flex items-center justify-between gap-2">
    <span className="text-xs font-bold text-primary" >{progressDescription}</span>
    <span className="text-xs font-semibold text-base-content/60">{tr('Step')} {index+1} of {totalSteps}</span>
   </div>
   <div className="mt-3 h-2 overflow-hidden rounded-full bg-violet-100" role="progressbar" aria-label="Field verification progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}>
    <div className="h-full rounded-full bg-primary transition-all" style={{width:percentage+'%'}}/>
   </div>
  </div>

  <div className="space-y-5 p-4 sm:p-6">
   {isCapture&&<div className="space-y-4">
    <div><p className="text-xs font-bold text-primary">{tr('Step')} 1 · Check-in</p><h2 className="mt-1 text-lg font-bold">{tr('Capture GPS & Visit Time')}</h2><p className="mt-1 text-xs text-base-content/60">Ambil lokasi dan waktu kunjungan sebelum memulai checklist. Keduanya dicatat otomatis dan tidak akan muncul sebagai pertanyaan survei.</p></div>
    <button type="button" disabled={disabled} onClick={()=>{setStepError('');onGps()}} className="dui-btn dui-btn-primary w-full">{customer.field.F05&&customer.field.F06?tr('Recapture GPS & Visit Time'):'Capture GPS & Visit Time'}</button>
    {customer.field.F05&&customer.field.F06&&<div role="status" className="rounded-xl border border-success/30 bg-success/10 p-3 text-sm"><p className="font-bold text-success">{tr('GPS & time captured')}</p><p className="mt-1 break-words text-xs">{tr('Location')}: {customer.field.F05}</p><p className="mt-1 text-xs">{tr('Visit time')}: {new Date(customer.field.F06).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'})} WIB</p></div>}
   </div>}

   {question&&<div className="space-y-4" key={question.id}>
    <div>
     <p className="text-xs font-bold text-primary">{question.id}</p>
     <h2 className="mt-1 text-lg font-bold leading-snug">{translateQuestion(question.label)}{requires(question,customer.field)&&<span className="ml-1 text-error">*</span>}</h2>
     <p className="mt-1 text-xs text-base-content/60">Pilih jawaban atau isi hasil pemeriksaan sebelum lanjut.</p>
    </div>
    {question.options?
     <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={translateQuestion(question.label)}>
      {question.options.map(option=><button key={option} type="button" disabled={disabled} aria-pressed={customer.field[question.id]===option}
       onClick={()=>recordAnswer(question.id,option,true)}
       className={'rounded-xl border px-4 py-3 text-left text-sm font-semibold transition '+(customer.field[question.id]===option?'border-primary bg-primary/10 text-primary':'border-base-300 bg-base-100 hover:border-primary/50 hover:bg-primary/5')}>
       {option}
      </button>)}
     </div>:
     <div className="space-y-3">
      {question.id==='F30'?<textarea rows={3} disabled={disabled} value={customer.field[question.id]||''} onChange={e=>recordAnswer(question.id,e.target.value)} placeholder="Optional notes" className="dui-textarea dui-textarea-bordered w-full"/>:
       <input disabled={disabled} type={question.kind==='number'?'number':'text'} inputMode={question.kind==='number'?'decimal':undefined} value={customer.field[question.id]||''} onChange={e=>recordAnswer(question.id,e.target.value)} className="dui-input dui-input-bordered w-full" />}
     </div>}
   </div>}

   {photoLabel&&<div className="space-y-4" key={photoLabel}>
    <div><p className="text-xs font-bold text-primary">Photo {photoIndex+1} of {evidenceLabels.length}</p><h2 className="mt-1 text-lg font-bold">{photoLabel} <span className="text-error">*</span></h2><p className="mt-1 text-xs text-base-content/60">Upload or capture one evidence photo to proceed.</p></div>
    <D3PhotoCapture label={photoLabel} customerId={customer.account} gps={customer.field.F05||''} disabled={disabled} onPhoto={file=>{
     onEvidence(photoLabel,file)
     setStepError('')
     setStep(i=>Math.min(i+1,totalSteps-1))
    }}/>
    {photoPreviews[customer.id+'::'+photoLabel]&&<img src={photoPreviews[customer.id+'::'+photoLabel]} alt={'Evidence '+photoLabel} className="max-h-56 w-full rounded-xl object-contain"/>}
    {customer.evidence[photoLabel]&&<p className="text-xs text-success">Selected: {customer.evidence[photoLabel]}</p>}
   </div>}

   {isReview&&<div className="space-y-3">
    <div><p className="text-xs font-bold text-primary">{tr("Final step")}</p><h2 className="mt-1 text-lg font-bold">{tr('Review & submit Field Verification')}</h2></div>
    {accessBlock ? <>
     <div className="rounded-xl border border-warning/30 bg-warning/10 p-4">
      <p className="font-bold text-warning">{tr("Inspection could not proceed")}</p>
      <p className="mt-1 text-sm">{accessBlock.reason}</p>
      <p className="mt-2 text-xs text-base-content/70">{tr('Save this outcome for follow-up. The customer will not be marked Verified. You do not need to answer technical questions or upload photos when access is unavailable.')}</p>
     </div>
     <button type="button" disabled={submitting||disabled} onClick={onSubmit} className="dui-btn dui-btn-primary w-full">{submitting?tr('Saving…'):tr('Save Unsuccessful Inspection')}</button>
     <button type="button" className="dui-btn dui-btn-outline w-full" onClick={()=>{setStep(1+activeQuestions.findIndex(q=>q.id===accessBlock.id));setStepError('')}}>{tr("Change access / consent answer")}</button>
    </> : <>
     <p className="text-sm text-base-content/70">{tr('Please check the answers and photo evidence before submitting. You can go back to change any response.')}</p>
     <div className="rounded-xl bg-base-200/60 p-3 text-sm"><p className="mb-1">{tr('GPS and visit time')}: <strong>{customer.field.F05&&customer.field.F06?tr('Captured'):tr('Missing')}</strong></p><strong>{activeQuestions.filter(q=>!requires(q,customer.field)||String(customer.field[q.id]||'').trim()).length}/{activeQuestions.length}</strong> {tr('questions completed')} · <strong>{evidenceLabels.filter(label=>customer.evidence[label]).length}/{evidenceLabels.length}</strong> {tr('photos selected')}</div>
     {customer.field.F01!=='Ya'||customer.field.F02!=='Ya'||customer.field.F03!=='Granted'
       ? <p role="alert" className="rounded-xl bg-warning/10 p-3 text-sm">{tr('Confirm location visit, customer presence, and inspection permission before submitting.')}</p>
       : <button type="button" disabled={submitting||disabled} onClick={onSubmit} className="dui-btn dui-btn-primary w-full">{submitting?tr('Saving…'):tr('Submit Field Verification')}</button>}
    </>}
    {disabled&&<p className="text-xs text-base-content/60">{tr('Only the assigned agent can submit the verification.')}</p>}
   </div>}

   {stepError&&<p role="alert" className="rounded-lg bg-error/10 p-3 text-sm text-error">{stepError}</p>}
   {notice&&<p role="status" className="rounded-lg bg-primary/10 p-3 text-sm text-base-content">{notice}</p>}
   <div className="flex items-center justify-between gap-3 border-t border-base-200 pt-4">
    <button type="button" disabled={index===0} className="dui-btn dui-btn-outline dui-btn-sm" onClick={()=>{setStep(i=>Math.max(0,i-1));setStepError('')}}>← {tr('Back')}</button>
    {!isReview&&<button type="button" disabled={disabled} className="dui-btn dui-btn-primary dui-btn-sm" onClick={()=>advance()}>{question&&!requires(question,customer.field)?tr('Skip / Next'):tr('Next')} →</button>}
   </div>
  </div>
 </section>
}
