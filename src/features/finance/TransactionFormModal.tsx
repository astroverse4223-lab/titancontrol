import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { toast } from '@/stores/toast-store'
import type { TransactionDTO, TxType } from '@shared/types/models'

interface FormState {
  label: string
  type: TxType
  category: string
  amount: number
  date: string
  notes: string
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function TransactionFormModal({
  open,
  onClose,
  editing,
  onSaved
}: {
  open: boolean
  onClose: () => void
  editing: TransactionDTO | null
  onSaved: () => void
}) {
  const [form, setForm] = useState<FormState>({
    label: '',
    type: 'EXPENSE',
    category: 'General',
    amount: 0,
    date: today(),
    notes: ''
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(
      editing
        ? {
            label: editing.label,
            type: editing.type,
            category: editing.category,
            amount: editing.amount,
            date: editing.date.slice(0, 10),
            notes: editing.notes
          }
        : { label: '', type: 'EXPENSE', category: 'General', amount: 0, date: today(), notes: '' }
    )
  }, [open, editing])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const submit = async () => {
    if (!form.label.trim()) {
      toast.error('Label is required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        label: form.label.trim(),
        type: form.type,
        category: form.category.trim() || 'General',
        amount: Number(form.amount),
        date: new Date(form.date).toISOString(),
        notes: form.notes.trim()
      }
      if (editing) await window.titan.finance.updateTransaction({ id: editing.id, ...payload })
      else await window.titan.finance.createTransaction(payload)
      toast.success(editing ? 'Transaction updated' : 'Transaction added', form.label)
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
      title={editing ? 'Edit transaction' : 'New transaction'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            {editing ? 'Save changes' : 'Add transaction'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Label">
          <Input value={form.label} onChange={(e) => set('label', e.target.value)} placeholder="e.g. Client payment" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Type">
            <Select value={form.type} onChange={(e) => set('type', e.target.value as TxType)}>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </Select>
          </Field>
          <Field label="Amount ($)">
            <Input type="number" min={0} step="0.01" value={form.amount} onChange={(e) => set('amount', Number(e.target.value))} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Category">
            <Input value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="General" />
          </Field>
          <Field label="Date">
            <Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
        </div>
        <Field label="Notes">
          <Input value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Optional" />
        </Field>
      </div>
    </Modal>
  )
}
