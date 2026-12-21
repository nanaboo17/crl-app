'use client'

import { useMemo, useState } from 'react'
import { BookOpenText, CheckCircle2, ChevronDown, CircleHelp, HelpCircle, Search, ShieldCheck, Sparkles, Users, X } from 'lucide-react'
import { useI18n } from '@/components/providers/i18n-provider'
import type { FAQEntry } from './agent-faq'

type Audience = 'agent' | 'superadmin'

export default function FAQPage({ audience, agentEntries, adminEntries = [] }: { audience: Audience; agentEntries: FAQEntry[]; adminEntries?: FAQEntry[] }) {
  const { locale } = useI18n()
  const isId = locale === 'id'
  const [tab, setTab] = useState<Audience>('agent')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [expanded, setExpanded] = useState<string[]>([])

  // Never expose Superadmin FAQ in the Agent route. Authentication and role
  // enforcement are also performed by the existing server layouts.
  const allowedTab = audience === 'agent' ? 'agent' : tab
  const entries: FAQEntry[] = allowedTab === 'agent' ? agentEntries : adminEntries
  const categories = useMemo(() => [...new Set(entries.map(x => x.category))], [entries])
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('id')
    return entries.filter(x =>
      (category === 'all' || x.category === category) &&
      (!term || [x.category, x.question, x.answer, x.page ?? '', ...(x.steps ?? []), x.note ?? ''].some(part => part.toLocaleLowerCase('id').includes(term)))
    )
  }, [entries, category, search])

  const changeTab = (next: Audience) => {
    if (next === 'superadmin' && audience !== 'superadmin') return
    setTab(next)
    setCategory('all')
    setExpanded([])
    setSearch('')
  }
  const toggle = (key: string) => setExpanded(current => current.includes(key) ? current.filter(x => x !== key) : [...current, key])
  const openAll = () => setExpanded(filtered.map((x) => x.question))
  const closeAll = () => setExpanded([])

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-3xl border border-violet-200/70 bg-gradient-to-br from-violet-50 via-white to-sky-50 p-6 shadow-sm dark:border-violet-900/60 dark:from-violet-950/50 dark:via-base-100 dark:to-sky-950/30 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full bg-violet-200/30 blur-3xl dark:bg-violet-700/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-2xl">
            <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-3 py-1.5 text-xs font-bold text-violet-700 dark:border-violet-800 dark:bg-violet-950/70 dark:text-violet-200">
              <Sparkles className="h-3.5 w-3.5" /> CRL FIELD APP
            </span>
            <h1 className="text-3xl font-black tracking-tight text-base-content sm:text-4xl">
              {isId ? 'Pusat Bantuan & FAQ' : 'Help Center & FAQ'}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-base-content/70 sm:text-base">
              {isId ? 'Temukan panduan penggunaan aplikasi, aktivitas lapangan, pengelolaan pelanggan, dan pelaporan CRL.' : 'Find guidance for using the CRL app, field operations, customer management, and reporting.'}
            </p>
          </div>
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-violet-200 bg-white/80 text-violet-600 shadow-sm dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
            <BookOpenText aria-hidden="true" className="h-10 w-10" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label={isId ? 'Jenis FAQ' : 'FAQ audience'} className="inline-flex max-w-full items-center gap-1 rounded-xl bg-base-200 p-1">
            <button type="button" role="tab" aria-selected={allowedTab === 'agent'} onClick={() => changeTab('agent')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${allowedTab === 'agent' ? 'bg-base-100 text-primary shadow-sm' : 'text-base-content/70 hover:text-base-content'}`}>
              <Users className="h-4 w-4" /> Agent FAQ
            </button>
            {audience === 'superadmin' && (
              <button type="button" role="tab" aria-selected={allowedTab === 'superadmin'} onClick={() => changeTab('superadmin')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${allowedTab === 'superadmin' ? 'bg-base-100 text-primary shadow-sm' : 'text-base-content/70 hover:text-base-content'}`}>
                <ShieldCheck className="h-4 w-4" /> Superadmin FAQ
              </button>
            )}
          </div>
          <span className="inline-flex items-center gap-2 text-xs font-medium text-base-content/60">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            {entries.length} {isId ? 'pertanyaan tersedia' : 'available questions'}
          </span>
        </div>

        <div className="relative mt-5">
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-base-content/40" />
          <input type="search" value={search} onChange={e => {setSearch(e.target.value);setExpanded([])}}
            aria-label={isId ? 'Cari pertanyaan FAQ' : 'Search FAQ'}
            placeholder={isId ? 'Cari pertanyaan, kata kunci, atau topik...' : 'Search questions, keywords, or topics...'}
            className="w-full rounded-xl border border-base-300 bg-base-100 py-3.5 pl-12 pr-4 text-sm text-base-content outline-none transition placeholder:text-base-content/40 focus:border-primary focus:ring-2 focus:ring-primary/15" />
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
          <button type="button" onClick={() => {setCategory('all');setExpanded([])}}
            aria-pressed={category === 'all'}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${category === 'all' ? 'border-primary bg-primary text-primary-content' : 'border-base-300 bg-base-100 text-base-content/70 hover:border-primary/50'}`}>
            {isId ? 'Semua topik' : 'All topics'}
          </button>
          {categories.map(item => (
            <button type="button" key={item} onClick={() => {setCategory(item);setExpanded([])}}
              aria-pressed={category === item}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${category === item ? 'border-primary bg-primary text-primary-content' : 'border-base-300 bg-base-100 text-base-content/70 hover:border-primary/50'}`}>
              {item}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6" aria-label={isId ? 'Daftar pertanyaan' : 'Frequently asked questions'}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-base-content">{category === 'all' ? (isId ? 'Pertanyaan yang sering diajukan' : 'Frequently asked questions') : category}</h2>
            <p className="mt-1 text-xs text-base-content/60">{filtered.length} {isId ? 'pertanyaan ditemukan' : 'questions found'}</p>
          </div>
          {filtered.length > 0 && (
            <div className="flex gap-2">
              <button type="button" onClick={openAll} className="rounded-lg px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/10">{isId ? 'Buka semua' : 'Expand all'}</button>
              <button type="button" onClick={closeAll} className="rounded-lg px-3 py-2 text-xs font-semibold text-base-content/60 hover:bg-base-200">{isId ? 'Tutup semua' : 'Collapse all'}</button>
            </div>
          )}
        </div>
        <div className="space-y-2.5">
          {filtered.map((entry, index) => {
            const opened = expanded.includes(entry.question)
            return (
              <div key={entry.question} className={`overflow-hidden rounded-xl border transition ${opened ? 'border-primary/40 bg-primary/[0.025]' : 'border-base-300 bg-base-100 hover:border-primary/30'}`}>
                <button type="button" aria-expanded={opened} onClick={() => toggle(entry.question)}
                  className="flex w-full items-start gap-3 px-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:px-5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-base-200 text-xs font-extrabold text-base-content/60">
                    {category === 'all' ? entries.indexOf(entry) + 1 : index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold leading-relaxed text-base-content">{entry.question}</span>
                    {category === 'all' && <span className="mt-1.5 block text-[11px] font-semibold text-primary/80">{entry.category}</span>}
                  </span>
                  <ChevronDown aria-hidden="true" className={`mt-1 h-4 w-4 shrink-0 text-base-content/50 transition-transform ${opened ? 'rotate-180' : ''}`} />
                </button>
                {opened && (
                  <div className="space-y-4 border-t border-base-200 px-4 pb-5 pt-4 text-sm leading-relaxed text-base-content/80 sm:px-5 sm:pl-16">
                    {entry.page && (
                      <div className="rounded-lg border border-primary/15 bg-primary/5 px-4 py-3">
                        <p className="mb-1 text-xs font-bold uppercase tracking-wide text-primary">{isId ? 'Halaman' : 'Page'}</p>
                        <p className="font-semibold text-base-content">{entry.page}</p>
                      </div>
                    )}
                    <p>{entry.answer}</p>
                    {entry.steps && entry.steps.length > 0 && (
                      <div>
                        <h3 className="mb-3 font-bold text-base-content">{isId ? 'Langkah-langkah' : 'Steps'}</h3>
                        <ol className="space-y-3">
                          {entry.steps.map((step, stepIndex) => (
                            <li key={stepIndex} className="flex items-start gap-3">
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-extrabold text-primary">{stepIndex + 1}</span>
                              <span className="min-w-0 flex-1 pt-0.5">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                    {entry.note && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/20 dark:text-amber-100">
                        <p className="mb-1 text-xs font-extrabold uppercase tracking-wide">{isId ? 'Catatan penting' : 'Important note'}</p>
                        <p>{entry.note}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <HelpCircle aria-hidden="true" className="h-9 w-9 text-base-content/30" />
            <p className="mt-3 font-bold">{isId ? 'Tidak ada pertanyaan yang cocok' : 'No matching questions'}</p>
            <p className="mt-1 text-sm text-base-content/60">{isId ? 'Coba kata kunci lain atau pilih Semua topik.' : 'Try another keyword or select All topics.'}</p>
            <button type="button" onClick={() => {setSearch('');setCategory('all');setExpanded([])}} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-base-200 px-4 py-2 text-sm font-semibold">
              <X className="h-4 w-4" /> {isId ? 'Hapus filter' : 'Clear filters'}
            </button>
          </div>
        )}
      </section>

      <footer className="flex items-start gap-3 rounded-xl border border-base-300 bg-base-100 p-4 text-xs leading-relaxed text-base-content/60">
        <CircleHelp aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p>{isId ? 'Masih mengalami kendala? Hubungi Circle Lead atau tim support yang berwenang. Jangan membagikan data pribadi pelanggan di luar kanal kerja resmi.' : 'Still need help? Contact your Circle Lead or authorized support team. Do not share customer personal information outside approved work channels.'}</p>
      </footer>
    </div>
  )
}
