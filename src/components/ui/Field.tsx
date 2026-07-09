import {
  forwardRef,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode
} from 'react'
import { cn } from '@/lib/utils'

const baseControl =
  'w-full rounded-xl bg-surface-base/60 border border-surface-border/80 px-3.5 py-2.5 text-sm ' +
  'text-content-primary placeholder:text-content-muted ring-focus transition-colors ' +
  'focus:border-titan-cyan/70 disabled:opacity-50'

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-content-secondary">
      {children}
    </label>
  )
}

export function Field({
  label,
  error,
  children,
  hint
}: {
  label?: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div>
      {label && <Label>{label}</Label>}
      {children}
      {error ? (
        <p className="mt-1 text-xs text-titan-rose">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-content-muted">{hint}</p>
      ) : null}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(baseControl, className)} {...props} />
  )
)
Input.displayName = 'Input'

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(baseControl, 'resize-none', className)} {...props} />
  )
)
Textarea.displayName = 'Textarea'

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select ref={ref} className={cn(baseControl, 'cursor-pointer appearance-none pr-9', className)} {...props}>
      {children}
    </select>
  )
)
Select.displayName = 'Select'
