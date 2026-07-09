import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  strong?: boolean
  glow?: boolean
}

/** Frosted glass surface — the base building block for cards, panels, modals. */
export const GlassPanel = forwardRef<HTMLDivElement, GlassPanelProps>(
  ({ className, strong, glow, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        strong ? 'glass-strong' : 'glass',
        'rounded-2xl',
        glow && 'shadow-glow',
        className
      )}
      {...props}
    />
  )
)
GlassPanel.displayName = 'GlassPanel'
