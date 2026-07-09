import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { toast } from '@/stores/toast-store'
import type { Role, UserDTO, UserStatus } from '@shared/types/models'

const ROLES: Role[] = ['ADMIN', 'MODERATOR', 'MANAGER', 'USER']
const STATUSES: UserStatus[] = ['ACTIVE', 'INACTIVE', 'SUSPENDED']

interface FormState {
  name: string
  email: string
  password: string
  role: Role
  status: UserStatus
  department: string
  phone: string
}

const empty: FormState = {
  name: '',
  email: '',
  password: '',
  role: 'USER',
  status: 'ACTIVE',
  department: '',
  phone: ''
}

export function UserFormModal({
  open,
  onClose,
  editing,
  onSaved
}: {
  open: boolean
  onClose: () => void
  editing: UserDTO | null
  onSaved: () => void
}) {
  const [form, setForm] = useState<FormState>(empty)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setError('')
      setForm(
        editing
          ? {
              name: editing.name,
              email: editing.email,
              password: '',
              role: editing.role,
              status: editing.status,
              department: editing.department ?? '',
              phone: editing.phone ?? ''
            }
          : empty
      )
    }
  }, [open, editing])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const submit = async () => {
    setError('')
    if (form.name.trim().length < 2) return setError('Name must be at least 2 characters.')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return setError('Enter a valid email address.')
    if (!editing && form.password.length < 6) return setError('Password must be at least 6 characters.')

    setBusy(true)
    try {
      if (editing) {
        await window.titan.users.update({
          id: editing.id,
          name: form.name,
          email: form.email,
          role: form.role,
          status: form.status,
          department: form.department,
          phone: form.phone,
          ...(form.password ? { password: form.password } : {})
        })
        toast.success('User updated', form.name)
      } else {
        await window.titan.users.create({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          status: form.status,
          department: form.department,
          phone: form.phone
        })
        toast.success('User created', form.name)
      }
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit user' : 'Create user'}
      description={editing ? editing.email : 'Add a new member to the platform.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            {editing ? 'Save changes' : 'Create user'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-lg border border-titan-rose/40 bg-titan-rose/10 px-3 py-2 text-sm text-titan-rose">
            {error}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Full name">
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
          </Field>
        </div>

        <Field label={editing ? 'New password (leave blank to keep)' : 'Password'}>
          <Input
            type="password"
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
            placeholder={editing ? '••••••••' : 'At least 6 characters'}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Role">
            <Select value={form.role} onChange={(e) => set('role', e.target.value as Role)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.charAt(0) + r.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => set('status', e.target.value as UserStatus)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Department">
            <Input value={form.department} onChange={(e) => set('department', e.target.value)} />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  )
}
