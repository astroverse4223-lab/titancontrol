import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { FiMail, FiLock, FiUser } from 'react-icons/fi'
import { AuthLayout } from './AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { useAuthStore } from '@/stores/auth-store'
import { toast } from '@/stores/toast-store'

export function RegisterPage() {
  const status = useAuthStore((s) => s.status)
  const register = useAuthStore((s) => s.register)
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (status === 'authenticated') return <Navigate to="/dashboard" replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    if (password !== confirm) return setError('Passwords do not match.')

    setBusy(true)
    try {
      await register({ name, email, password })
      toast.success('Account created', 'Welcome to Titan Control Center.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <div className="mx-auto w-full max-w-sm">
        <h2 className="font-display text-2xl font-bold text-content-primary">Create account</h2>
        <p className="mt-1 text-sm text-content-muted">Set up your control center access.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <Field label="Full name">
            <div className="relative">
              <FiUser className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
              <Input value={name} onChange={(e) => setName(e.target.value)} className="pl-10" required minLength={2} />
            </div>
          </Field>

          <Field label="Email" error={error || undefined}>
            <div className="relative">
              <FiMail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10" required />
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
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
            <Field label="Confirm">
              <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </Field>
          </div>

          <Button type="submit" loading={busy} className="w-full" size="lg">
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-content-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-titan-cyan hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
