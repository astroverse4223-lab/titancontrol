import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  FiCheckCircle,
  FiDollarSign,
  FiEdit2,
  FiFolder,
  FiPlus,
  FiSearch,
  FiTrash2,
  FiTrendingUp
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { PriorityBadge, ProjectStatusBadge } from '@/components/ui/Badge'
import { StatCard } from '@/components/ui/StatCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Loader'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ProjectFormModal } from './ProjectFormModal'
import { useDebounced } from '@/lib/useDebounced'
import { formatCompactCurrency, formatDate } from '@/lib/format'
import { toast } from '@/stores/toast-store'
import type { Priority, ProjectDTO, ProjectStatus } from '@shared/types/models'
import type { ProjectStatsSummary } from '@shared/types/api'

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectDTO[]>([])
  const [stats, setStats] = useState<ProjectStatsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounced(search, 300)
  const [status, setStatus] = useState<ProjectStatus | 'ALL'>('ALL')
  const [priority, setPriority] = useState<Priority | 'ALL'>('ALL')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectDTO | null>(null)
  const [deleting, setDeleting] = useState<ProjectDTO | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, s] = await Promise.all([
        window.titan.projects.list({ search: debouncedSearch || undefined, status, priority }),
        window.titan.projects.stats()
      ])
      setProjects(list)
      setStats(s)
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, status, priority])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (p: ProjectDTO) => {
    setEditing(p)
    setFormOpen(true)
  }
  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await window.titan.projects.remove(deleting.id)
      toast.success('Project deleted', deleting.name)
      void load()
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined)
    }
  }

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Plan, track, and deliver across teams"
        icon={<FiFolder />}
        actions={
          <Button onClick={openCreate}>
            <FiPlus /> New project
          </Button>
        }
      />

      {stats && (
        <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total projects" value={stats.total} icon={<FiFolder />} tone="cyan" index={0} />
          <StatCard label="Completed" value={stats.byStatus.COMPLETED} icon={<FiCheckCircle />} tone="emerald" index={1} />
          <StatCard label="Avg. progress" value={stats.avgProgress} icon={<FiTrendingUp />} tone="violet" index={2} percent={stats.avgProgress} format={(v) => `${Math.round(v)}%`} />
          <StatCard label="Total budget" value={stats.totalBudget} icon={<FiDollarSign />} tone="amber" index={3} format={formatCompactCurrency} />
        </div>
      )}

      <GlassPanel className="mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
          <Input
            placeholder="Search projects…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus | 'ALL')} className="w-44">
          <option value="ALL">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="REVIEW">Review</option>
          <option value="COMPLETED">Completed</option>
        </Select>
        <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority | 'ALL')} className="w-40">
          <option value="ALL">All priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </Select>
      </GlassPanel>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : projects.length === 0 ? (
        <GlassPanel>
          <EmptyState
            icon={<FiFolder />}
            title="No projects yet"
            message="Create your first project to start tracking work."
            action={
              <Button variant="secondary" onClick={openCreate}>
                <FiPlus /> New project
              </Button>
            }
          />
        </GlassPanel>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {projects.map((p, i) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ delay: Math.min(i * 0.04, 0.3) }}
              >
                <GlassPanel className="group relative flex h-full flex-col overflow-hidden p-5">
                  <span className="absolute left-0 top-0 h-1 w-full" style={{ background: p.color }} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg text-white"
                        style={{ background: `linear-gradient(135deg, ${p.color}, ${p.color}99)` }}
                      >
                        <FiFolder />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-semibold text-content-primary">{p.name}</h3>
                        {p.owner && <p className="truncate text-xs text-content-muted">{p.owner.name}</p>}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(p)} aria-label="Edit">
                        <FiEdit2 />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleting(p)}
                        aria-label="Delete"
                        className="hover:text-titan-rose"
                      >
                        <FiTrash2 />
                      </Button>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-content-muted">
                    {p.description || 'No description.'}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <ProjectStatusBadge status={p.status} />
                    <PriorityBadge priority={p.priority} />
                  </div>

                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-xs text-content-muted">
                      <span>Progress</span>
                      <span className="font-medium text-content-secondary">{p.progress}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-overlay">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: p.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${p.progress}%` }}
                        transition={{ duration: 0.6 }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-surface-border/40 pt-3 text-xs text-content-muted">
                    <span className="flex items-center gap-1.5">
                      <FiDollarSign /> {formatCompactCurrency(p.budget)}
                    </span>
                    <span>{p.deadline ? `Due ${formatDate(p.deadline)}` : 'No deadline'}</span>
                  </div>
                </GlassPanel>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <ProjectFormModal open={formOpen} onClose={() => setFormOpen(false)} editing={editing} onSaved={load} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete project"
        message={`Permanently delete ${deleting?.name}? Its tasks will be unassigned. This cannot be undone.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}
