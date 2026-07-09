import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { FiArrowDownRight, FiArrowUpRight } from 'react-icons/fi'
import { GlassPanel } from './GlassPanel'
import { useCountUp } from '@/lib/useCountUp'
import { cn } from '@/lib/utils'

type Tone = 'cyan' | 'violet' | 'magenta' | 'emerald' | 'amber' | 'blue' | 'rose'

const TONE_TEXT: Record<Tone, string> = {
  cyan: 'text-titan-cyan',
  violet: 'text-titan-violet',
  magenta: 'text-titan-magenta',
  emerald: 'text-titan-emerald',
  amber: 'text-titan-amber',
  blue: 'text-titan-blue',
  rose: 'text-titan-rose'
}
const TONE_BG: Record<Tone, string> = {
  cyan: 'bg-titan-cyan/15',
  violet: 'bg-titan-violet/15',
  magenta: 'bg-titan-magenta/15',
  emerald: 'bg-titan-emerald/15',
  amber: 'bg-titan-amber/15',
  blue: 'bg-titan-blue/15',
  rose: 'bg-titan-rose/15'
}
const TONE_BAR: Record<Tone, string> = {
  cyan: 'bg-titan-cyan',
  violet: 'bg-titan-violet',
  magenta: 'bg-titan-magenta',
  emerald: 'bg-titan-emerald',
  amber: 'bg-titan-amber',
  blue: 'bg-titan-blue',
  rose: 'bg-titan-rose'
}

export function StatCard({
  label,
  value,
  icon,
  tone = 'cyan',
  index = 0,
  delta,
  format = (v) => Math.round(v).toLocaleString(),
  percent
}: {
  label: string
  value: number
  icon: ReactNode
  tone?: Tone
  index?: number
  delta?: number
  format?: (v: number) => string
  /** When set, renders a 0-100 progress bar (e.g. CPU/Memory). */
  percent?: number
}) {
  const animated = useCountUp(value)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.06, type: 'spring', stiffness: 260, damping: 24 }}
      whileHover={{ y: -4 }}
    >
      <GlassPanel className="group relative overflow-hidden p-5">
        <div
          className={cn(
            'pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-40 blur-2xl transition-opacity group-hover:opacity-70',
            TONE_BG[tone]
          )}
        />
        <div className="relative flex items-start justify-between">
          <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl text-xl', TONE_BG[tone], TONE_TEXT[tone])}>
            {icon}
          </div>
          {delta !== undefined && (
            <span
              className={cn(
                'flex items-center gap-0.5 text-xs font-semibold',
                delta >= 0 ? 'text-titan-emerald' : 'text-titan-rose'
              )}
            >
              {delta >= 0 ? <FiArrowUpRight /> : <FiArrowDownRight />}
              {Math.abs(delta).toFixed(1)}%
            </span>
          )}
        </div>

        <p className="relative mt-4 font-display text-2xl font-bold tracking-tight text-content-primary">
          {format(animated)}
        </p>
        <p className="relative mt-0.5 text-sm text-content-muted">{label}</p>

        {percent !== undefined && (
          <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-surface-overlay">
            <motion.div
              className={cn('h-full rounded-full', TONE_BAR[tone])}
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
              transition={{ delay: index * 0.06 + 0.2, duration: 0.6 }}
            />
          </div>
        )}
      </GlassPanel>
    </motion.div>
  )
}
