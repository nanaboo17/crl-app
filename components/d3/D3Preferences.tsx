'use client'

import { Globe2, Moon, Sun } from 'lucide-react'
import { useI18n } from '@/components/providers/i18n-provider'
import { useTheme } from '@/components/providers/theme-provider'

/** Reuse the same persisted language and theme preferences as CRL Recovery. */
export default function D3Preferences() {
 const {locale,setLocale}=useI18n()
 const {theme,toggleTheme}=useTheme()
 return <div className="flex items-center gap-2" role="group" aria-label="Language and appearance">
  <div className="inline-flex items-center rounded-full border border-base-300 bg-base-100/85 p-1 text-base-content shadow-sm">
   <Globe2 size={15} className="mx-1 text-primary" aria-hidden="true"/>
   <button type="button" aria-label="English" aria-pressed={locale==='en'} onClick={()=>setLocale('en')}
    className={'rounded-full px-2 py-1 text-[11px] font-bold '+(locale==='en'?'bg-primary text-primary-content':'text-base-content/65 hover:bg-base-200')}>EN</button>
   <button type="button" aria-label="Bahasa Indonesia" aria-pressed={locale==='id'} onClick={()=>setLocale('id')}
    className={'rounded-full px-2 py-1 text-[11px] font-bold '+(locale==='id'?'bg-primary text-primary-content':'text-base-content/65 hover:bg-base-200')}>ID</button>
  </div>
  <button type="button" aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} onClick={toggleTheme}
   className="grid h-9 w-9 place-items-center rounded-full border border-base-300 bg-base-100/85 text-base-content shadow-sm hover:bg-base-200">
   {theme==='dark'?<Sun size={16}/>:<Moon size={16}/>}
  </button>
 </div>
}
