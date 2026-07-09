import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  FiDatabase,
  FiDollarSign,
  FiExternalLink,
  FiFileText,
  FiFolder,
  FiUsers
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { toast } from '@/stores/toast-store'
import { cn } from '@/lib/utils'
import type { ReportKind } from '@shared/types/api'

interface ReportDef {
  kind: ReportKind
  title: string
  description: string
  icon: JSX.Element
  format: string
  iconClass: string
}

const REPORTS: ReportDef[] = [
  {
    kind: 'summary',
    title: 'Platform Summary',
    description: 'A snapshot of users, projects, tasks, income, expense, and net profit.',
    icon: <FiFileText />,
    format: 'TXT',
    iconClass: 'bg-titan-cyan/15 text-titan-cyan'
  },
  {
    kind: 'users',
    title: 'Users Export',
    description: 'Every platform member with role, status, department, and join date.',
    icon: <FiUsers />,
    format: 'CSV',
    iconClass: 'bg-titan-violet/15 text-titan-violet'
  },
  {
    kind: 'transactions',
    title: 'Transactions Export',
    description: 'All income and expense records with categories and dates.',
    icon: <FiDollarSign />,
    format: 'CSV',
    iconClass: 'bg-titan-emerald/15 text-titan-emerald'
  },
  {
    kind: 'projects',
    title: 'Projects Export',
    description: 'Project portfolio with status, priority, progress, and budget.',
    icon: <FiFolder />,
    format: 'CSV',
    iconClass: 'bg-titan-amber/15 text-titan-amber'
  },
  {
    kind: 'backup',
    title: 'Database Backup',
    description: 'A timestamped copy of the entire SQLite database for safekeeping.',
    icon: <FiDatabase />,
    format: 'DB',
    iconClass: 'bg-titan-blue/15 text-titan-blue'
  }
]

export default function ReportsPage() {
  const [busy, setBusy] = useState<ReportKind | null>(null)

  const generate = async (kind: ReportKind) => {
    setBusy(kind)
    try {
      const res = await window.titan.reports.generate(kind)
      toast.success(res.message, res.path)
    } catch (err) {
      toast.error('Report failed', err instanceof Error ? err.message : undefined)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Generate and export reports to your Documents folder"
        icon={<FiFileText />}
        actions={
          <Button variant="secondary" onClick={() => void window.titan.reports.openFolder()}>
            <FiExternalLink /> Open folder
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((r, i) => (
          <motion.div
            key={r.kind}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <GlassPanel className="flex h-full flex-col p-5">
              <div className="flex items-start justify-between">
                <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl text-xl', r.iconClass)}>
                  {r.icon}
                </span>
                <span className="rounded-md border border-surface-border/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-content-muted">
                  {r.format}
                </span>
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-content-primary">{r.title}</h3>
              <p className="mt-1 flex-1 text-sm text-content-muted">{r.description}</p>
              <Button
                className="mt-4 w-full"
                variant="secondary"
                loading={busy === r.kind}
                onClick={() => generate(r.kind)}
              >
                Generate
              </Button>
            </GlassPanel>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
