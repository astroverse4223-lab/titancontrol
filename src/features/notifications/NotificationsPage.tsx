import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  FiAlertTriangle,
  FiBell,
  FiCheckCircle,
  FiCheckSquare,
  FiInfo,
  FiXCircle
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Loader'
import { timeAgo } from '@/lib/format'
import { cn } from '@/lib/utils'
import { toast } from '@/stores/toast-store'
import type { NotificationDTO, NotificationLevel } from '@shared/types/models'

type LevelFilter = NotificationLevel | 'ALL'
type ReadFilter = 'ALL' | 'UNREAD' | 'READ'

// Static class strings per level — Tailwind's JIT cannot see dynamically
// constructed class names, so every class must appear in full.
const LEVEL_META: Record<
  NotificationLevel,
  { icon: JSX.Element; tone: 'cyan' | 'emerald' | 'amber' | 'rose'; label: string; iconClass: string }
> = {
  INFO: { icon: <FiInfo />, tone: 'cyan', label: 'Info', iconClass: 'bg-titan-cyan/15 text-titan-cyan' },
  SUCCESS: { icon: <FiCheckCircle />, tone: 'emerald', label: 'Success', iconClass: 'bg-titan-emerald/15 text-titan-emerald' },
  WARNING: { icon: <FiAlertTriangle />, tone: 'amber', label: 'Warning', iconClass: 'bg-titan-amber/15 text-titan-amber' },
  ERROR: { icon: <FiXCircle />, tone: 'rose', label: 'Error', iconClass: 'bg-titan-rose/15 text-titan-rose' }
}

const LEVEL_FILTERS: LevelFilter[] = ['ALL', 'INFO', 'SUCCESS', 'WARNING', 'ERROR']
const READ_FILTERS: ReadFilter[] = ['ALL', 'UNREAD', 'READ']

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [level, setLevel] = useState<LevelFilter>('ALL')
  const [read, setRead] = useState<ReadFilter>('ALL')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await window.titan.notifications.list(100))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const unread = useMemo(() => items.filter((n) => !n.read).length, [items])

  const filtered = useMemo(
    () =>
      items.filter((n) => {
        if (level !== 'ALL' && n.level !== level) return false
        if (read === 'UNREAD' && n.read) return false
        if (read === 'READ' && !n.read) return false
        return true
      }),
    [items, level, read]
  )

  const markRead = async (n: NotificationDTO) => {
    if (n.read) return
    // Optimistic update.
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
    try {
      await window.titan.notifications.markRead(n.id)
    } catch (err) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: false } : x)))
      toast.error('Could not mark as read', err instanceof Error ? err.message : undefined)
    }
  }

  const markAllRead = async () => {
    if (unread === 0) return
    setBusy(true)
    try {
      await window.titan.notifications.markAllRead()
      setItems((prev) => prev.map((x) => ({ ...x, read: true })))
      toast.success('All notifications marked as read')
    } catch (err) {
      toast.error('Action failed', err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread notification${unread === 1 ? '' : 's'}` : 'You are all caught up'}
        icon={<FiBell />}
        actions={
          <Button variant="secondary" onClick={markAllRead} loading={busy} disabled={unread === 0}>
            <FiCheckSquare /> Mark all read
          </Button>
        }
      />

      <GlassPanel className="overflow-hidden">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 border-b border-surface-border/50 p-4">
          <FilterGroup>
            {LEVEL_FILTERS.map((f) => (
              <FilterChip key={f} active={level === f} onClick={() => setLevel(f)}>
                {f === 'ALL' ? 'All types' : LEVEL_META[f].label}
              </FilterChip>
            ))}
          </FilterGroup>
          <span className="hidden h-5 w-px bg-surface-border/60 sm:block" />
          <FilterGroup>
            {READ_FILTERS.map((f) => (
              <FilterChip key={f} active={read === f} onClick={() => setRead(f)}>
                {f === 'ALL' ? 'All' : f === 'UNREAD' ? 'Unread' : 'Read'}
              </FilterChip>
            ))}
          </FilterGroup>
        </div>

        <div className="relative min-h-[320px]">
          {loading ? (
            <div className="flex h-[320px] items-center justify-center">
              <Spinner className="h-7 w-7" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<FiBell />}
              title="No notifications"
              message={
                items.length === 0
                  ? 'System and activity notifications will appear here.'
                  : 'Nothing matches the current filters.'
              }
            />
          ) : (
            <div className="divide-y divide-surface-border/30">
              <AnimatePresence initial={false}>
                {filtered.map((n, i) => {
                  const meta = LEVEL_META[n.level]
                  return (
                    <motion.button
                      key={n.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: Math.min(i * 0.02, 0.2) }}
                      onClick={() => markRead(n)}
                      className={cn(
                        'flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-overlay/40',
                        !n.read && 'bg-surface-overlay/20'
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg',
                          meta.iconClass
                        )}
                      >
                        {meta.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-content-primary">{n.title}</p>
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </div>
                        {n.body && <p className="mt-0.5 text-sm text-content-muted">{n.body}</p>}
                        <p className="mt-1 text-xs text-content-muted">{timeAgo(n.createdAt)}</p>
                      </div>
                      {!n.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-titan-cyan shadow-glow" />}
                    </motion.button>
                  )
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </GlassPanel>
    </div>
  )
}

function FilterGroup({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-1.5">{children}</div>
}

function FilterChip({
  active,
  onClick,
  children
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
        active
          ? 'border-titan-cyan/70 bg-titan-cyan/10 text-content-primary'
          : 'border-surface-border/60 text-content-secondary hover:border-surface-border hover:text-content-primary'
      )}
    >
      {children}
    </button>
  )
}
