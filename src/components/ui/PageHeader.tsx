import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

export function PageHeader({
  title,
  subtitle,
  icon,
  actions
}: {
  title: string
  subtitle?: string
  icon?: ReactNode
  actions?: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3.5">
        {icon && (
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-titan-gradient text-xl text-white shadow-glow">
            {icon}
          </div>
        )}
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-content-primary">
            {title}
          </h1>
          {subtitle && <p className="text-sm text-content-muted">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2.5">{actions}</div>}
    </motion.div>
  )
}
