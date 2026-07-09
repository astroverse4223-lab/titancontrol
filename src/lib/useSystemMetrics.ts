import { useEffect, useState } from 'react'
import type { SystemMetrics } from '@shared/types/models'

/** Subscribes to the main process's 1Hz metrics broadcast. Seeds with an
 *  immediate snapshot so the UI is never empty on mount. */
export function useSystemMetrics(): SystemMetrics | null {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null)

  useEffect(() => {
    let active = true
    void window.titan.system.snapshot().then((m) => active && setMetrics(m)).catch(() => {})
    void window.titan.system.start()
    const unsubscribe = window.titan.system.onMetrics((m) => active && setMetrics(m))
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  return metrics
}
