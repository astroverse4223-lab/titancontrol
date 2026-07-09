import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { GlassPanel } from './GlassPanel'

export function ChartCard({
  title,
  subtitle,
  children,
  action,
  height = 280,
  index = 0,
  className
}: {
  title: string
  subtitle?: string
  children: ReactNode
  action?: ReactNode
  height?: number
  index?: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.08 }}
      className={className}
    >
      <GlassPanel className="flex h-full flex-col p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-content-primary">{title}</h3>
            {subtitle && <p className="text-xs text-content-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
        <div className="relative flex-1" style={{ minHeight: height }}>
          {children}
        </div>
      </GlassPanel>
    </motion.div>
  )
}
