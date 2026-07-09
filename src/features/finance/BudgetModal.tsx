import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { toast } from '@/stores/toast-store'
import type { BudgetDTO } from '@shared/types/models'

export function BudgetModal({
  open,
  onClose,
  editing,
  onSaved
}: {
  open: boolean
  onClose: () => void
  editing: BudgetDTO | null
  onSaved: () => void
}) {
  const [category, setCategory] = useState('')
  const [limit, setLimit] = useState(0)
  const [period, setPeriod] = useState('MONTHLY')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setCategory(editing?.category ?? '')
    setLimit(editing?.limit ?? 0)
    setPeriod(editing?.period ?? 'MONTHLY')
  }, [open, editing])

  const submit = async () => {
    if (!category.trim()) {
      toast.error('Category is required')
      return
    }
    setSaving(true)
    try {
      await window.titan.finance.saveBudget({ category: category.trim(), limit: Number(limit), period })
      toast.success('Budget saved', category)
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
      title={editing ? 'Edit budget' : 'New budget'}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            Save budget
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Category" hint="Matches expense categories to track spend.">
          <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Marketing" disabled={!!editing} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Limit ($)">
            <Input type="number" min={0} value={limit} onChange={(e) => setLimit(Number(e.target.value))} />
          </Field>
          <Field label="Period">
            <Select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="MONTHLY">Monthly</option>
              <option value="QUARTERLY">Quarterly</option>
              <option value="YEARLY">Yearly</option>
            </Select>
          </Field>
        </div>
      </div>
    </Modal>
  )
}
