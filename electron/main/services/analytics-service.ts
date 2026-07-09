import { prisma } from './db'
import type { SeriesPoint } from '@shared/types/models'
import type { AnalyticsData } from '@shared/types/api'

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const humanize = (v: string) =>
  v.toLowerCase().split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

function recentMonths(count: number): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = []
  const now = new Date()
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: MONTH_LABELS[d.getMonth()] })
  }
  return out
}

export async function getAnalytics(): Promise<AnalyticsData> {
  const [
    totalUsers,
    activeProjects,
    completedTasks,
    pipelineAgg,
    incomeAgg,
    expenseAgg,
    totalFiles,
    projectsByStatus,
    tasksByStatus,
    tasksByPriority,
    leadsByStatus,
    users,
    transactions
  ] = await Promise.all([
    prisma.user.count(),
    prisma.project.count({ where: { status: { in: ['IN_PROGRESS', 'REVIEW'] } } }),
    prisma.task.count({ where: { status: 'DONE' } }),
    prisma.deal.aggregate({ _sum: { amount: true }, where: { stage: { notIn: ['WON', 'LOST'] } } }),
    prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'INCOME' } }),
    prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'EXPENSE' } }),
    prisma.fileEntry.count(),
    prisma.project.groupBy({ by: ['status'], _count: { status: true } }),
    prisma.task.groupBy({ by: ['status'], _count: { status: true } }),
    prisma.task.groupBy({ by: ['priority'], _count: { priority: true } }),
    prisma.lead.groupBy({ by: ['status'], _count: { status: true } }),
    prisma.user.findMany({ select: { createdAt: true } }),
    prisma.transaction.findMany({ select: { type: true, amount: true, category: true, date: true } })
  ])

  const months = recentMonths(6)
  const monthIndex = new Map(months.map((m, i) => [m.key, i]))
  const income = new Array(months.length).fill(0)
  const expense = new Array(months.length).fill(0)
  const categoryTotals = new Map<string, number>()
  for (const t of transactions) {
    const idx = monthIndex.get(`${t.date.getFullYear()}-${t.date.getMonth()}`)
    if (idx !== undefined) {
      if (t.type === 'INCOME') income[idx] += t.amount
      else expense[idx] += t.amount
    }
    if (t.type === 'EXPENSE') categoryTotals.set(t.category, (categoryTotals.get(t.category) ?? 0) + t.amount)
  }

  // Cumulative user growth.
  const perMonth = new Array(months.length).fill(0)
  let baseline = 0
  for (const u of users) {
    const idx = monthIndex.get(`${u.createdAt.getFullYear()}-${u.createdAt.getMonth()}`)
    if (idx === undefined) baseline += 1
    else perMonth[idx] += 1
  }
  let running = baseline
  const userGrowth: SeriesPoint[] = months.map((m, i) => {
    running += perMonth[i]
    return { label: m.label, value: running }
  })

  const categorySpend: SeriesPoint[] = [...categoryTotals.entries()]
    .map(([label, value]) => ({ label, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)

  return {
    kpis: {
      totalUsers,
      activeProjects,
      completedTasks,
      pipelineValue: Math.round(pipelineAgg._sum.amount ?? 0),
      netProfit: Math.round((incomeAgg._sum.amount ?? 0) - (expenseAgg._sum.amount ?? 0)),
      totalFiles
    },
    projectStatus: projectsByStatus.map((p) => ({ label: humanize(p.status), value: p._count.status })),
    taskStatus: tasksByStatus.map((t) => ({ label: humanize(t.status), value: t._count.status })),
    taskPriority: tasksByPriority.map((t) => ({ label: humanize(t.priority), value: t._count.priority })),
    leadFunnel: leadsByStatus.map((l) => ({ label: humanize(l.status), value: l._count.status })),
    userGrowth,
    revenue: months.map((m, i) => ({ label: m.label, value: Math.round(income[i]) })),
    expense: months.map((m, i) => ({ label: m.label, value: Math.round(expense[i]) })),
    categorySpend
  }
}
