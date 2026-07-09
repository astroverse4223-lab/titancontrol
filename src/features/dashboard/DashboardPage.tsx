import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FiActivity,
  FiCheckSquare,
  FiCpu,
  FiDatabase,
  FiDollarSign,
  FiDownloadCloud,
  FiFileText,
  FiFolder,
  FiFolderPlus,
  FiHardDrive,
  FiMessageSquare,
  FiUserPlus,
  FiUsers
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatCard } from '@/components/ui/StatCard'
import { ChartCard } from '@/components/ui/ChartCard'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { Skeleton } from '@/components/ui/Loader'
import { LineChart, BarChart, PieChart } from '@/components/charts/Charts'
import { useSystemMetrics } from '@/lib/useSystemMetrics'
import { formatCompactCurrency, timeAgo } from '@/lib/format'
import { toast } from '@/stores/toast-store'
import type { ActivityLogDTO, DashboardCharts, DashboardStats } from '@shared/types/models'

export default function DashboardPage() {
  const navigate = useNavigate()
  const metrics = useSystemMetrics()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [charts, setCharts] = useState<DashboardCharts | null>(null)
  const [activity, setActivity] = useState<ActivityLogDTO[]>([])
  const [actionBusy, setActionBusy] = useState<string | null>(null)

  useEffect(() => {
    void window.titan.dashboard.stats().then(setStats)
    void window.titan.dashboard.charts().then(setCharts)
    void window.titan.dashboard.activity(12).then(setActivity)
  }, [])

  const cpu = metrics ? Math.round(metrics.cpu.load) : stats?.cpuUsage ?? 0
  const mem = metrics ? Math.round(metrics.memory.usedPercent) : stats?.memoryUsage ?? 0

  const runAction = async (action: 'backup' | 'export' | 'report', key: string) => {
    setActionBusy(key)
    try {
      const res = await window.titan.dashboard.runQuickAction(action)
      toast.success(res.message, res.path)
      void window.titan.dashboard.activity(12).then(setActivity)
    } catch (err) {
      toast.error('Action failed', err instanceof Error ? err.message : undefined)
    } finally {
      setActionBusy(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Mission Control"
        subtitle="Real-time overview of your entire operation"
        icon={<FiActivity />}
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate('/system')}>
            <FiCpu /> System monitor
          </Button>
        }
      />

      {/* Stat cards */}
      {!stats ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard index={0} label="Total Users" value={stats.totalUsers} icon={<FiUsers />} tone="cyan" />
          <StatCard index={1} label="Active Users" value={stats.activeUsers} icon={<FiUsers />} tone="emerald" />
          <StatCard
            index={2}
            label="Revenue"
            value={stats.revenue}
            icon={<FiDollarSign />}
            tone="violet"
            delta={stats.revenueChange}
            format={(v) => formatCompactCurrency(v)}
          />
          <StatCard index={3} label="Projects" value={stats.projects} icon={<FiFolder />} tone="amber" />
          <StatCard index={4} label="Tasks" value={stats.tasks} icon={<FiCheckSquare />} tone="blue" />
          <StatCard index={5} label="Messages" value={stats.messages} icon={<FiMessageSquare />} tone="magenta" />
          <StatCard index={6} label="CPU Usage" value={cpu} icon={<FiCpu />} tone="rose" percent={cpu} format={(v) => `${Math.round(v)}%`} />
          <StatCard index={7} label="Memory" value={mem} icon={<FiHardDrive />} tone="cyan" percent={mem} format={(v) => `${Math.round(v)}%`} />
        </div>
      )}

      {/* Charts */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="Revenue" subtitle="Monthly income, last 12 months" index={0} className="lg:col-span-2">
          {charts ? <LineChart data={charts.revenue} color="violet" area format={(v) => formatCompactCurrency(v)} /> : <ChartSkeleton />}
        </ChartCard>
        <ChartCard title="Task Distribution" subtitle="By status" index={1}>
          {charts ? <PieChart data={charts.taskDistribution} /> : <ChartSkeleton />}
        </ChartCard>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="User Growth" subtitle="Cumulative" index={0}>
          {charts ? <LineChart data={charts.userGrowth} color="cyan" /> : <ChartSkeleton />}
        </ChartCard>
        <ChartCard title="Performance" subtitle="Net profit / month" index={1}>
          {charts ? <LineChart data={charts.performance} color="emerald" area format={(v) => formatCompactCurrency(v)} /> : <ChartSkeleton />}
        </ChartCard>
        <ChartCard title="Activity" subtitle="Events, last 7 days" index={2}>
          {charts ? <BarChart data={charts.activity} color="amber" /> : <ChartSkeleton />}
        </ChartCard>
      </div>

      {/* Activity + quick actions */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2">
          <GlassPanel className="h-full p-5">
            <h3 className="mb-4 font-display text-base font-semibold text-content-primary">Activity Feed</h3>
            <div className="space-y-1">
              {activity.length === 0 && <p className="py-6 text-center text-sm text-content-muted">No recent activity.</p>}
              {activity.map((a, i) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.04 }}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-overlay/50"
                >
                  {a.user ? (
                    <Avatar name={a.user.name} color={a.user.avatarColor} size="sm" />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-overlay text-titan-cyan">
                      <FiActivity className="text-xs" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-content-primary">
                      <span className="font-medium">{a.user?.name ?? 'System'}</span>{' '}
                      <span className="text-content-muted">{a.action.replace(/\./g, ' ')}</span>
                    </p>
                    <p className="truncate text-xs text-content-muted">{a.entity}</p>
                  </div>
                  <span className="shrink-0 text-xs text-content-muted">{timeAgo(a.createdAt)}</span>
                </motion.div>
              ))}
            </div>
          </GlassPanel>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <GlassPanel className="h-full p-5">
            <h3 className="mb-4 font-display text-base font-semibold text-content-primary">Quick Actions</h3>
            <div className="space-y-2.5">
              <QuickAction icon={<FiUserPlus />} label="Add User" onClick={() => navigate('/users')} />
              <QuickAction icon={<FiFolderPlus />} label="Create Project" onClick={() => navigate('/projects')} />
              <QuickAction
                icon={<FiFileText />}
                label="Generate Report"
                loading={actionBusy === 'report'}
                onClick={() => runAction('report', 'report')}
              />
              <QuickAction
                icon={<FiDatabase />}
                label="Backup Database"
                loading={actionBusy === 'backup'}
                onClick={() => runAction('backup', 'backup')}
              />
              <QuickAction
                icon={<FiDownloadCloud />}
                label="Export Data"
                loading={actionBusy === 'export'}
                onClick={() => runAction('export', 'export')}
              />
            </div>
          </GlassPanel>
        </motion.div>
      </div>

      {metrics && (
        <p className="mt-5 text-center text-xs text-content-muted">
          {metrics.cpu.brand} · {metrics.os.distro} · {metrics.os.hostname}
        </p>
      )}
    </div>
  )
}

function QuickAction({
  icon,
  label,
  onClick,
  loading
}: {
  icon: React.ReactNode
  label: string
  onClick: () => void
  loading?: boolean
}) {
  return (
    <Button variant="secondary" loading={loading} onClick={onClick} className="w-full justify-start">
      <span className="text-titan-cyan">{icon}</span>
      {label}
    </Button>
  )
}

function ChartSkeleton() {
  return <Skeleton className="h-full w-full" />
}
