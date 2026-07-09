import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { toast } from '@/stores/toast-store'
import type { Priority, ProjectDTO, TaskDTO, TaskStatus, UserDTO } from '@shared/types/models'

type UserOption = Pick<UserDTO, 'id' | 'name' | 'avatarColor'>

interface FormState {
  title: string
  description: string
  status: TaskStatus
  priority: Priority
  assigneeId: string
  projectId: string
  dueDate: string
  tags: string
}

const empty: FormState = {
  title: '',
  description: '',
  status: 'TODO',
  priority: 'MEDIUM',
  assigneeId: '',
  projectId: '',
  dueDate: '',
  tags: ''
}

export function TaskFormModal({
  open,
  onClose,
  editing,
  defaultStatus,
  users,
  projects,
  onSaved
}: {
  open: boolean
  onClose: () => void
  editing: TaskDTO | null
  defaultStatus?: TaskStatus
  users: UserOption[]
  projects: ProjectDTO[]
  onSaved: () => void
}) {
  const [form, setForm] = useState<FormState>(empty)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(
      editing
        ? {
            title: editing.title,
            description: editing.description,
            status: editing.status,
            priority: editing.priority,
            assigneeId: editing.assigneeId ?? '',
            projectId: editing.projectId ?? '',
            dueDate: editing.dueDate ? editing.dueDate.slice(0, 10) : '',
            tags: editing.tags.join(', ')
          }
        : { ...empty, status: defaultStatus ?? 'TODO' }
    )
  }, [open, editing, defaultStatus])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const submit = async () => {
    if (!form.title.trim()) {
      toast.error('Title is required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        assigneeId: form.assigneeId || null,
        projectId: form.projectId || null,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      }
      if (editing) await window.titan.tasks.update({ id: editing.id, ...payload })
      else await window.titan.tasks.create(payload)
      toast.success(editing ? 'Task updated' : 'Task created', form.title)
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
      title={editing ? 'Edit task' : 'New task'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            {editing ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Title">
          <Input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="What needs doing?" />
        </Field>
        <Field label="Description">
          <Textarea rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Status">
            <Select value={form.status} onChange={(e) => set('status', e.target.value as TaskStatus)}>
              <option value="BACKLOG">Backlog</option>
              <option value="TODO">To do</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="REVIEW">Review</option>
              <option value="DONE">Done</option>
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
          <Field label="Assignee">
            <Select value={form.assigneeId} onChange={(e) => set('assigneeId', e.target.value)}>
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Project">
            <Select value={form.projectId} onChange={(e) => set('projectId', e.target.value)}>
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Due date">
            <Input type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          </Field>
          <Field label="Tags" hint="Comma-separated">
            <Input value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="design, urgent" />
          </Field>
        </div>
      </div>
    </Modal>
  )
}
