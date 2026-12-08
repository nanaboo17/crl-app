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
 * Values come directly from the upfront campaign BLAST sheet, incl. PPN.
 * This is NOT a payment confirmation or a modification of the billing invoice.
 */
export default function UpfrontDiscount30Card({
  customer, locale = 'id',
}: {customer: UpfrontDiscountCustomer; locale?: string}) {
  if (!customer.is_upfront_discount_30) return null
  const id = locale === 'id'
  const base = customer.upfront_discount_base_amount
  const invoice = customer.invoice_amount
  const differs = base != null && invoice != null &&
    Number.isFinite(Number(base)) && Number.isFinite(Number(invoice)) &&
    Math.abs(Number(base)-Number(invoice)) > 0.01

  return <section className="dui-card border border-success/30 bg-base-100 shadow-sm" aria-label={id ? 'Penawaran diskon upfront 30%' : '30% upfront discount offer'}>
    <div className="dui-card-body gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <UpfrontDiscount30Badge locale={locale}/>
          <h2 className="mt-2 text-base font-extrabold">
            {id ? 'Penawaran Upfront Discount' : 'Upfront Discount Offer'}
          </h2>
          <p className="mt-1 text-xs text-base-content/60">
            {id ? 'Angka campaign termasuk PPN' : 'Campaign amounts include VAT'}
            {customer.upfront_discount_campaign ? ' · '+customer.upfront_discount_campaign : ''}
          </p>
        </div>
        <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success">30% OFF</span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-base-200 p-3">
          <p className="text-xs text-base-content/65">{id ? 'Harga sebelum diskon' : 'Original campaign invoice'}</p>
          <p className="mt-1 text-lg font-bold tabular-nums">{money(base)}</p>
        </div>
        <div className="rounded-xl bg-base-200 p-3">
          <p className="text-xs text-base-content/65">{id ? 'Potongan diskon 30%' : '30% discount amount'}</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-success">−{money(customer.upfront_discount_amount)}</p>
        </div>
        <div className="col-span-2 rounded-xl border border-success/25 bg-success/10 p-3 sm:col-span-1">
          <p className="text-xs font-semibold text-base-content/70">{id ? 'Setelah diskon (incl. PPN)' : 'After discount (incl. VAT)'}</p>
          <p className="mt-1 text-xl font-black tabular-nums text-success">{money(customer.upfront_after_discount_amount)}</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-between gap-2 border-t border-base-200 pt-2 text-xs text-base-content/70">
        <span>{id ? 'Invoice saat ini di CRL' : 'Current CRL invoice'}: <strong>{money(invoice)}</strong></span>
        <span>{id ? 'Snapshot campaign' : 'Campaign snapshot'}: <strong>{customer.upfront_discount_source_date || '2026-12-03'}</strong></span>
      </div>
      {differs && <p className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-base-content">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true"/>
        {id
          ? 'Nominal invoice CRL berbeda dari basis harga di file BLAST. Verifikasi penyesuaian tagihan sebelum menginformasikan nominal final kepada pelanggan.'
          : 'The current CRL invoice differs from the BLAST campaign price basis. Verify the billing adjustment before quoting a final payment amount.'}
      </p>}
      <p className="text-[11px] text-base-content/55">
        {id
          ? 'Identifikasi populasi campaign, bukan konfirmasi bahwa diskon sudah diterapkan pada invoice atau pembayaran.'
          : 'Campaign population indicator, not confirmation that a discount has been applied to the invoice or payment.'}
      </p>
    </div>
  </section>
}
