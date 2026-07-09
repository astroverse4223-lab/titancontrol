import { prisma } from './db'
import { getLatestSnapshot } from './system-metrics'
import type {
  DashboardCharts,
  DashboardStats,
  SeriesPoint
} from '@shared/types/models'

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}`
}

/** Builds an ordered list of the last `count` months as {key,label}. */
function recentMonths(count: number): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = []
  const now = new Date()
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: MONTH_LABELS[d.getMonth()] })
  }
  return out
}

export async function getStats(): Promise<DashboardStats> {
  const now = new Date()
  const startThisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const startLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)

  const [totalUsers, activeUsers, projects, tasks, messages, incomeAgg, thisMonth, lastMonth] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'ACTIVE' } }),
      prisma.project.count(),
      prisma.task.count(),
      prisma.message.count(),
      prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'INCOME' } }),
      prisma.transaction.aggregate({
        _sum: { amount: true },
        where: { type: 'INCOME', date: { gte: startThisMonth } }
      }),
      prisma.transaction.aggregate({
        _sum: { amount: true },
        where: { type: 'INCOME', date: { gte: startLastMonth, lt: startThisMonth } }
      })
    ])

  const thisVal = thisMonth._sum.amount ?? 0
  const lastVal = lastMonth._sum.amount ?? 0
  const revenueChange = lastVal > 0 ? ((thisVal - lastVal) / lastVal) * 100 : 0

  const snap = getLatestSnapshot()

  return {
    totalUsers,
    activeUsers,
    revenue: Math.round(incomeAgg._sum.amount ?? 0),
    revenueChange: Math.round(revenueChange * 10) / 10,
    projects,
    tasks,
    messages,
    cpuUsage: snap ? Math.round(snap.cpu.load) : 0,
    memoryUsage: snap ? Math.round(snap.memory.usedPercent) : 0
  }
}

export async function getCharts(): Promise<DashboardCharts> {
  const months = recentMonths(12)
  const monthIndex = new Map(months.map((m, i) => [m.key, i]))

  const [transactions, users, tasksByStatus, activity] = await Promise.all([
    prisma.transaction.findMany({ select: { type: true, amount: true, date: true } }),
    prisma.user.findMany({ select: { createdAt: true } }),
    prisma.task.groupBy({ by: ['status'], _count: { status: true } }),
    prisma.activityLog.findMany({ select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 500 })
  ])

  // Revenue (income) + performance (net) per month
  const income = new Array(months.length).fill(0)
  const expense = new Array(months.length).fill(0)
  for (const t of transactions) {
    const idx = monthIndex.get(monthKey(t.date))
    if (idx === undefined) continue
    if (t.type === 'INCOME') income[idx] += t.amount
    else expense[idx] += t.amount
  }
  const revenue: SeriesPoint[] = months.map((m, i) => ({ label: m.label, value: Math.round(income[i]) }))
  const performance: SeriesPoint[] = months.map((m, i) => ({
    label: m.label,
    value: Math.round(income[i] - expense[i])
  }))

  // Cumulative user growth per month
  const newUsersPerMonth = new Array(months.length).fill(0)
  let baseline = 0
  for (const u of users) {
    const idx = monthIndex.get(monthKey(u.createdAt))
    if (idx === undefined) baseline += 1 // created before the window
    else newUsersPerMonth[idx] += 1
  }
  let running = baseline
  const userGrowth: SeriesPoint[] = months.map((m, i) => {
    running += newUsersPerMonth[i]
    return { label: m.label, value: running }
  })

  // Task distribution (pie)
  const taskDistribution: SeriesPoint[] = tasksByStatus.map((t) => ({
    label: t.status,
    value: t._count.status
  }))

  // Activity over the last 7 days (bar)
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const days: SeriesPoint[] = []
  const today = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
    const count = activity.filter((a) => a.createdAt >= d && a.createdAt < next).length
    days.push({ label: dayLabels[d.getDay()], value: count })
  }

  return { revenue, userGrowth, performance, taskDistribution, activity: days }
}
