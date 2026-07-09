import { initials } from '@/lib/format'
import { cn } from '@/lib/utils'

export function Avatar({
  name,
  color,
  size = 'md',
  className
}: {
  name: string
  color?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const sizes = {
    sm: 'h-7 w-7 text-[10px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm'
  }
  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full font-semibold text-white shadow-inner ring-1 ring-white/15',
        sizes[size],
        className
      )}
      style={{
        background: color
          ? `linear-gradient(135deg, ${color}, ${color}99)`
          : 'linear-gradient(135deg,#22d3ee,#8b5cf6)'
      }}
      title={name}
    >
      {initials(name)}
    </div>
  )
}
