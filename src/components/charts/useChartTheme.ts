import { useMemo } from 'react'
import type { ChartOptions } from 'chart.js'
import { tokenColor } from './chart-setup'
import { useThemeStore } from '@/stores/theme-store'

export interface ChartTheme {
  colors: {
    cyan: string
    violet: string
    magenta: string
    emerald: string
    amber: string
    blue: string
    rose: string
  }
  grid: string
  text: string
  baseOptions: ChartOptions
}

/** Provides theme-aware colors and shared chart options; recomputes on theme change. */
export function useChartTheme(): ChartTheme {
  const theme = useThemeStore((s) => s.theme)

  return useMemo<ChartTheme>(() => {
    const grid = tokenColor('--surface-border', 0.25)
    const text = tokenColor('--content-muted', 1)
    return {
      colors: {
        cyan: tokenColor('--titan-cyan'),
        violet: tokenColor('--titan-violet'),
        magenta: tokenColor('--titan-magenta'),
        emerald: tokenColor('--titan-emerald'),
        amber: tokenColor('--titan-amber'),
        blue: tokenColor('--titan-blue'),
        rose: tokenColor('--titan-rose')
      },
      grid,
      text,
      baseOptions: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: tokenColor('--surface-overlay', 0.95),
            borderColor: tokenColor('--surface-border', 1),
            borderWidth: 1,
            titleColor: tokenColor('--content-primary'),
            bodyColor: tokenColor('--content-secondary'),
            padding: 12,
            cornerRadius: 10,
            displayColors: false
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: text }, border: { display: false } },
          y: {
            grid: { color: grid },
            ticks: { color: text },
            border: { display: false }
          }
        }
      }
    }
    // theme is a dependency so colors refresh when the user switches themes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme])
}
