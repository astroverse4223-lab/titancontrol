import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

export function EmptyState({
  icon,
  title,
  message,
  action
}: {
  icon: ReactNode
  title: string
  message?: string
  action?: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-overlay/70 text-3xl text-content-muted">
        {icon}
      </div>
      <h3 className="font-display text-lg font-semibold text-content-primary">{title}</h3>
      {message && <p className="max-w-sm text-sm text-content-muted">{message}</p>}
      {action && <div className="mt-2">{action}</div>}
    </motion.div>
  )
}
