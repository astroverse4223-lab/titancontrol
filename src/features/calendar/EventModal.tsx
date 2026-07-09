import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Label, Textarea } from '@/components/ui/Field'
import { toast } from '@/stores/toast-store'
import type { CalendarEventDTO } from '@shared/types/models'

const COLORS = ['#22d3ee', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6']

/** Converts an ISO string to the value a datetime-local input expects. */
function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16)
}

export function EventModal({
  open,
  onClose,
  editing,
  defaultDate,
  onSaved
}: {
  open: boolean
  onClose: () => void
  editing: CalendarEventDTO | null
  defaultDate: Date | null
  onSaved: () => void
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [allDay, setAllDay] = useState(false)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setTitle(editing.title)
      setDescription(editing.description)
      setLocation(editing.location)
      setColor(editing.color)
      setAllDay(editing.allDay)
      setStart(toLocalInput(editing.start))
      setEnd(toLocalInput(editing.end))
    } else {
      const base = defaultDate ?? new Date()
      const s = new Date(base)
      s.setHours(9, 0, 0, 0)
      const e = new Date(base)
      e.setHours(10, 0, 0, 0)
      setTitle('')
      setDescription('')
      setLocation('')
      setColor(COLORS[0])
      setAllDay(false)
      setStart(toLocalInput(s.toISOString()))
      setEnd(toLocalInput(e.toISOString()))
    }
  }, [open, editing, defaultDate])

  const submit = async () => {
    if (!title.trim()) {
      toast.error('Title is required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        color,
        allDay,
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString()
      }
      if (editing) await window.titan.calendar.update({ id: editing.id, ...payload })
      else await window.titan.calendar.create(payload)
      toast.success(editing ? 'Event updated' : 'Event created', title)
      onSaved()
      onClose()
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!editing) return
    setSaving(true)
    try {
      await window.titan.calendar.remove(editing.id)
      toast.success('Event deleted')
      onSaved()
      onClose()
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit event' : 'New event'}
      footer={
        <>
          {editing && (
            <Button variant="danger" onClick={remove} disabled={saving} className="mr-auto">
              Delete
            </Button>
          )}
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            {editing ? 'Save' : 'Create'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Title">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Start">
            <Input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="End">
            <Input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-content-secondary">
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="accent-titan-cyan" />
          All-day event
        </label>
        <Field label="Location">
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Optional" />
        </Field>
        <Field label="Description">
          <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div>
          <Label>Color</Label>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="h-8 w-8 rounded-lg transition-transform hover:scale-110"
                style={{ background: c, outline: color === c ? `2px solid ${c}` : 'none', outlineOffset: 2 }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
