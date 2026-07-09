import { app, shell } from 'electron'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { prisma } from './db'
import { logActivity, writeSystemLog } from './activity-service'
import type { ReportKind, ReportResult } from '@shared/types/api'

function outputDir(sub: string): string {
  const dir = join(app.getPath('documents'), 'Titan Control Center', sub)
  mkdirSync(dir, { recursive: true })
  return dir
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-')
}

function csvEscape(value: unknown): string {
  const s = String(value ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers.join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n')
}

/** Copies the live SQLite database into a timestamped backup file. */
export async function backupDatabase(): Promise<{ message: string; path: string }> {
  const url = process.env.DATABASE_URL ?? ''
  const dbPath = url.replace(/^file:/, '')
  const dir = outputDir('backups')
  const dest = join(dir, `titan-backup-${stamp()}.db`)
  copyFileSync(dbPath, dest)
  await logActivity({ action: 'database.backup', entity: 'Database', detail: dest })
  await writeSystemLog({ source: 'db', message: `Database backed up to ${dest}` })
  return { message: 'Database backup created.', path: dest }
}

/** Exports all users to a CSV file. */
export async function exportData(): Promise<{ message: string; path: string }> {
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' } })
  const csv = toCsv(
    ['Name', 'Email', 'Role', 'Status', 'Department', 'Created'],
    users.map((u) => [u.name, u.email, u.role, u.status, u.department ?? '', u.createdAt.toISOString()])
  )
  const dir = outputDir('exports')
  const dest = join(dir, `users-export-${stamp()}.csv`)
  writeFileSync(dest, csv, 'utf8')
  await logActivity({ action: 'data.export', entity: 'User', detail: dest })
  return { message: `Exported ${users.length} users to CSV.`, path: dest }
}

/** Generates a plaintext summary report of the platform's current state. */
export async function generateReport(): Promise<{ message: string; path: string }> {
  const [users, projects, tasks, income, expense] = await Promise.all([
    prisma.user.count(),
    prisma.project.count(),
    prisma.task.count(),
    prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'INCOME' } }),
    prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'EXPENSE' } })
  ])
  const totalIncome = income._sum.amount ?? 0
  const totalExpense = expense._sum.amount ?? 0
  const report = [
    'TITAN CONTROL CENTER — SUMMARY REPORT',
    `Generated: ${new Date().toLocaleString()}`,
    '======================================',
    '',
    `Total users:        ${users}`,
    `Total projects:     ${projects}`,
    `Total tasks:        ${tasks}`,
    `Total income:       $${totalIncome.toLocaleString()}`,
    `Total expense:      $${totalExpense.toLocaleString()}`,
    `Net profit:         $${(totalIncome - totalExpense).toLocaleString()}`,
    ''
  ].join('\n')
  const dir = outputDir('reports')
  const dest = join(dir, `summary-${stamp()}.txt`)
  writeFileSync(dest, report, 'utf8')
  await logActivity({ action: 'report.generated', entity: 'Report', detail: dest })
  return { message: 'Summary report generated.', path: dest }
}

/** Exports all transactions to CSV. */
export async function exportTransactions(): Promise<ReportResult> {
  const rows = await prisma.transaction.findMany({ orderBy: { date: 'desc' } })
  const csv = toCsv(
    ['Label', 'Type', 'Category', 'Amount', 'Date', 'Notes'],
    rows.map((t) => [t.label, t.type, t.category, t.amount, t.date.toISOString(), t.notes])
  )
  const dest = join(outputDir('exports'), `transactions-export-${stamp()}.csv`)
  writeFileSync(dest, csv, 'utf8')
  await logActivity({ action: 'data.export', entity: 'Transaction', detail: dest })
  return { message: `Exported ${rows.length} transactions to CSV.`, path: dest }
}

/** Exports all projects to CSV. */
export async function exportProjects(): Promise<ReportResult> {
  const rows = await prisma.project.findMany({ orderBy: { createdAt: 'desc' } })
  const csv = toCsv(
    ['Name', 'Status', 'Priority', 'Progress', 'Budget', 'Deadline', 'Created'],
    rows.map((p) => [
      p.name,
      p.status,
      p.priority,
      `${p.progress}%`,
      p.budget,
      p.deadline?.toISOString() ?? '',
      p.createdAt.toISOString()
    ])
  )
  const dest = join(outputDir('exports'), `projects-export-${stamp()}.csv`)
  writeFileSync(dest, csv, 'utf8')
  await logActivity({ action: 'data.export', entity: 'Project', detail: dest })
  return { message: `Exported ${rows.length} projects to CSV.`, path: dest }
}

/** Dispatches a report request by kind (used by the Reports page). */
export async function runReport(kind: ReportKind): Promise<ReportResult> {
  switch (kind) {
    case 'summary':
      return generateReport()
    case 'users':
      return exportData()
    case 'transactions':
      return exportTransactions()
    case 'projects':
      return exportProjects()
    case 'backup':
      return backupDatabase()
  }
}

/** Opens the Titan Control Center documents folder in the OS file manager. */
export async function openReportsFolder(): Promise<void> {
  const dir = join(app.getPath('documents'), 'Titan Control Center')
  mkdirSync(dir, { recursive: true })
  await shell.openPath(dir)
}
