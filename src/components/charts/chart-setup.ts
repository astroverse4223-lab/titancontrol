import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Filler,
  Tooltip,
  Legend
} from 'chart.js'

let registered = false

/** Register the Chart.js primitives once. Called by chart components. */
export function ensureChartsRegistered(): void {
  if (registered) return
  ChartJS.register(
    CategoryScale,
    LinearScale,
    RadialLinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Filler,
    Tooltip,
    Legend
  )
  ChartJS.defaults.font.family = "'Inter', sans-serif"
  registered = true
}

/** Reads a design-token CSS variable and returns an rgba() color string. */
export function tokenColor(name: string, alpha = 1): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (!raw) return `rgba(120,120,120,${alpha})`
  return `rgb(${raw.split(/\s+/).join(' ')} / ${alpha})`
}
