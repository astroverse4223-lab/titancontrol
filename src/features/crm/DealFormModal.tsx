import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { toast } from '@/stores/toast-store'
import type { DealDTO, DealStage, LeadDTO } from '@shared/types/models'

interface FormState {
  title: string
  amount: number
  stage: DealStage
  leadId: string
  closeDate: string
}

export function DealFormModal({
  open,
  onClose,
  editing,
  leads,
  onSaved
}: {
  open: boolean
  onClose: () => void
  editing: DealDTO | null
  leads: LeadDTO[]
  onSaved: () => void
}) {
  const [form, setForm] = useState<FormState>({
    title: '',
    amount: 0,
    stage: 'PROSPECT',
    leadId: '',
    closeDate: ''
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(
      editing
        ? {
            title: editing.title,
            amount: editing.amount,
            stage: editing.stage,
            leadId: editing.leadId,
            closeDate: editing.closeDate ? editing.closeDate.slice(0, 10) : ''
          }
        : { title: '', amount: 0, stage: 'PROSPECT', leadId: leads[0]?.id ?? '', closeDate: '' }
    )
  }, [open, editing, leads])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const submit = async () => {
    if (!form.title.trim()) {
      toast.error('Title is required')
      return
    }
    if (!editing && !form.leadId) {
      toast.error('Select a lead for this deal')
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await window.titan.crm.updateDeal({
          id: editing.id,
          title: form.title.trim(),
          amount: Number(form.amount),
          stage: form.stage,
          closeDate: form.closeDate ? new Date(form.closeDate).toISOString() : null
        })
      } else {
        await window.titan.crm.createDeal({
          title: form.title.trim(),
          amount: Number(form.amount),
          stage: form.stage,
          leadId: form.leadId,
          closeDate: form.closeDate ? new Date(form.closeDate).toISOString() : null
        })
      }
      toast.success(editing ? 'Deal updated' : 'Deal created', form.title)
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
      title={editing ? 'Edit deal' : 'New deal'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            {editing ? 'Save changes' : 'Create deal'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Title">
          <Input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Deal name" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount ($)">
            <Input type="number" min={0} value={form.amount} onChange={(e) => set('amount', Number(e.target.value))} />
          </Field>
          <Field label="Stage">
            <Select value={form.stage} onChange={(e) => set('stage', e.target.value as DealStage)}>
              <option value="PROSPECT">Prospect</option>
              <option value="PROPOSAL">Proposal</option>
              <option value="NEGOTIATION">Negotiation</option>
              <option value="WON">Won</option>
              <option value="LOST">Lost</option>
            </Select>
          </Field>
        </div>
        <Field label="Lead">
          <Select value={form.leadId} onChange={(e) => set('leadId', e.target.value)} disabled={!!editing}>
            <option value="">Select a lead…</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
                {l.company ? ` — ${l.company}` : ''}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Expected close date">
          <Input type="date" value={form.closeDate} onChange={(e) => set('closeDate', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
