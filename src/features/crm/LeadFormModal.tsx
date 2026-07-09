import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { toast } from '@/stores/toast-store'
import type { LeadDTO, LeadStatus } from '@shared/types/models'

interface FormState {
  name: string
  company: string
  email: string
  phone: string
  source: string
  status: LeadStatus
  value: number
}

const empty: FormState = {
  name: '',
  company: '',
  email: '',
  phone: '',
  source: 'Web',
  status: 'NEW',
  value: 0
}

export function LeadFormModal({
  open,
  onClose,
  editing,
  onSaved
}: {
  open: boolean
  onClose: () => void
  editing: LeadDTO | null
  onSaved: () => void
}) {
  const [form, setForm] = useState<FormState>(empty)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(
      editing
        ? {
            name: editing.name,
            company: editing.company,
            email: editing.email,
            phone: editing.phone,
            source: editing.source,
            status: editing.status,
            value: editing.value
          }
        : empty
    )
  }, [open, editing])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error('Name is required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        company: form.company.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        source: form.source.trim() || 'Web',
        status: form.status,
        value: Number(form.value)
      }
      if (editing) await window.titan.crm.updateLead({ id: editing.id, ...payload })
      else await window.titan.crm.createLead(payload)
      toast.success(editing ? 'Lead updated' : 'Lead created', form.name)
      onSaved()
      onClose()
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit lead' : 'New lead'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            {editing ? 'Save changes' : 'Create lead'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Name">
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Contact name" />
          </Field>
          <Field label="Company">
            <Input value={form.company} onChange={(e) => set('company', e.target.value)} placeholder="Company" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="name@company.com" />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+1 555 123 4567" />
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <Field label="Source">
            <Input value={form.source} onChange={(e) => set('source', e.target.value)} placeholder="Web" />
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => set('status', e.target.value as LeadStatus)}>
              <option value="NEW">New</option>
              <option value="CONTACTED">Contacted</option>
              <option value="QUALIFIED">Qualified</option>
              <option value="CUSTOMER">Customer</option>
              <option value="LOST">Lost</option>
            </Select>
          </Field>
          <Field label="Value ($)">
            <Input type="number" min={0} value={form.value} onChange={(e) => set('value', Number(e.target.value))} />
          </Field>
        </div>
      </div>
    </Modal>
  )
}
