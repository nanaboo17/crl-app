'use client'

import { useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase-browser'

/**
 * Mandatory PDP reminder shown when the authenticated agent area loads.
 * This is an acknowledgement of work obligations, not customer consent.
 * Database RPC also enforces an acknowledgement for every Jakarta check-in day.
 */
export default function AgentPdpAcknowledgement() {
  const [accepted, setAccepted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [error, setError] = useState('')
  const [enabled, setEnabled] = useState(false)

  useEffect(() => { setEnabled(true) }, [])

  // Require a fresh acknowledgement if the agent keeps the app open past midnight WIB.
  useEffect(() => {
    const wibDate = () => new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date())
    let day = wibDate()
    const timer = window.setInterval(() => {
      const nextDay = wibDate()
      if (nextDay === day) return
      day = nextDay
      setAccepted(false)
      setCompleted(false)
      setError('')
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!enabled || completed) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [enabled, completed])

  async function acknowledge() {
    if (!accepted || saving) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcError } = await createClient().rpc('acknowledge_agent_pdp')
      if (rpcError) throw rpcError
      setCompleted(true)
      window.dispatchEvent(new Event('crl:pdp-acknowledged'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan acknowledgement. Silakan coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  if (!enabled || completed) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 sm:p-6" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="pdp-dialog-title" aria-describedby="pdp-dialog-description"
        className="flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 text-base-content shadow-2xl">
        <div className="flex items-center gap-3 border-b border-base-300 p-5">
          <div className="rounded-xl bg-primary/10 p-3 text-primary"><ShieldCheck size={28} aria-hidden="true" /></div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-primary">Indosat HiFi · CRL Tools</p>
            <h2 id="pdp-dialog-title" className="text-lg font-black">PDP Acknowledgement</h2>
            <p className="text-xs text-base-content/60">Perlindungan Data Pribadi (PDP) · GRC &amp; Audit</p>
          </div>
        </div>
        <div className="space-y-4 overflow-y-auto p-5 text-sm leading-relaxed" id="pdp-dialog-description">
          <p>Dear Rekan-rekan,</p>
          <p>Sejalan dengan komitmen IOH dalam penerapan <strong>Personal Data Protection (PDP)</strong> serta pemenuhan aspek <strong>Governance, Risk &amp; Compliance (GRC)</strong> dan Audit, setiap pengguna CRL Tools wajib memahami kewajiban dalam menjaga kerahasiaan dan melindungi data konsumen.</p>
          <p>Dalam menggunakan CRL Tools, saya memahami dan berkomitmen untuk:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Mengakses dan menggunakan data konsumen hanya untuk kepentingan pekerjaan yang sah dan sesuai kewenangan.</li>
            <li>Menjaga kerahasiaan identitas, nomor telepon, alamat, informasi tagihan, serta data pribadi konsumen lainnya.</li>
            <li>Tidak membagikan, menyalin, mengunduh, atau menyebarluaskan data konsumen ke pihak maupun media yang tidak berwenang.</li>
            <li>Menjaga keamanan akun dan perangkat serta tidak meminjamkan akses CRL Tools kepada orang lain.</li>
            <li>Segera melaporkan dugaan kebocoran, penyalahgunaan, atau insiden keamanan data melalui jalur pelaporan internal yang berlaku.</li>
          </ul>
          <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs">
            Acknowledgement ini merupakan konfirmasi pemahaman dan kewajiban pengguna dalam melindungi data konsumen, <strong>bukan pengganti persetujuan pelanggan</strong> atas pemrosesan data pribadi.
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-base-300 bg-base-200/50 p-4 font-semibold">
            <input type="checkbox" className="dui-checkbox dui-checkbox-primary mt-0.5 shrink-0"
              checked={accepted} onChange={(event) => setAccepted(event.target.checked)} disabled={saving} />
            <span>Saya telah membaca, memahami, dan bersedia mematuhi ketentuan perlindungan data pribadi konsumen yang berlaku dalam penggunaan CRL Tools.</span>
          </label>
          {error && <p role="alert" className="rounded-lg bg-error/10 p-3 text-sm text-error">{error}</p>}
        </div>
        <div className="border-t border-base-300 p-4 sm:p-5">
          <button type="button" className="dui-btn dui-btn-primary w-full" disabled={!accepted || saving} onClick={() => void acknowledge()}>
            {saving ? 'Menyimpan acknowledgement…' : 'Saya Telah Membaca & Memahami'}
          </button>
          <p className="mt-2 text-center text-xs text-base-content/60">Konfirmasi dicatat beserta akun dan waktu (WIB) sebagai bukti acknowledgement.</p>
        </div>
      </div>
    </div>
  )
}
