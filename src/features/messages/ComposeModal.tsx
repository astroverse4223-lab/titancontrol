import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { toast } from '@/stores/toast-store'
import type { UserDTO } from '@shared/types/models'

type UserOption = Pick<UserDTO, 'id' | 'name' | 'avatarColor'>

export function ComposeModal({
  open,
  onClose,
  recipients,
  onSent
}: {
  open: boolean
  onClose: () => void
  recipients: UserOption[]
  onSent: () => void
}) {
  const [recipientId, setRecipientId] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (open) {
      setRecipientId(recipients[0]?.id ?? '')
      setSubject('')
      setBody('')
    }
  }, [open, recipients])

  const submit = async () => {
    if (!recipientId) {
      toast.error('Choose a recipient')
      return
    }
    if (!body.trim()) {
      toast.error('Message body is required')
      return
    }
    setSending(true)
    try {
      await window.titan.messages.send({ recipientId, subject: subject.trim(), body: body.trim() })
      toast.success('Message sent')
      onSent()
      onClose()
    } catch (err) {
      toast.error('Send failed', err instanceof Error ? err.message : undefined)
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New message"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={sending}>
            Send
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="To">
          <Select value={recipientId} onChange={(e) => setRecipientId(e.target.value)}>
            <option value="">Select recipient…</option>
            {recipients.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Subject">
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" />
        </Field>
        <Field label="Message">
          <Textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your message…" />
        </Field>
      </div>
    </Modal>
  )
}
