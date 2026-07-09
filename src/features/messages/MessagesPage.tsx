import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FiInbox, FiMessageSquare, FiSend, FiStar, FiTrash2 } from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Loader'
import { Modal } from '@/components/ui/Modal'
import { ComposeModal } from './ComposeModal'
import { timeAgo, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { toast } from '@/stores/toast-store'
import type { MessageDTO, UserDTO } from '@shared/types/models'
import type { MessageBox } from '@shared/types/api'

type UserOption = Pick<UserDTO, 'id' | 'name' | 'avatarColor'>

export default function MessagesPage() {
  const [box, setBox] = useState<MessageBox>('inbox')
  const [messages, setMessages] = useState<MessageDTO[]>([])
  const [users, setUsers] = useState<UserOption[]>([])
  const [loading, setLoading] = useState(true)
  const [compose, setCompose] = useState(false)
  const [active, setActive] = useState<MessageDTO | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setMessages(await window.titan.messages.list(box))
    } finally {
      setLoading(false)
    }
  }, [box])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    void window.titan.users.options().then(setUsers)
  }, [])

  const openMessage = async (m: MessageDTO) => {
    setActive(m)
    if (!m.read && box === 'inbox') {
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, read: true } : x)))
      await window.titan.messages.markRead(m.id).catch(() => undefined)
    }
  }

  const toggleStar = async (m: MessageDTO, e?: React.MouseEvent) => {
    e?.stopPropagation()
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, starred: !x.starred } : x)))
    await window.titan.messages.toggleStar(m.id).catch(() => undefined)
  }

  const remove = async (m: MessageDTO) => {
    try {
      await window.titan.messages.remove(m.id)
      setMessages((prev) => prev.filter((x) => x.id !== m.id))
      setActive(null)
      toast.success('Message deleted')
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined)
    }
  }

  const person = (m: MessageDTO) => (box === 'inbox' ? m.sender : m.recipient)

  return (
    <div>
      <PageHeader
        title="Messages"
        subtitle="Internal messaging and inbox"
        icon={<FiMessageSquare />}
        actions={
          <Button onClick={() => setCompose(true)} disabled={users.length === 0}>
            <FiSend /> Compose
          </Button>
        }
      />

      <div className="mb-5 inline-flex rounded-xl border border-surface-border/60 bg-surface-base/40 p-1">
        {(['inbox', 'sent'] as MessageBox[]).map((b) => (
          <button
            key={b}
            onClick={() => setBox(b)}
            className={cn(
              'flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors',
              box === b ? 'bg-titan-gradient text-white shadow-glow' : 'text-content-secondary hover:text-content-primary'
            )}
          >
            {b === 'inbox' ? <FiInbox /> : <FiSend />} {b}
          </button>
        ))}
      </div>

      <GlassPanel className="overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner className="h-7 w-7" />
          </div>
        ) : messages.length === 0 ? (
          <EmptyState
            icon={<FiInbox />}
            title={box === 'inbox' ? 'Inbox empty' : 'Nothing sent'}
            message={box === 'inbox' ? 'Messages you receive will appear here.' : 'Messages you send will appear here.'}
          />
        ) : (
          <div className="divide-y divide-surface-border/30">
            <AnimatePresence initial={false}>
              {messages.map((m) => {
                const p = person(m)
                return (
                  <motion.button
                    key={m.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => void openMessage(m)}
                    className={cn(
                      'flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-surface-overlay/40',
                      !m.read && box === 'inbox' && 'bg-surface-overlay/20'
                    )}
                  >
                    <span
                      onClick={(e) => void toggleStar(m, e)}
                      className={cn('shrink-0 transition-colors', m.starred ? 'text-titan-amber' : 'text-content-muted hover:text-titan-amber')}
                      role="button"
                      aria-label="Star"
                    >
                      <FiStar fill={m.starred ? 'currentColor' : 'none'} />
                    </span>
                    {p && <Avatar name={p.name} color={p.avatarColor} size="md" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={cn('truncate text-sm', !m.read && box === 'inbox' ? 'font-semibold text-content-primary' : 'text-content-secondary')}>
                          {p?.name ?? 'Unknown'}
                        </span>
                        {m.subject && <span className="truncate text-sm text-content-primary">· {m.subject}</span>}
                      </div>
                      <p className="truncate text-xs text-content-muted">{m.body}</p>
                    </div>
                    <span className="shrink-0 text-xs text-content-muted">{timeAgo(m.createdAt)}</span>
                    {!m.read && box === 'inbox' && <span className="h-2 w-2 shrink-0 rounded-full bg-titan-cyan" />}
                  </motion.button>
                )
              })}
            </AnimatePresence>
          </div>
        )}
      </GlassPanel>

      {/* Reading pane */}
      <Modal
        open={!!active}
        onClose={() => setActive(null)}
        title={active?.subject || '(No subject)'}
        description={active ? `${box === 'inbox' ? 'From' : 'To'} ${person(active)?.name ?? 'Unknown'} · ${formatDateTime(active.createdAt)}` : ''}
        footer={
          active && (
            <>
              <Button variant="ghost" onClick={() => void toggleStar(active)}>
                <FiStar fill={active.starred ? 'currentColor' : 'none'} /> {active.starred ? 'Unstar' : 'Star'}
              </Button>
              <Button variant="danger" onClick={() => void remove(active)}>
                <FiTrash2 /> Delete
              </Button>
            </>
          )
        }
      >
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-content-secondary">{active?.body}</p>
      </Modal>

      <ComposeModal open={compose} onClose={() => setCompose(false)} recipients={users} onSent={load} />
    </div>
  )
}
