import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  FiBriefcase,
  FiDollarSign,
  FiEdit2,
  FiPlus,
  FiSearch,
  FiTrash2,
  FiTrendingUp,
  FiUsers
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { DealStageBadge, LeadStatusBadge } from '@/components/ui/Badge'
import { StatCard } from '@/components/ui/StatCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Loader'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { LeadFormModal } from './LeadFormModal'
import { DealFormModal } from './DealFormModal'
import { formatCompactCurrency, formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import { toast } from '@/stores/toast-store'
import type { DealDTO, DealStage, LeadDTO } from '@shared/types/models'
import type { CrmStatsSummary } from '@shared/types/api'

type Tab = 'leads' | 'pipeline'

const STAGES: { stage: DealStage; label: string; accent: string }[] = [
  { stage: 'PROSPECT', label: 'Prospect', accent: 'bg-content-muted' },
  { stage: 'PROPOSAL', label: 'Proposal', accent: 'bg-titan-blue' },
  { stage: 'NEGOTIATION', label: 'Negotiation', accent: 'bg-titan-amber' },
  { stage: 'WON', label: 'Won', accent: 'bg-titan-emerald' },
  { stage: 'LOST', label: 'Lost', accent: 'bg-titan-rose' }
]

export default function CrmPage() {
  const location = useLocation()
  const [tab, setTab] = useState<Tab>(location.pathname.includes('pipeline') ? 'pipeline' : 'leads')

  const [leads, setLeads] = useState<LeadDTO[]>([])
  const [deals, setDeals] = useState<DealDTO[]>([])
  const [stats, setStats] = useState<CrmStatsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [leadForm, setLeadForm] = useState(false)
  const [editingLead, setEditingLead] = useState<LeadDTO | null>(null)
  const [deletingLead, setDeletingLead] = useState<LeadDTO | null>(null)

  const [dealForm, setDealForm] = useState(false)
  const [editingDeal, setEditingDeal] = useState<DealDTO | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<DealStage | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [l, d, s] = await Promise.all([
        window.titan.crm.listLeads(),
        window.titan.crm.listDeals(),
        window.titan.crm.stats()
      ])
      setLeads(l)
      setDeals(d)
      setStats(s)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filteredLeads = useMemo(() => {
    const s = search.trim().toLowerCase()
    if (!s) return leads
    return leads.filter(
      (l) => l.name.toLowerCase().includes(s) || l.company.toLowerCase().includes(s) || l.email.toLowerCase().includes(s)
    )
  }, [leads, search])

  const dealsByStage = useMemo(() => {
    const map: Record<DealStage, DealDTO[]> = {
      PROSPECT: [],
      PROPOSAL: [],
      NEGOTIATION: [],
      WON: [],
      LOST: []
    }
    for (const d of deals) map[d.stage].push(d)
    return map
  }, [deals])

  const confirmDeleteLead = async () => {
    if (!deletingLead) return
    try {
      await window.titan.crm.removeLead(deletingLead.id)
      toast.success('Lead deleted', deletingLead.name)
      void load()
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined)
    }
  }

  const onDropDeal = async (stage: DealStage) => {
    setDragOver(null)
    const id = dragId
    setDragId(null)
    if (!id) return
    const deal = deals.find((d) => d.id === id)
    if (!deal || deal.stage === stage) return
    setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, stage } : d)))
    try {
      await window.titan.crm.updateDeal({ id, stage })
      void load()
    } catch (err) {
      toast.error('Move failed', err instanceof Error ? err.message : undefined)
      void load()
    }
  }

  return (
    <div>
      <PageHeader
        title="CRM"
        subtitle="Leads, customers, deals, and pipeline"
        icon={<FiBriefcase />}
        actions={
          tab === 'leads' ? (
            <Button onClick={() => { setEditingLead(null); setLeadForm(true) }}>
              <FiPlus /> New lead
            </Button>
          ) : (
            <Button onClick={() => { setEditingDeal(null); setDealForm(true) }} disabled={leads.length === 0}>
              <FiPlus /> New deal
            </Button>
          )
        }
      />

      {stats && (
        <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total leads" value={stats.totalLeads} icon={<FiUsers />} tone="cyan" index={0} />
          <StatCard label="Customers" value={stats.byStatus.CUSTOMER} icon={<FiBriefcase />} tone="emerald" index={1} />
          <StatCard label="Pipeline value" value={stats.pipelineValue} icon={<FiTrendingUp />} tone="violet" index={2} format={formatCompactCurrency} />
          <StatCard label="Won value" value={stats.wonValue} icon={<FiDollarSign />} tone="amber" index={3} format={formatCompactCurrency} />
        </div>
      )}

      {/* Tabs */}
      <div className="mb-5 inline-flex rounded-xl border border-surface-border/60 bg-surface-base/40 p-1">
        {(['leads', 'pipeline'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors',
              tab === t ? 'bg-titan-gradient text-white shadow-glow' : 'text-content-secondary hover:text-content-primary'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : tab === 'leads' ? (
        <GlassPanel className="overflow-hidden">
          <div className="border-b border-surface-border/50 p-4">
            <div className="relative max-w-sm">
              <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
              <Input placeholder="Search leads…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
            </div>
          </div>

          {filteredLeads.length === 0 ? (
            <EmptyState icon={<FiUsers />} title="No leads" message="Add a lead to start building your pipeline." />
          ) : (
            <div>
              <div className="grid grid-cols-[1.6fr_1fr_1fr_0.8fr_0.6fr] gap-4 border-b border-surface-border/50 px-5 py-3 text-xs font-medium uppercase tracking-wide text-content-muted">
                <span>Lead</span>
                <span>Status</span>
                <span>Source</span>
                <span className="text-right">Value</span>
                <span className="text-right">Actions</span>
              </div>
              {filteredLeads.map((l) => (
                <div
                  key={l.id}
                  className="grid grid-cols-[1.6fr_1fr_1fr_0.8fr_0.6fr] items-center gap-4 border-b border-surface-border/30 px-5 py-3 transition-colors hover:bg-surface-overlay/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-content-primary">{l.name}</p>
                    <p className="truncate text-xs text-content-muted">{l.company || l.email || '—'}</p>
                  </div>
                  <div>
                    <LeadStatusBadge status={l.status} />
                  </div>
                  <div className="text-sm text-content-secondary">{l.source}</div>
                  <div className="text-right text-sm font-medium text-content-primary">{formatCompactCurrency(l.value)}</div>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => { setEditingLead(l); setLeadForm(true) }} aria-label="Edit">
                      <FiEdit2 />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeletingLead(l)} aria-label="Delete" className="hover:text-titan-rose">
                      <FiTrash2 />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassPanel>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.map((col) => {
            const stageDeals = dealsByStage[col.stage]
            const total = stageDeals.reduce((sum, d) => sum + d.amount, 0)
            return (
              <div
                key={col.stage}
                onDragOver={(e) => { e.preventDefault(); setDragOver(col.stage) }}
                onDragLeave={() => setDragOver((s) => (s === col.stage ? null : s))}
                onDrop={() => void onDropDeal(col.stage)}
                className={cn(
                  'flex w-[280px] shrink-0 flex-col rounded-2xl border p-3 transition-colors',
                  dragOver === col.stage ? 'border-titan-cyan/60 bg-titan-cyan/5' : 'border-surface-border/50 bg-surface-base/30'
                )}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2.5 w-2.5 rounded-full', col.accent)} />
                    <h3 className="text-sm font-semibold text-content-primary">{col.label}</h3>
                    <span className="rounded-full bg-surface-overlay px-2 py-0.5 text-xs text-content-muted">{stageDeals.length}</span>
                  </div>
                  <span className="text-xs font-medium text-content-secondary">{formatCompactCurrency(total)}</span>
                </div>

                <div className="flex min-h-[120px] flex-col gap-2.5">
                  <AnimatePresence mode="popLayout">
                    {stageDeals.map((d) => (
                      <motion.div
                        key={d.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        draggable
                        onDragStart={() => setDragId(d.id)}
                        onDragEnd={() => setDragId(null)}
                        onClick={() => { setEditingDeal(d); setDealForm(true) }}
                        className={cn(
                          'cursor-grab rounded-xl border border-surface-border/60 bg-surface-raised/70 p-3.5 shadow-sm transition-shadow hover:shadow-panel active:cursor-grabbing',
                          dragId === d.id && 'opacity-50'
                        )}
                      >
                        <p className="text-sm font-medium text-content-primary">{d.title}</p>
                        {d.leadName && <p className="mt-0.5 text-xs text-content-muted">{d.leadName}</p>}
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-sm font-semibold text-titan-emerald">{formatCurrency(d.amount)}</span>
                          <DealStageBadge stage={d.stage} />
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {stageDeals.length === 0 && (
                    <div className="rounded-xl border border-dashed border-surface-border/50 py-6 text-center text-xs text-content-muted">
                      Drop deals here
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <LeadFormModal open={leadForm} onClose={() => setLeadForm(false)} editing={editingLead} onSaved={load} />
      <DealFormModal open={dealForm} onClose={() => setDealForm(false)} editing={editingDeal} leads={leads} onSaved={load} />
      <ConfirmDialog
        open={!!deletingLead}
        onClose={() => setDeletingLead(null)}
        onConfirm={confirmDeleteLead}
        title="Delete lead"
        message={`Delete ${deletingLead?.name} and all associated deals? This cannot be undone.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}
