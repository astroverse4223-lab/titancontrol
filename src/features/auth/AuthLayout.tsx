import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { FiActivity, FiCpu, FiShield, FiZap } from 'react-icons/fi'

const HIGHLIGHTS = [
  { icon: <FiActivity />, label: 'Live system telemetry' },
  { icon: <FiCpu />, label: 'Pluggable AI operations' },
  { icon: <FiShield />, label: 'Secure local-first data' },
  { icon: <FiZap />, label: 'Real-time everything' }
]

/** Two-pane auth scaffold: branded mission-control panel + form. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="titan-backdrop flex h-screen items-center justify-center overflow-hidden p-6">
      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border border-surface-border/60 shadow-panel md:grid-cols-2">
        {/* Brand panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-surface-raised/60 p-10 md:flex">
          <div className="pointer-events-none absolute inset-0 bg-grid-faint bg-grid opacity-20" />
          <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-titan-violet/30 blur-3xl" />
          <div className="pointer-events-none absolute -right-10 bottom-0 h-72 w-72 rounded-full bg-titan-cyan/20 blur-3xl" />

          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-titan-gradient text-xl font-bold text-white shadow-glow">
                T
              </div>
              <div>
                <p className="font-display text-lg font-bold text-content-primary">TITAN</p>
                <p className="text-[11px] uppercase tracking-[0.3em] text-content-muted">
                  Control Center
                </p>
              </div>
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-14 font-display text-4xl font-bold leading-tight"
            >
              Your entire operation,
              <br />
              <span className="text-gradient">one command center.</span>
            </motion.h1>
            <p className="mt-4 max-w-sm text-sm text-content-muted">
              Monitor, manage, and automate every part of your business from a single futuristic
              dashboard.
            </p>
          </div>

          <div className="relative space-y-3">
            {HIGHLIGHTS.map((h, i) => (
              <motion.div
                key={h.label}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.08 }}
                className="flex items-center gap-3 text-sm text-content-secondary"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-overlay text-titan-cyan">
                  {h.icon}
                </span>
                {h.label}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Form panel */}
        <div className="glass-strong flex flex-col justify-center p-8 sm:p-12">{children}</div>
      </div>
    </div>
  )
}
