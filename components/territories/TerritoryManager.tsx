'use client'

import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, CheckCircle2, Loader2, MapPin, RefreshCw, Search, ShieldCheck, UserRound, X } from 'lucide-react'
import { createClient } from '@/lib/supabase-browser'
import styles from './TerritoryManager.module.css'

type Agent = {
  email: string
  agent_name: string
  region: string | null
  circle_id: string | null
  active?: boolean
}

type CoverageRow = {
  region: string | null
  phase: string | null
  territory_code: string
  cities: string[] | null
  site_count: number | string
  customer_count: number | string
  p1_count: number | string
  p2_count: number | string
  p3_count: number | string
  p4_count: number | string
  p5_count: number | string
  paid_count: number | string
  unpaid_count: number | string
  agent_email: string | null
}

const REGIONS = ['JABO 1', 'JABO 2', 'WJ', 'CJ', 'EJ', 'SS', 'NS'] as const
const PHASES = ['Phase 1', 'Phase 2', 'Phase 3'] as const

export default function TerritoryManager() {
  const supabase = createClient()
  const [agents, setAgents] = useState<Agent[]>([])
  const [regionCircles, setRegionCircles] = useState<Record<string, string>>({})
  const [coverage, setCoverage] = useState<CoverageRow[]>([])
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL')
  const [selectedPhase, setSelectedPhase] = useState<string>('ALL')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingCode, setSavingCode] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState<{ territoryCode: string; email: string; target: string; count: number; month: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function load() {
    setLoading(true)
    setError('')

    const [agentsResult, coverageResult, circlesResult] = await Promise.all([
      supabase
        .from('agents')
        .select('email,agent_name,region,circle_id')
        .eq('role', 'agent')
        .eq('active', true)
        .order('agent_name'),
      supabase.rpc('get_territory_coverage'),
      supabase.from('circle_regions').select('region_code,circle_id'),
    ])

    const firstError = agentsResult.error || coverageResult.error || circlesResult.error
    if (firstError) setError(firstError.message)

    setAgents((agentsResult.data || []) as Agent[])
    setRegionCircles(Object.fromEntries((circlesResult.data || []).map(row => [String(row.region_code).trim().toUpperCase(), String(row.circle_id)])))
    setCoverage((coverageResult.data || []) as CoverageRow[])
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    return coverage.filter((row) => {
      if (selectedRegion !== 'ALL' && row.region !== selectedRegion) return false
      if (selectedPhase !== 'ALL' && row.phase !== selectedPhase) return false
      if (!q) return true

      const assignedAgent = agents.find(
        (agent) => agent.email.toLowerCase() === row.agent_email?.toLowerCase()
      )

      return [
        row.territory_code,
        row.region || '',
        row.phase || '',
        ...(row.cities || []),
        assignedAgent?.agent_name || '',
        row.agent_email || '',
      ].some((value) => value.toLowerCase().includes(q))
    })
  }, [agents, coverage, search, selectedPhase, selectedRegion])

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, row) => {
        acc.sites += Number(row.site_count || 0)
        acc.customers += Number(row.customer_count || 0)
        if (row.agent_email) acc.assigned += 1
        return acc
      },
      { sites: 0, customers: 0, assigned: 0 }
    )
  }, [filtered])

  async function assignAgent(territoryCode: string, email: string) {
    if (savingCode || pending) return
    setSavingCode(territoryCode)
    setError('')
    try {
      const { data: impacted, error: previewError } = await supabase.rpc('preview_territory_agent_transfer', {
        p_territory_code: territoryCode,
        p_agent_email: email || null,
      })
      if (previewError) throw new Error(previewError.message || 'Territory assignment preview failed')
      setPending({
        territoryCode,
        email,
        target: agents.find((a) => a.email === email)?.agent_name || (email || 'Unassigned'),
        count: Number(impacted || 0),
        month: 'latest available case month',
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to preview territory assignment')
      setSavingCode(null)
    }
  }

  function cancelTransfer() {
    if (submitting) return
    setPending(null)
    setSavingCode(null)
  }

  async function confirmTransfer() {
    if (!pending || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const { error: rpcError } = await supabase.rpc('set_territory_agent_by_code', {
        p_territory_code: pending.territoryCode,
        p_agent_email: pending.email || null,
      })
      if (rpcError) throw new Error(rpcError.message || 'Territory transfer failed')
      setPending(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change territory assignment')
      setPending(null)
    } finally {
      setSubmitting(false)
      setSavingCode(null)
    }
  }

  useEffect(() => {
    if (!pending) return
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) cancelTransfer()
    }
    document.addEventListener('keydown', handleEscape)
    const priorOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = priorOverflow
    }
  }, [pending, submitting])

  if (loading) return <div className={styles.loading} />

  return (
    <div className={styles.manager}>
      {error && <div className={styles.alert}>{error}</div>}
      {pending && createPortal(
        <div className={styles.dialogOverlay} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) cancelTransfer() }}>
          <section className={styles.confirmDialog} role="dialog" aria-modal="true" aria-labelledby="territory-transfer-title" aria-describedby="territory-transfer-description">
            <div className={styles.dialogHeader}>
              <span className={styles.dialogIcon}><MapPin size={23} /></span>
              <button type="button" className={styles.dialogClose} onClick={cancelTransfer} disabled={submitting} aria-label="Close confirmation"><X size={19} /></button>
            </div>
            <span className={styles.dialogEyebrow}>TERRITORY ASSIGNMENT</span>
            <h2 id="territory-transfer-title" className={styles.dialogTitle}>Confirm agent transfer</h2>
            <p id="territory-transfer-description" className={styles.dialogSubtitle}>Review the assignment changes before updating this territory.</p>
            <div className={styles.transferRoute}>
              <div><span>Territory</span><strong>{pending.territoryCode}</strong></div>
              <ArrowRight size={19} aria-hidden="true" />
              <div><span>New agent</span><strong>{pending.target}</strong></div>
            </div>
            <div className={styles.transferImpact}>
              <span className={styles.impactNumber}>{pending.count.toLocaleString('en-US')}</span>
              <div><strong>Customer cases will be transferred</strong><span>Eligible, unvisited cases · {pending.month}</span></div>
            </div>
            <div className={styles.transferSafety}><ShieldCheck size={19} aria-hidden="true" /><span>Older case months and customers with recorded visits will <strong>keep their current assignments.</strong></span></div>
            <div className={styles.dialogActions}>
              <button type="button" className={styles.cancelButton} onClick={cancelTransfer} disabled={submitting}>Cancel</button>
              <button type="button" className={styles.confirmButton} onClick={() => void confirmTransfer()} disabled={submitting}>
                {submitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                {submitting ? 'Transferring…' : 'Confirm transfer'}
              </button>
            </div>
          </section>
        </div>, document.body
      )}

      <div className={styles.toolbar}>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-45"
            aria-hidden="true"
          />
          <input
            className={styles.search}
            style={{ paddingLeft: '2.35rem' }}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search territory, region, city, phase, or agent"
          />
        </div>

        <button type="button" className={styles.refreshButton} onClick={() => void load()}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      <div>
        <div className={styles.filterLabel}>Region</div>
        <div className={styles.regionTabs}>
          <button
            type="button"
            className={`${styles.regionButton} ${selectedRegion === 'ALL' ? styles.regionButtonActive : ''}`}
            onClick={() => setSelectedRegion('ALL')}
          >
            All
          </button>

          {REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              className={`${styles.regionButton} ${selectedRegion === region ? styles.regionButtonActive : ''}`}
              onClick={() => setSelectedRegion(region)}
            >
              {region}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className={styles.filterLabel}>Phase</div>
        <div className={styles.regionTabs}>
          <button
            type="button"
            className={`${styles.regionButton} ${selectedPhase === 'ALL' ? styles.regionButtonActive : ''}`}
            onClick={() => setSelectedPhase('ALL')}
          >
            All
          </button>

          {PHASES.map((phase) => (
            <button
              key={phase}
              type="button"
              className={`${styles.regionButton} ${selectedPhase === phase ? styles.regionButtonActive : ''}`}
              onClick={() => setSelectedPhase(phase)}
            >
              {phase}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.summaryLine}>
        <span><strong>{filtered.length.toLocaleString('id-ID')}</strong> territories</span>
        <span>·</span>
        <span><strong>{totals.sites.toLocaleString('id-ID')}</strong> active sites</span>
        <span>·</span>
        <span><strong>{totals.customers.toLocaleString('id-ID')}</strong> customers</span>
        <span>·</span>
        <span><strong>{totals.assigned.toLocaleString('id-ID')}</strong> assigned territories</span>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.empty}>No territories match the selected filters.</div>
      ) : (
        <div className={styles.territoryGrid}>
          {filtered.map((row) => {
            const assignedAgent = agents.find(
              (agent) => agent.email.toLowerCase() === row.agent_email?.toLowerCase()
            )
            // Agents from any region in the same Circle can own this territory.
            // Reject unknown or inconsistent Circle data instead of showing
            // options that Supabase would refuse to assign.
            const territoryCircleId = regionCircles[row.region?.trim().toUpperCase() || '']
            const eligibleAgents = agents.filter(agent => {
              const agentCircleId = regionCircles[agent.region?.trim().toUpperCase() || '']
              return Boolean(territoryCircleId && agentCircleId === territoryCircleId &&
                (!agent.circle_id || agent.circle_id === territoryCircleId))
            })

            const priorities = [
              ['P1', row.p1_count],
              ['P2', row.p2_count],
              ['P3', row.p3_count],
              ['P4', row.p4_count],
              ['P5', row.p5_count],
            ] as const

            return (
              <section key={row.territory_code} className={styles.territoryCard}>
                <div className={styles.cardTop}>
                  <div>
                    <span className={styles.codeBadge}>{row.territory_code}</span>
                    <h3 className={styles.territoryName}>{row.territory_code}</h3>

                    <div className={styles.badgeRow}>
                      <span className={styles.regionBadge}>{row.region || 'Unmapped region'}</span>
                      <span className={styles.phaseBadge}>{row.phase || 'No phase'}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.agentNote}>
                  <strong>City:</strong> {(row.cities || []).join(', ') || '—'}
                </div>

                <div className={styles.metrics}>
                  <div className={styles.metric}>
                    <strong>{Number(row.site_count || 0).toLocaleString('id-ID')}</strong>
                    <span>Active sites</span>
                  </div>
                  <div className={styles.metric}>
                    <strong>{Number(row.customer_count || 0).toLocaleString('id-ID')}</strong>
                    <span>Customers</span>
                  </div>
                </div>

                <div className={styles.priorityRow} aria-label="Customer priority distribution">
                  {priorities.map(([label, value]) => (
                    <div key={label} className={styles.priorityChip}>
                      <strong>{label}</strong>
                      <span>{Number(value || 0).toLocaleString('id-ID')}</span>
                    </div>
                  ))}
                </div>

                <div className={styles.paymentRow}>
                  <span className={styles.paymentChip}>Paid {Number(row.paid_count || 0).toLocaleString('id-ID')}</span>
                  <span className={styles.paymentChip}>Unpaid {Number(row.unpaid_count || 0).toLocaleString('id-ID')}</span>
                </div>

                <label className={styles.field}>
                  <span className={styles.label}><UserRound className="inline h-4 w-4" /> Assigned agent</span>
                  <select
                    className={styles.select}
                    disabled={savingCode !== null}
                    value={row.agent_email || ''}
                    onChange={(event) => void assignAgent(row.territory_code, event.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {row.agent_email && !eligibleAgents.some(agent => agent.email.toLowerCase() === row.agent_email?.toLowerCase()) && (
                      <option value={row.agent_email}>{assignedAgent?.agent_name || row.agent_email} · current owner</option>
                    )}
                    {eligibleAgents.map((agent) => (
                      <option key={agent.email} value={agent.email}>
                        {agent.agent_name} · {agent.email}
                      </option>
                    ))}
                  </select>
                </label>

                {assignedAgent && (
                  <p className={styles.agentNote}>
                    {assignedAgent.agent_name} is the territory owner. Changing this assignment transfers eligible unvisited cases from the latest available case month in this territory; earlier case months and visited cases are preserved.
                  </p>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
