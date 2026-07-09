import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { FiMail, FiLock } from 'react-icons/fi'
import { AuthLayout } from './AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field, Input, Label } from '@/components/ui/Field'
import { useAuthStore } from '@/stores/auth-store'
import { toast } from '@/stores/toast-store'

export function LoginPage() {
  const status = useAuthStore((s) => s.status)
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('admin@titan.dev')
  const [password, setPassword] = useState('admin')
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (status === 'authenticated') {
    const from = (location.state as { from?: string } | null)?.from ?? '/dashboard'
    return <Navigate to={from} replace />
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login({ email, password, remember })
      toast.success('Welcome back', 'Signed in successfully.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <div className="mx-auto w-full max-w-sm">
        <h2 className="font-display text-2xl font-bold text-content-primary">Sign in</h2>
        <p className="mt-1 text-sm text-content-muted">Access your control center.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <Field label="Email" error={error || undefined}>
            <div className="relative">
              <FiMail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10"
                autoFocus
                required
              />
            </div>
          </Field>

          <Field label="Password">
            <div className="relative">
              <FiLock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10"
                required
              />
            </div>
          </Field>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-content-secondary">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-surface-border bg-surface-base accent-titan-cyan"
            />
            Remember me
          </label>

          <Button type="submit" loading={busy} className="w-full" size="lg">
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-content-muted">
          No account?{' '}
          <Link to="/register" className="font-medium text-titan-cyan hover:underline">
            Create one
          </Link>
        </p>

        <div className="mt-6 rounded-xl border border-surface-border/60 bg-surface-overlay/40 px-4 py-3 text-center text-xs text-content-muted">
          <Label>Demo credentials</Label>
          admin@titan.dev · admin
        </div>
      </div>
    </AuthLayout>
  )
}
