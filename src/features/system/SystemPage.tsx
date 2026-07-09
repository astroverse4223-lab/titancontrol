import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { FiActivity, FiCpu, FiHardDrive, FiWifi, FiClock, FiServer } from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { ChartCard } from '@/components/ui/ChartCard'
import { LineChart } from '@/components/charts/Charts'
import { useSystemMetrics } from '@/lib/useSystemMetrics'
import { formatBitrate, formatBytes, formatPercent, formatUptime } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ProcessInfo, SeriesPoint } from '@shared/types/models'

const HISTORY = 40

export default function SystemPage() {
  const metrics = useSystemMetrics()
  const [cpuHistory, setCpuHistory] = useState<SeriesPoint[]>([])
  const [memHistory, setMemHistory] = useState<SeriesPoint[]>([])
  const [processes, setProcesses] = useState<ProcessInfo[]>([])
  const tick = useRef(0)

  useEffect(() => {
    if (!metrics) return
    tick.current += 1
    const label = String(tick.current)
    setCpuHistory((h) => [...h, { label, value: Math.round(metrics.cpu.load) }].slice(-HISTORY))
    setMemHistory((h) => [...h, { label, value: Math.round(metrics.memory.usedPercent) }].slice(-HISTORY))
  }, [metrics])

  useEffect(() => {
    let active = true
    const load = () => window.titan.system.processes().then((p) => active && setProcesses(p)).catch(() => {})
    load()
    const id = setInterval(load, 2000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [])

  return (
    <div>
      <PageHeader
        title="System Monitor"
        subtitle="Live telemetry from this machine, refreshed every second"
        icon={<FiActivity />}
        actions={
          metrics && (
            <span className="flex items-center gap-2 rounded-lg border border-titan-emerald/30 bg-titan-emerald/10 px-3 py-1.5 text-xs font-medium text-titan-emerald">
              <span className="h-2 w-2 animate-pulse-glow rounded-full bg-titan-emerald" /> Live
            </span>
          )
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Gauge
          icon={<FiCpu />}
          label="CPU Load"
          value={metrics ? metrics.cpu.load : 0}
          display={metrics ? formatPercent(metrics.cpu.load) : '—'}
          tone="rose"
          index={0}
        />
        <Gauge
          icon={<FiServer />}
          label="Memory"
          value={metrics ? metrics.memory.usedPercent : 0}
          display={metrics ? formatPercent(metrics.memory.usedPercent) : '—'}
          sub={metrics ? `${formatBytes(metrics.memory.used)} / ${formatBytes(metrics.memory.total)}` : ''}
          tone="violet"
          index={1}
        />
        <Gauge
          icon={<FiHardDrive />}
          label="Disk"
          value={metrics ? metrics.disk.usedPercent : 0}
          display={metrics ? formatPercent(metrics.disk.usedPercent) : '—'}
          sub={metrics ? `${formatBytes(metrics.disk.used)} / ${formatBytes(metrics.disk.total)}` : ''}
          tone="cyan"
          index={2}
        />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
        >
          <GlassPanel className="h-full p-5">
            <div className="flex items-center gap-2 text-titan-emerald">
              <FiWifi /> <span className="text-sm text-content-muted">Network</span>
            </div>
            <div className="mt-3 space-y-1.5 text-sm">
              <Row label="Down" value={metrics ? formatBitrate(metrics.network.rxSec) : '—'} />
              <Row label="Up" value={metrics ? formatBitrate(metrics.network.txSec) : '—'} />
              <Row label="Uptime" value={metrics ? formatUptime(metrics.uptimeSec) : '—'} icon={<FiClock />} />
            </div>
          </GlassPanel>
        </motion.div>
      </div>

      {/* History charts */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="CPU Load History" subtitle="Last 40 samples" index={0} height={220}>
          <LineChart data={cpuHistory} color="rose" area format={(v) => `${Math.round(v)}%`} />
        </ChartCard>
        <ChartCard title="Memory History" subtitle="Last 40 samples" index={1} height={220}>
          <LineChart data={memHistory} color="violet" area format={(v) => `${Math.round(v)}%`} />
        </ChartCard>
      </div>

      {/* Per-core + processes */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <GlassPanel className="h-full p-5">
            <h3 className="mb-4 font-display text-base font-semibold text-content-primary">Per-Core Load</h3>
            <div className="space-y-2.5">
              {metrics?.cpu.perCore.map((load, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-12 shrink-0 text-xs text-content-muted">Core {i}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-overlay">
                    <motion.div
                      className="h-full rounded-full bg-titan-gradient"
                      animate={{ width: `${Math.min(100, load)}%` }}
                      transition={{ duration: 0.4 }}
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right text-xs font-medium text-content-secondary">
                    {Math.round(load)}%
                  </span>
                </div>
              )) ?? <p className="text-sm text-content-muted">Awaiting samples…</p>}
            </div>
            {metrics && (
              <p className="mt-4 border-t border-surface-border/50 pt-3 text-xs text-content-muted">
                {metrics.cpu.brand} · {metrics.cpu.cores} cores · {metrics.cpu.speedGHz} GHz
              </p>
            )}
          </GlassPanel>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24 }}
          className="lg:col-span-2"
        >
          <GlassPanel className="h-full overflow-hidden p-0">
            <h3 className="border-b border-surface-border/50 px-5 py-4 font-display text-base font-semibold text-content-primary">
              Top Processes
            </h3>
            <div className="grid grid-cols-[3rem_1fr_5rem_5rem] gap-3 border-b border-surface-border/40 px-5 py-2.5 text-xs font-medium uppercase tracking-wide text-content-muted">
              <span>PID</span>
              <span>Name</span>
              <span className="text-right">CPU</span>
              <span className="text-right">Mem</span>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {processes.slice(0, 20).map((p) => (
                <div
                  key={p.pid}
                  className="grid grid-cols-[3rem_1fr_5rem_5rem] gap-3 border-b border-surface-border/20 px-5 py-2 text-sm transition-colors hover:bg-surface-overlay/40"
                >
                  <span className="text-content-muted">{p.pid}</span>
                  <span className="truncate text-content-primary">{p.name}</span>
                  <span className={cn('text-right font-medium', p.cpu > 25 ? 'text-titan-rose' : 'text-content-secondary')}>
                    {p.cpu.toFixed(1)}%
                  </span>
                  <span className="text-right text-content-secondary">{p.memPercent.toFixed(1)}%</span>
                </div>
              ))}
              {processes.length === 0 && (
                <p className="px-5 py-8 text-center text-sm text-content-muted">Loading processes…</p>
              )}
            </div>
          </GlassPanel>
        </motion.div>
      </div>
    </div>
  )
}

function Gauge({
  icon,
  label,
  value,
  display,
  sub,
  tone,
  index
}: {
  icon: React.ReactNode
  label: string
  value: number
  display: string
  sub?: string
  tone: 'rose' | 'violet' | 'cyan'
  index: number
}) {
  const toneText = { rose: 'text-titan-rose', violet: 'text-titan-violet', cyan: 'text-titan-cyan' }[tone]
  const toneBar = { rose: 'bg-titan-rose', violet: 'bg-titan-violet', cyan: 'bg-titan-cyan' }[tone]
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
      <GlassPanel className="h-full p-5">
        <div className={cn('flex items-center gap-2', toneText)}>
          {icon} <span className="text-sm text-content-muted">{label}</span>
        </div>
        <p className="mt-3 font-display text-3xl font-bold text-content-primary">{display}</p>
        {sub && <p className="mt-0.5 text-xs text-content-muted">{sub}</p>}
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-overlay">
          <motion.div
            className={cn('h-full rounded-full', toneBar)}
            animate={{ width: `${Math.min(100, value)}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </GlassPanel>
    </motion.div>
  )
}

function Row({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-1.5 text-content-muted">
        {icon} {label}
      </span>
      <span className="font-medium text-content-primary">{value}</span>
    </div>
  )
}
