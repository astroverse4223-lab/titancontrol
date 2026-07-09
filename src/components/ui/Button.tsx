import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { FiLoader } from 'react-icons/fi'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
type Size = 'sm' | 'md' | 'lg' | 'icon'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
}

const variants: Record<Variant, string> = {
  primary:
    'bg-titan-gradient text-white shadow-glow hover:brightness-110 border border-white/10',
  secondary:
    'bg-surface-overlay/80 text-content-primary border border-surface-border/70 hover:bg-surface-overlay',
  outline:
    'bg-transparent text-content-primary border border-surface-border hover:border-titan-cyan/70 hover:text-titan-cyan',
  ghost: 'bg-transparent text-content-secondary hover:bg-surface-overlay/60 hover:text-content-primary',
  danger: 'bg-titan-rose/90 text-white hover:bg-titan-rose border border-white/10'
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'h-10 w-10 justify-center'
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium ring-focus transition-all duration-200',
        'active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none select-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <FiLoader className="animate-spin" />}
      {children}
    </button>
  )
)
Button.displayName = 'Button'
