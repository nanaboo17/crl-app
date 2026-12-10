'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { AlertCircle, Save, UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase-browser'
import { useI18n } from '@/components/providers/i18n-provider'
import SuperadminPageHeader from '@/components/superadmin/SuperadminPageHeader'
import styles from './page.module.css'

const ROLES = ['agent', 'admin', 'superadmin'] as const
type Role = (typeof ROLES)[number]

function roleLabelKey(role: Role): string {
  if (role === 'admin') return 'superadmin.agents.edit.roleAdmin'
  if (role === 'superadmin') return 'superadmin.agents.edit.roleSuperadmin'
  return 'superadmin.agents.edit.roleAgent'
}

export default function EditAgentPage() {
  const { locale, t } = useI18n()
  const tx = (en: string, id: string) => (locale === 'id' ? id : en)
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  const email = decodeURIComponent(params.email as string)

  const [name, setName] = useState('')
  const [organization, setOrganization] = useState('')
  const [phoneNum, setPhoneNum] = useState('')
  const [region, setRegion] = useState('')
  const [allowedRegions, setAllowedRegions] = useState<string[]>(['JABO 1', 'JABO 2', 'WJ', 'CJ', 'EJ', 'NS', 'SS'])
  const [isCircleLead, setIsCircleLead] = useState(false)
  const [canEditRole, setCanEditRole] = useState(false)
  const [role, setRole] = useState<Role>('agent')
  const [active, setActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadAgent() {
      setLoading(true)
      setError('')
      const { data, error: loadError } = await supabase
        .from('agents')
        .select('agent_name,organization,role,active,phone_num,region,circle_id')
        .eq('email', email)
        .single()

      if (cancelled) return
      if (loadError || !data) {
        setError(loadError?.message || tx('Unable to load this account.', 'Akun ini tidak dapat dimuat.'))
        setLoading(false)
        return
      }

      setName(data.agent_name || '')
      setOrganization(data.organization ?? '')
      setPhoneNum(data.phone_num ?? '')
      setRegion(data.region ?? '')
      setRole(data.role)
      setActive(data.active)
      // Restrict the choices presented to Circle Leads. The saving RPC
      // independently validates the Circle using the authenticated user.
      const {data:{user}} = await supabase.auth.getUser()
      if (user?.email) {
        const {data:actor} = await supabase.from('agents')
          .select('circle_id,role').ilike('email',user.email).maybeSingle()
        if (actor?.role === 'superadmin' && !actor.circle_id) {
          if (!cancelled) setCanEditRole(user.email.toLowerCase() !== email.toLowerCase())
        }
        if (actor?.role === 'superadmin' && actor.circle_id) {
          const {data:circleRegions} = await supabase.from('circle_regions')
            .select('region_code').eq('circle_id',actor.circle_id)
          if (!cancelled) {
            setIsCircleLead(true)
            if (circleRegions) setAllowedRegions(circleRegions.map(row => row.region_code))
          }
        }
      }
      if (cancelled) return
      setLoading(false)
    }

    void loadAgent()
    return () => { cancelled = true }
  }, [email])

  async function saveAgent() {
    if (!name.trim()) {
      setError(tx('Agent name is required.', 'Nama agen wajib diisi.'))
      return
    }

    const digits = phoneNum.replace(/\D/g, '')
    if (digits && (!/^(0|62)\d{8,13}$/.test(digits) || digits.length > 15)) {
      setError(tx('Enter 10–15 digits starting with 0 or 62.', 'Masukkan 10–15 digit yang diawali 0 atau 62.'))
      return
    }
    if (isCircleLead && region && !allowedRegions.includes(region)) {
      setError(tx('Choose a region in your Circle.', 'Pilih region di Circle Anda.'))
      return
    }

    setSaving(true)
    setError('')

    // The RPC enforces the administrator's Circle on the database side.
    // Unlike a client-side filter, a caller cannot update an agent in another Circle.
    const { error: saveError } = await supabase.rpc('crl_update_circle_agent_profile_v4', {
      p_agent_email: email,
      p_agent_name: name.trim(),
      p_organization: organization.trim() || '',
      p_active: active,
      p_phone_num: digits || null,
      p_region: region || null,
      p_role: role,
    })

    if (saveError) {
      setError(saveError.message)
      setSaving(false)
      return
    }

    router.push('/superadmin/agents')
    router.refresh()
  }

  return (
    <div className={styles.page}>
      <SuperadminPageHeader
        breadcrumbs={[
          { label: t('superadmin.bc.superadmin'), href: '/superadmin' },
          { label: t('superadmin.bc.agents'), href: '/superadmin/agents' },
          { label: name || email },
        ]}
        title={t('superadmin.agents.edit.title')}
        description={tx('Edit agent details, phone number, and region. Circle is assigned automatically from region.', 'Edit detail agen, nomor telepon, dan region. Circle otomatis mengikuti region.')}
      />

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>{tx('TEAM PROFILE', 'PROFIL TIM')}</span>
          <h2>{loading ? tx('Loading account…', 'Memuat akun…') : name || '—'}</h2>
          <p>{email}</p>
        </div>
        <span className={`${styles.heroBadge} ${active ? styles.heroBadgeActive : styles.heroBadgeInactive}`}>
          <span aria-hidden="true">●</span>
          {active ? t('superadmin.status.active') : t('superadmin.status.inactive')}
        </span>
      </section>

      <section className={styles.formCard}>
        <div className={styles.formHead}>
          <div className={styles.formIcon}><UserRound aria-hidden="true" className="h-5 w-5" /></div>
          <div>
            <h3>{tx('Account details', 'Detail akun')}</h3>
            <p>{tx('Changes are applied to this CRL user account.', 'Perubahan akan diterapkan ke akun pengguna CRL ini.')}</p>
          </div>
        </div>

        <div className={styles.formBody}>
          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label htmlFor="agent-email">{t('superadmin.agents.edit.emailLabel')}</label>
              <input id="agent-email" type="email" value={email} disabled className={styles.input} />
            </div>

            <div className={styles.field}>
              <label htmlFor="agent-name">{t('superadmin.agents.edit.nameLabel')}</label>
              <input id="agent-name" type="text" value={name} onChange={(e) => setName(e.target.value)} disabled={loading || saving} className={styles.input} />
            </div>

            <div className={styles.field}>
              <label htmlFor="organization">{tx('Organization', 'Organisasi')}</label>
              <input id="organization" type="text" autoComplete="organization" placeholder={tx('e.g. IOH, Field Agent, vendor', 'contoh: IOH, Field Agent, vendor')} value={organization} onChange={(e) => setOrganization(e.target.value)} disabled={loading || saving} className={styles.input} />
            </div>

            <div className={styles.field}>
              <label htmlFor="agent-phone">{tx('Phone Number', 'Nomor Telepon')}</label>
              <input id="agent-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx / 62xxxxxxxxxxx" value={phoneNum} onChange={(e) => setPhoneNum(e.target.value)} disabled={loading || saving} className={styles.input} />
              <p className="mt-1 text-xs text-base-content/60">{tx('10–15 digits, starting with 0 or 62. Optional.', '10–15 digit, diawali 0 atau 62. Opsional.')}</p>
            </div>

            <div className={styles.field}>
              <label htmlFor="agent-region">{tx('Region', 'Region')}</label>
              <select id="agent-region" value={region} onChange={(e) => setRegion(e.target.value)} disabled={loading || saving} className={styles.select}>
                <option value="">{tx('No region selected', 'Belum pilih region')}</option>
                {allowedRegions.map(code => <option key={code} value={code}>{code}</option>)}
              </select>
              <p className="mt-1 text-xs text-base-content/60">{isCircleLead
                ? tx('Only regions in your Circle can be selected.', 'Hanya region dalam Circle Anda yang dapat dipilih.')
                : tx('Changing region automatically updates the agent Circle, not historical customer assignments.', 'Mengubah region otomatis memperbarui Circle agen, bukan assignment pelanggan historis.')}</p>
            </div>

            <div className={styles.field}>
              <label htmlFor="agent-role">{t('superadmin.agents.edit.roleLabel')}</label>
              <select id="agent-role" value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={loading || saving || !canEditRole} className={styles.select}>
                {ROLES.map((option) => <option key={option} value={option}>{t(roleLabelKey(option))}</option>)}
              </select>
              <p className="mt-1 text-xs text-base-content/60">{canEditRole
                ? tx('Only National Superadmins can change access roles.', 'Hanya Superadmin Nasional yang dapat mengubah role akses.')
                : tx('Access role changes require a different National Superadmin.', 'Perubahan role membutuhkan Superadmin Nasional lain.')}</p>
            </div>
          </div>

          <label className={styles.statusRow}>
            <span>
              <strong>{t('superadmin.agents.edit.activeLabel')}</strong>
              <span>{t('superadmin.agents.edit.activeDesc')}</span>
            </span>
            <input type="checkbox" className={styles.toggle} checked={active} disabled={loading || saving} onChange={(e) => setActive(e.target.checked)} />
          </label>

          {error && <div className={styles.error} role="alert"><AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" /><span>{error}</span></div>}

          <div className={styles.actions}>
            <Link href="/superadmin/agents" className={styles.cancel}>{t('superadmin.agents.edit.cancel')}</Link>
            <button type="button" className={styles.save} onClick={saveAgent} disabled={saving || loading}>
              <Save aria-hidden="true" className="h-4 w-4" />
              {saving ? t('superadmin.agents.edit.saving') : t('superadmin.agents.edit.save')}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
