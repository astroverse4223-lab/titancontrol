import { useEffect, useState } from 'react'
import { FiMinus, FiSquare, FiX, FiCopy } from 'react-icons/fi'
import { cn } from '@/lib/utils'

/** Frameless-window custom title bar. The center region is draggable; the
 *  controls are explicitly non-draggable so clicks register. */
export function TitleBar() {
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    void window.titan.window.isMaximized().then(setMaximized)
    return window.titan.window.onStateChange((s) => setMaximized(s.maximized))
  }, [])

  return (
    <div className="app-drag flex h-10 shrink-0 items-center justify-between border-b border-surface-border/50 bg-surface-base/30 px-3 backdrop-blur-xl">
      <div className="flex items-center gap-2.5">
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-titan-gradient text-[11px] font-bold text-white shadow-glow">
          T
        </div>
        <span className="font-display text-[13px] font-semibold tracking-wide text-content-secondary">
          Titan Control Center
        </span>
      </div>

      <div className="app-no-drag flex items-center">
        <WindowButton onClick={() => window.titan.window.minimize()} label="Minimize">
          <FiMinus />
        </WindowButton>
        <WindowButton onClick={() => window.titan.window.toggleMaximize()} label="Maximize">
          {maximized ? <FiCopy className="rotate-90" /> : <FiSquare />}
        </WindowButton>
        <WindowButton onClick={() => window.titan.window.close()} label="Close" danger>
          <FiX />
        </WindowButton>
      </div>
    </div>
  )
}

function WindowButton({
  children,
  onClick,
  label,
  danger
}: {
  children: React.ReactNode
  onClick: () => void
  label: string
  danger?: boolean
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cn(
        'flex h-8 w-11 items-center justify-center rounded-md text-sm text-content-muted transition-colors',
        danger ? 'hover:bg-titan-rose hover:text-white' : 'hover:bg-surface-overlay hover:text-content-primary'
      )}
    >
      {children}
    </button>
  )
}
