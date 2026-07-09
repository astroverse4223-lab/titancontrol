import { useEffect, useState } from 'react'
import {
  FiActivity,
  FiCheckSquare,
  FiDollarSign,
  FiFolder,
  FiHardDrive,
  FiTrendingUp,
  FiUsers
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatCard } from '@/components/ui/StatCard'
import { ChartCard } from '@/components/ui/ChartCard'
import { BarChart, LineChart, PieChart } from '@/components/charts/Charts'
import { EmptyState } from '@/components/ui/EmptyState'
import { FullPageLoader } from '@/components/ui/Loader'
import { formatCompactCurrency } from '@/lib/format'
import type { AnalyticsData } from '@shared/types/api'

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void window.titan.analytics
      .overview()
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <FullPageLoader label="Crunching analytics…" />
  if (!data) return null

  const { kpis } = data

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Deep-dive metrics across every domain" icon={<FiActivity />} />

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Users" value={kpis.totalUsers} icon={<FiUsers />} tone="cyan" index={0} />
        <StatCard label="Active projects" value={kpis.activeProjects} icon={<FiFolder />} tone="violet" index={1} />
        <StatCard label="Tasks done" value={kpis.completedTasks} icon={<FiCheckSquare />} tone="emerald" index={2} />
        <StatCard label="Pipeline" value={kpis.pipelineValue} icon={<FiTrendingUp />} tone="amber" index={3} format={formatCompactCurrency} />
        <StatCard label="Net profit" value={kpis.netProfit} icon={<FiDollarSign />} tone="blue" index={4} format={formatCompactCurrency} />
        <StatCard label="Files" value={kpis.totalFiles} icon={<FiHardDrive />} tone="magenta" index={5} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="User growth" subtitle="Cumulative, last 6 months" index={0}>
          <LineChart data={data.userGrowth} color="cyan" area />
        </ChartCard>
        <ChartCard title="Revenue" subtitle="Income by month" index={1}>
          <LineChart data={data.revenue} color="emerald" area format={formatCompactCurrency} />
        </ChartCard>
        <ChartCard title="Expenses by month" index={2}>
          <BarChart data={data.expense} color="rose" format={formatCompactCurrency} />
        </ChartCard>
        <ChartCard title="Spend by category" index={3}>
          {data.categorySpend.length ? <PieChart data={data.categorySpend} /> : <EmptyState icon={<FiDollarSign />} title="No expenses" />}
        </ChartCard>
        <ChartCard title="Projects by status" index={4}>
          {data.projectStatus.length ? <PieChart data={data.projectStatus} /> : <EmptyState icon={<FiFolder />} title="No projects" />}
        </ChartCard>
        <ChartCard title="Tasks by status" index={5}>
          {data.taskStatus.length ? <BarChart data={data.taskStatus} color="violet" /> : <EmptyState icon={<FiCheckSquare />} title="No tasks" />}
        </ChartCard>
        <ChartCard title="Task priority mix" index={6}>
          {data.taskPriority.length ? <PieChart data={data.taskPriority} /> : <EmptyState icon={<FiCheckSquare />} title="No tasks" />}
        </ChartCard>
        <ChartCard title="Lead funnel" subtitle="Leads by status" index={7}>
          {data.leadFunnel.length ? <BarChart data={data.leadFunnel} color="amber" /> : <EmptyState icon={<FiUsers />} title="No leads" />}
        </ChartCard>
      </div>
    </div>
  )
}
