import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Label, Select, Textarea } from '@/components/ui/Field'
import { toast } from '@/stores/toast-store'
import type { Priority, ProjectDTO, ProjectStatus } from '@shared/types/models'

const COLORS = ['#8b5cf6', '#22d3ee', '#ec4899', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6']

interface FormState {
  name: string
  description: string
  status: ProjectStatus
  priority: Priority
  progress: number
  budget: number
  color: string
  deadline: string
}

const empty: FormState = {
  name: '',
  description: '',
  status: 'PENDING',
  priority: 'MEDIUM',
  progress: 0,
  budget: 0,
  color: COLORS[0],
  deadline: ''
}

export function ProjectFormModal({
  open,
  onClose,
  editing,
  onSaved
}: {
  open: boolean
  onClose: () => void
  editing: ProjectDTO | null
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
            description: editing.description,
            status: editing.status,
            priority: editing.priority,
            progress: editing.progress,
            budget: editing.budget,
            color: editing.color,
            deadline: editing.deadline ? editing.deadline.slice(0, 10) : ''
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
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        progress: Number(form.progress),
        budget: Number(form.budget),
        color: form.color,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null
      }
      if (editing) await window.titan.projects.update({ id: editing.id, ...payload })
      else await window.titan.projects.create(payload)
      toast.success(editing ? 'Project updated' : 'Project created', form.name)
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
      title={editing ? 'Edit project' : 'New project'}
      description={editing ? 'Update project details' : 'Add a project to the portfolio'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            {editing ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Name">
          <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Project name" />
        </Field>
        <Field label="Description">
          <Textarea
            rows={3}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="What is this project about?"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Status">
            <Select value={form.status} onChange={(e) => set('status', e.target.value as ProjectStatus)}>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="REVIEW">Review</option>
              <option value="COMPLETED">Completed</option>
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={form.priority} onChange={(e) => set('priority', e.target.value as Priority)}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label={`Progress — ${form.progress}%`}>
            <input
              type="range"
              min={0}
              max={100}
              value={form.progress}
              onChange={(e) => set('progress', Number(e.target.value))}
              className="mt-2 w-full accent-titan-cyan"
            />
          </Field>
          <Field label="Budget ($)">
            <Input
              type="number"
              min={0}
              value={form.budget}
              onChange={(e) => set('budget', Number(e.target.value))}
            />
          </Field>
        </div>
        <Field label="Deadline">
          <Input type="date" value={form.deadline} onChange={(e) => set('deadline', e.target.value)} />
        </Field>
        <div>
          <Label>Accent color</Label>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set('color', c)}
                className="h-8 w-8 rounded-lg ring-2 ring-offset-2 ring-offset-transparent transition-transform hover:scale-110"
                style={{ background: c, boxShadow: form.color === c ? `0 0 0 2px ${c}` : 'none' }}
                aria-label={`Color ${c}`}
              >
                {form.color === c && <span className="text-white">✓</span>}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
