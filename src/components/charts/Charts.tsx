import { useMemo } from 'react'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import type { ChartOptions, ScriptableContext } from 'chart.js'
import type { SeriesPoint } from '@shared/types/models'
import { ensureChartsRegistered } from './chart-setup'
import { useChartTheme } from './useChartTheme'

ensureChartsRegistered()

type ChartThemeColors = ReturnType<typeof useChartTheme>['colors']
type ColorKey = keyof ChartThemeColors

/** tokenColor returns `rgb(R G B / a)`; swap the alpha cleanly. */
function withAlpha(color: string, alpha: number): string {
  if (color.includes('/')) return color.replace(/\/\s*[\d.]+\s*\)/, `/ ${alpha})`)
  return color.replace(/\)\s*$/, ` / ${alpha})`)
}

function verticalGradient(color: string) {
  return (ctx: ScriptableContext<'line'>) => {
    const { chart } = ctx
    const { ctx: c, chartArea } = chart
    if (!chartArea) return withAlpha(color, 0.2)
    const g = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
    g.addColorStop(0, withAlpha(color, 0.45))
    g.addColorStop(1, withAlpha(color, 0.02))
    return g
  }
}

export function LineChart({
  data,
  color = 'cyan',
  area = false,
  format
}: {
  data: SeriesPoint[]
  color?: ColorKey
  area?: boolean
  format?: (v: number) => string
}) {
  const theme = useChartTheme()
  const lineColor = theme.colors[color]

  const chartData = useMemo(
    () => ({
      labels: data.map((d) => d.label),
      datasets: [
        {
          data: data.map((d) => d.value),
          borderColor: lineColor,
          borderWidth: 2.5,
          tension: 0.4,
          fill: area,
          backgroundColor: area ? verticalGradient(lineColor) : 'transparent',
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: lineColor,
          pointHoverBorderColor: '#ffffff',
          pointHoverBorderWidth: 2
        }
      ]
    }),
    [data, lineColor, area]
  )

  const options = useMemo(() => {
    const base = structuredClone(theme.baseOptions)
    if (format && base.scales?.y) {
      base.scales.y.ticks = { ...base.scales.y.ticks, callback: (v) => format(Number(v)) }
    }
    if (base.plugins?.tooltip) {
      base.plugins.tooltip.callbacks = {
        label: (item) => (format ? format(Number(item.parsed.y)) : String(item.parsed.y))
      }
    }
    return base as ChartOptions<'line'>
  }, [theme, format])

  return <Line data={chartData} options={options} />
}

export function BarChart({
  data,
  color = 'violet',
  format
}: {
  data: SeriesPoint[]
  color?: ColorKey
  format?: (v: number) => string
}) {
  const theme = useChartTheme()
  const barColor = theme.colors[color]

  const chartData = useMemo(
    () => ({
      labels: data.map((d) => d.label),
      datasets: [
        {
          data: data.map((d) => d.value),
          backgroundColor: withAlpha(barColor, 0.55),
          hoverBackgroundColor: barColor,
          borderRadius: 8,
          borderSkipped: false,
          maxBarThickness: 40
        }
      ]
    }),
    [data, barColor]
  )

  const options = useMemo(() => {
    const base = structuredClone(theme.baseOptions)
    if (format && base.plugins?.tooltip) {
      base.plugins.tooltip.callbacks = { label: (item) => format(Number(item.parsed.y)) }
    }
    return base as ChartOptions<'bar'>
  }, [theme, format])

  return <Bar data={chartData} options={options} />
}

const PIE_PALETTE: ColorKey[] = ['cyan', 'violet', 'magenta', 'emerald', 'amber', 'blue']

export function PieChart({ data }: { data: SeriesPoint[] }) {
  const theme = useChartTheme()

  const chartData = useMemo(
    () => ({
      labels: data.map((d) => d.label),
      datasets: [
        {
          data: data.map((d) => d.value),
          backgroundColor: data.map((_, i) =>
            withAlpha(theme.colors[PIE_PALETTE[i % PIE_PALETTE.length]], 0.78)
          ),
          borderColor: 'transparent',
          borderWidth: 0,
          hoverOffset: 8
        }
      ]
    }),
    [data, theme]
  )

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: {
            color: theme.text,
            usePointStyle: true,
            pointStyle: 'circle' as const,
            padding: 14,
            boxWidth: 8
          }
        },
        tooltip: theme.baseOptions.plugins?.tooltip
      }
    }),
    [theme]
  )

  return <Doughnut data={chartData} options={options} />
}
