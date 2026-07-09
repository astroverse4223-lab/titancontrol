import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FiCalendar, FiCheckSquare, FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { PriorityBadge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { Spinner } from '@/components/ui/Loader'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { TaskFormModal } from './TaskFormModal'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { toast } from '@/stores/toast-store'
import type { ProjectDTO, TaskDTO, TaskStatus, UserDTO } from '@shared/types/models'

type UserOption = Pick<UserDTO, 'id' | 'name' | 'avatarColor'>

const COLUMNS: { status: TaskStatus; label: string; accent: string }[] = [
  { status: 'BACKLOG', label: 'Backlog', accent: 'bg-content-muted' },
  { status: 'TODO', label: 'To do', accent: 'bg-titan-blue' },
  { status: 'IN_PROGRESS', label: 'In progress', accent: 'bg-titan-cyan' },
  { status: 'REVIEW', label: 'Review', accent: 'bg-titan-violet' },
  { status: 'DONE', label: 'Done', accent: 'bg-titan-emerald' }
]

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskDTO[]>([])
  const [users, setUsers] = useState<UserOption[]>([])
  const [projects, setProjects] = useState<ProjectDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<TaskDTO | null>(null)
  const [createStatus, setCreateStatus] = useState<TaskStatus>('TODO')
  const [deleting, setDeleting] = useState<TaskDTO | null>(null)

  const loadBoard = useCallback(async () => {
    setTasks(await window.titan.tasks.board())
  }, [])

  useEffect(() => {
    void (async () => {
      setLoading(true)
      try {
        const [board, u, p] = await Promise.all([
          window.titan.tasks.board(),
          window.titan.users.options(),
          window.titan.projects.list()
        ])
        setTasks(board)
        setUsers(u)
        setProjects(p)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, TaskDTO[]> = {
      BACKLOG: [],
      TODO: [],
      IN_PROGRESS: [],
      REVIEW: [],
      DONE: []
    }
    for (const t of tasks) map[t.status].push(t)
    return map
  }, [tasks])

  const openCreate = (status: TaskStatus) => {
    setEditing(null)
    setCreateStatus(status)
    setFormOpen(true)
  }
  const openEdit = (t: TaskDTO) => {
    setEditing(t)
    setFormOpen(true)
  }

  const onDrop = async (status: TaskStatus) => {
    setDragOver(null)
    const id = dragId
    setDragId(null)
    if (!id) return
    const task = tasks.find((t) => t.id === id)
    if (!task || task.status === status) return

    const order = grouped[status].length
    // Optimistic move.
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status, order } : t)))
    try {
      await window.titan.tasks.move({ id, status, order })
    } catch (err) {
      toast.error('Move failed', err instanceof Error ? err.message : undefined)
      void loadBoard()
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await window.titan.tasks.remove(deleting.id)
      setTasks((prev) => prev.filter((t) => t.id !== deleting.id))
      toast.success('Task deleted')
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined)
    }
  }

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle="Kanban board — drag cards between columns"
        icon={<FiCheckSquare />}
        actions={
          <Button onClick={() => openCreate('TODO')}>
            <FiPlus /> New task
          </Button>
        }
      />

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map((col) => (
            <div
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(col.status)
              }}
              onDragLeave={() => setDragOver((s) => (s === col.status ? null : s))}
              onDrop={() => void onDrop(col.status)}
              className={cn(
                'flex w-[300px] shrink-0 flex-col rounded-2xl border p-3 transition-colors',
                dragOver === col.status
                  ? 'border-titan-cyan/60 bg-titan-cyan/5'
                  : 'border-surface-border/50 bg-surface-base/30'
              )}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={cn('h-2.5 w-2.5 rounded-full', col.accent)} />
                  <h3 className="text-sm font-semibold text-content-primary">{col.label}</h3>
                  <span className="rounded-full bg-surface-overlay px-2 py-0.5 text-xs text-content-muted">
                    {grouped[col.status].length}
                  </span>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openCreate(col.status)} aria-label="Add task">
                  <FiPlus />
                </Button>
              </div>

              <div className="flex min-h-[120px] flex-col gap-2.5">
                <AnimatePresence mode="popLayout">
                  {grouped[col.status].map((t) => (
                    <motion.div
                      key={t.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      draggable
                      onDragStart={() => setDragId(t.id)}
                      onDragEnd={() => setDragId(null)}
                      className={cn(
                        'group cursor-grab rounded-xl border border-surface-border/60 bg-surface-raised/70 p-3.5 shadow-sm transition-shadow hover:shadow-panel active:cursor-grabbing',
                        dragId === t.id && 'opacity-50'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium leading-snug text-content-primary">{t.title}</p>
                        <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                          <button onClick={() => openEdit(t)} className="text-content-muted hover:text-content-primary" aria-label="Edit">
                            <FiEdit2 size={14} />
                          </button>
                          <button onClick={() => setDeleting(t)} className="text-content-muted hover:text-titan-rose" aria-label="Delete">
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {t.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-content-muted">{t.description}</p>
                      )}

                      {t.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {t.tags.map((tag) => (
                            <span key={tag} className="rounded-md bg-surface-overlay px-1.5 py-0.5 text-[10px] text-content-muted">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between">
                        <PriorityBadge priority={t.priority} />
                        <div className="flex items-center gap-2">
                          {t.dueDate && (
                            <span className="flex items-center gap-1 text-[11px] text-content-muted">
                              <FiCalendar size={11} /> {formatDate(t.dueDate)}
                            </span>
                          )}
                          {t.assignee && <Avatar name={t.assignee.name} color={t.assignee.avatarColor} size="sm" />}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {grouped[col.status].length === 0 && (
                  <button
                    onClick={() => openCreate(col.status)}
                    className="rounded-xl border border-dashed border-surface-border/50 py-6 text-xs text-content-muted transition-colors hover:border-titan-cyan/50 hover:text-content-secondary"
                  >
                    Drop or add a task
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editing={editing}
        defaultStatus={createStatus}
        users={users}
        projects={projects}
        onSaved={loadBoard}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete task"
        message={`Delete "${deleting?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}
