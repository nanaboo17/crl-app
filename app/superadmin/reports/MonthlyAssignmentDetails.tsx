'use client'

import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { createClient } from '@/lib/supabase-browser'
import { assignmentCountLabel, type AssignmentMonth, type AssignmentReceipt } from './monthly-assignments'

export type AssignmentSelection = {
  email: string
  name: string
  month: AssignmentMonth
  count: number
  caseMonth: string
  snapshot?: AssignmentReceipt[]
}

const pageSize = 100

export default function MonthlyAssignmentDetails({
  selection, locale, onClose,
}: {
  selection: AssignmentSelection
  locale: 'en' | 'id'
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [page, setPage] = useState(1)
  const [receipts, setReceipts] = useState<AssignmentReceipt[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const id = locale === 'id'
  const totalPages = Math.ceil(selection.count / pageSize)
  const { email, month, caseMonth, snapshot } = selection
  const shownReceipts = snapshot?.slice((page - 1) * pageSize, page * pageSize) ?? receipts

  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  useEffect(() => {
    if (snapshot) return
    const request = new AbortController()
    setLoading(true)
    setFailed(false)
    async function loadPage() {
      try {
        const { data, error } = await createClient().rpc('crl_monthly_assignment_details_v1', {
          p_agent_email: email,
          p_month: `${month.key}-01`,
          p_offset: (page - 1) * pageSize,
          p_case_month: caseMonth ? `${caseMonth}-01` : null,
        }).abortSignal(request.signal)
        if (error) throw error
        if (!request.signal.aborted) setReceipts((data ?? []) as AssignmentReceipt[])
      } catch {
        if (!request.signal.aborted) setFailed(true)
      } finally {
        if (!request.signal.aborted) setLoading(false)
      }
    }
    void loadPage()
    return () => request.abort()
  }, [email, month.key, caseMonth, page, snapshot])

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="monthly-assignment-title"
      className="m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-auto rounded-2xl bg-base-100 p-5 text-base-content shadow-xl backdrop:bg-black/50">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 id="monthly-assignment-title" className="text-lg font-bold">{selection.name} · {month.label}</h3>
          <p className="text-sm text-base-content/70">
            {assignmentCountLabel(selection.count, locale)}
            {month.coverage === 'partial' && (id ? ' · Data sebagian bulan' : ' · Partial month')}
          </p>
        </div>
        <button type="button" className="dui-btn dui-btn-ghost dui-btn-sm" onClick={() => dialog.current?.close()}
          aria-label={id ? 'Tutup' : 'Close'}><X size={18} /></button>
      </div>
      {!snapshot && loading ? <p role="status">{id ? 'Memuat penugasan…' : 'Loading assignments…'}</p>
        : failed ? <p role="alert" className="text-error">{id ? 'Rincian penugasan gagal dimuat.' : 'Assignment details could not load.'}</p>
        : shownReceipts.length === 0 ? <p>{id ? 'Tidak ada penugasan.' : 'No assignments found.'}</p>
        : <div className="overflow-x-auto">
          <table className="dui-table dui-table-zebra text-xs sm:text-sm">
            <thead><tr>
              <th scope="col">Customer ID</th>
              <th scope="col">{id ? 'Tanggal diterima (WIB)' : 'Date received (WIB)'}</th>
              <th scope="col">Case Month</th>
              <th scope="col">{id ? 'Teritori' : 'Territory'}</th>
              <th scope="col">{id ? 'Jenis penugasan' : 'Assignment type'}</th>
            </tr></thead>
            <tbody>{shownReceipts.map(receipt => (
              <tr key={receipt.customer_id}>
                <td>{receipt.customer_id}</td>
                <td>{receipt.assigned_on ?? '—'}</td>
                <td>{receipt.case_month?.slice(0, 7) ?? '—'}</td>
                <td>{receipt.territory ?? '—'}</td>
                <td>{receipt.transferred === null
                  ? (id ? 'Jenis tidak tercatat' : 'Type unrecorded')
                  : receipt.transferred ? (id ? 'Transfer masuk' : 'Transfer in') : (id ? 'Penugasan baru' : 'New assignment')}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>}
      {totalPages > 1 && (
        <nav className="mt-4 flex flex-wrap gap-1" aria-label={id ? 'Halaman penugasan' : 'Assignment pages'}>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(number => (
            <button key={number} type="button" aria-current={number === page ? 'page' : undefined}
              className={`dui-btn dui-btn-sm ${number === page ? 'dui-btn-primary' : 'dui-btn-outline'}`}
              onClick={() => setPage(number)}>{number}</button>
          ))}
        </nav>
      )}
    </dialog>
  )
}
