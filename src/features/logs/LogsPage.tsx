import { useCallback, useEffect, useState } from 'react'
import { FiActivity, FiList, FiSearch, FiTrash2 } from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Loader'
import { useDebounced } from '@/lib/useDebounced'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { toast } from '@/stores/toast-store'
import type { ActivityLogDTO, LogLevel, SystemLogDTO } from '@shared/types/models'

type Tab = 'system' | 'activity'
type LevelFilter = LogLevel | 'ALL'

const LEVELS: LevelFilter[] = ['ALL', 'DEBUG', 'INFO', 'WARN', 'ERROR']
const LEVEL_TONE: Record<LogLevel, 'slate' | 'blue' | 'amber' | 'rose'> = {
  DEBUG: 'slate',
  INFO: 'blue',
  WARN: 'amber',
  ERROR: 'rose'
}

export default function LogsPage() {
  const [tab, setTab] = useState<Tab>('system')
  const [system, setSystem] = useState<SystemLogDTO[]>([])
  const [activity, setActivity] = useState<ActivityLogDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [level, setLevel] = useState<LevelFilter>('ALL')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounced(search, 300)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (tab === 'system') {
        setSystem(await window.titan.logs.system({ level, search: debouncedSearch || undefined, limit: 300 }))
      } else {
        setActivity(await window.titan.logs.activity(200))
      }
    } finally {
      setLoading(false)
    }
  }, [tab, level, debouncedSearch])

  useEffect(() => {
    void load()
  }, [load])

  const clearSystem = async () => {
    try {
      const { cleared } = await window.titan.logs.clear()
      toast.success(`Cleared ${cleared} system log(s)`)
      void load()
    } catch (err) {
      toast.error('Clear failed', err instanceof Error ? err.message : undefined)
    }
  }

  return (
    <div>
      <PageHeader
        title="Logs"
        subtitle="System, error, and activity logs"
        icon={<FiList />}
        actions={
          tab === 'system' ? (
            <Button variant="secondary" onClick={clearSystem}>
              <FiTrash2 /> Clear system logs
            </Button>
          ) : undefined
        }
      />

      <div className="mb-5 inline-flex rounded-xl border border-surface-border/60 bg-surface-base/40 p-1">
        {(['system', 'activity'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors',
              tab === t ? 'bg-titan-gradient text-white shadow-glow' : 'text-content-secondary hover:text-content-primary'
            )}
          >
            {t === 'system' ? <FiList /> : <FiActivity />} {t}
          </button>
        ))}
      </div>

      <GlassPanel className="overflow-hidden">
        {tab === 'system' && (
          <div className="flex flex-wrap items-center gap-3 border-b border-surface-border/50 p-4">
            <div className="relative min-w-[220px] flex-1">
              <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
              <Input placeholder="Search logs…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LEVELS.map((l) => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                    level === l ? 'border-titan-cyan/70 bg-titan-cyan/10 text-content-primary' : 'border-surface-border/60 text-content-secondary hover:text-content-primary'
                  )}
                >
                  {l === 'ALL' ? 'All' : l}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="max-h-[calc(100vh-22rem)] min-h-[320px] overflow-y-auto">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Spinner className="h-7 w-7" />
            </div>
          ) : tab === 'system' ? (
            system.length === 0 ? (
              <EmptyState icon={<FiList />} title="No system logs" message="System activity will be recorded here." />
            ) : (
              <div className="divide-y divide-surface-border/30 font-mono text-xs">
                {system.map((l) => (
                  <div key={l.id} className="flex items-start gap-3 px-5 py-2.5 hover:bg-surface-overlay/30">
                    <span className="w-36 shrink-0 text-content-muted">{formatDateTime(l.createdAt)}</span>
                    <Badge tone={LEVEL_TONE[l.level]} className="shrink-0">
                      {l.level}
                    </Badge>
                    <span className="w-24 shrink-0 truncate text-content-secondary">{l.source}</span>
                    <span className="flex-1 text-content-primary">{l.message}</span>
                  </div>
                ))}
              </div>
            )
          ) : activity.length === 0 ? (
            <EmptyState icon={<FiActivity />} title="No activity yet" message="User actions across the app will show up here." />
          ) : (
            <div className="divide-y divide-surface-border/30">
              {activity.map((a) => (
                <div key={a.id} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-overlay/30">
                  {a.user ? (
                    <Avatar name={a.user.name} color={a.user.avatarColor} size="sm" />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-overlay text-content-muted">
                      <FiActivity size={13} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-content-primary">
                      <span className="font-medium">{a.user?.name ?? 'System'}</span>{' '}
                      <span className="text-content-muted">{a.action.replace(/\./g, ' ')}</span>
                      {a.entity && <span className="text-content-secondary"> · {a.entity}</span>}
                    </p>
                    {a.detail && <p className="truncate text-xs text-content-muted">{a.detail}</p>}
                  </div>
                  <span className="shrink-0 text-xs text-content-muted">{formatDateTime(a.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </GlassPanel>
    </div>
  )
}
