import { BadgePercent, Info } from 'lucide-react'

export type UpfrontDiscountCustomer = {
  is_upfront_discount_30?: boolean | null
  upfront_discount_campaign?: string | null
  upfront_discount_base_amount?: number | string | null
  upfront_discount_amount?: number | string | null
  upfront_after_discount_amount?: number | string | null
  upfront_discount_source_date?: string | null
  invoice_amount?: number | string | null
}

function money(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  const parsed = Number(value)
  return Number.isFinite(parsed)
    ? 'Rp' + parsed.toLocaleString('id-ID', {minimumFractionDigits: 0, maximumFractionDigits: 2})
    : '—'
}

export function UpfrontDiscount30Badge({
  locale = 'id', className = '',
}: {locale?: string;className?: string}) {
  return <span className={`dui-badge dui-badge-success dui-badge-soft inline-flex gap-1 font-bold ${className}`}>
    <BadgePercent className="h-3.5 w-3.5" aria-hidden="true"/>
    {locale === 'id' ? 'Diskon Invoice 30%' : '30% Invoice Discount'}
  </span>
}

/**
 * Eligible population comes from BLAST, while prices are calculated from
 * the current CRL invoice in Supabase. This does not modify the actual bill.
 */
export default function UpfrontDiscount30Card({
  customer, locale = 'id',
}: {customer: UpfrontDiscountCustomer; locale?: string}) {
  if (!customer.is_upfront_discount_30) return null
  const id = locale === 'id'
  const invoice = customer.invoice_amount
  const hasInvoice = invoice !== null && invoice !== undefined && invoice !== '' && Number.isFinite(Number(invoice))
  // Always derive displayed prices from the latest invoice. Stored discount
  // fields can be null on test records or stale after an invoice sync.
  const invoiceValue = hasInvoice ? Number(invoice) : null
  const discountAmount = invoiceValue === null ? null : Math.round((invoiceValue * 30) + Number.EPSILON) / 100
  const afterDiscountAmount = invoiceValue === null || discountAmount === null ? null : invoiceValue - discountAmount

  return <section className="dui-card border border-success/30 bg-base-100 shadow-sm" aria-label={id ? 'Penawaran diskon upfront 30%' : '30% upfront discount offer'}>
    <div className="dui-card-body gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <UpfrontDiscount30Badge locale={locale}/>
          <h2 className="mt-2 text-base font-extrabold">
            {id ? 'Penawaran Upfront Discount' : 'Upfront Discount Offer'}
          </h2>
          <p className="mt-1 text-xs text-base-content/60">
            {id ? 'Otomatis dari invoice CRL saat ini (termasuk PPN sesuai invoice)' : 'Automatically calculated from the current CRL invoice (VAT as billed)'}
            {customer.upfront_discount_campaign ? ' · '+customer.upfront_discount_campaign : ''}
          </p>
        </div>
        <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success">30% OFF</span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-base-200 p-3">
          <p className="text-xs text-base-content/65">{id ? 'Invoice saat ini' : 'Current invoice'}</p>
          <p className="mt-1 text-lg font-bold tabular-nums">{money(invoiceValue)}</p>
        </div>
        <div className="rounded-xl bg-base-200 p-3">
          <p className="text-xs text-base-content/65">{id ? 'Potongan diskon 30%' : '30% discount amount'}</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-success">−{money(discountAmount)}</p>
        </div>
        <div className="col-span-2 rounded-xl border border-success/25 bg-success/10 p-3 sm:col-span-1">
          <p className="text-xs font-semibold text-base-content/70">{id ? 'Estimasi setelah diskon 30%' : 'Estimated after 30% discount'}</p>
          <p className="mt-1 text-xl font-black tabular-nums text-success">{money(afterDiscountAmount)}</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-between gap-2 border-t border-base-200 pt-2 text-xs text-base-content/70">
        <span>{id ? 'Basis kalkulasi' : 'Calculation basis'}: <strong>{money(invoice)}</strong> × 70%</span>
        <span>{id ? 'Snapshot campaign' : 'Campaign snapshot'}: <strong>{customer.upfront_discount_source_date || '2026-12-03'}</strong></span>
      </div>
      {!hasInvoice && <p className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-base-content">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true"/>
        {id ? 'Invoice belum tersedia. Estimasi diskon akan dihitung setelah invoice tersedia.' : 'Invoice unavailable. The estimate will be calculated once it is available.'}
      </p>}
      <p className="text-[11px] text-base-content/55">
        {id
          ? 'Perkiraan otomatis dari nominal invoice terkini. Nominal tagihan aktual tidak berubah; pastikan diskon disetujui dan diterapkan oleh billing sebelum menjanjikan nominal pembayaran.'
          : 'Automatic estimate based on the current invoice. The billed amount is unchanged; confirm billing approval and adjustment before quoting a payable amount.'}
      </p>
    </div>
  </section>
}
