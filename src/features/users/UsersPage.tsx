import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import {
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiChevronUp,
  FiEdit2,
  FiPlus,
  FiSearch,
  FiTrash2,
  FiUserX,
  FiUsers
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { Avatar } from '@/components/ui/Avatar'
import { RoleBadge, StatusBadge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Loader'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { UserFormModal } from './UserFormModal'
import { useDebounced } from '@/lib/useDebounced'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { toast } from '@/stores/toast-store'
import type { Paginated, Role, UserDTO, UserStatus } from '@shared/types/models'
import type { UserListQuery } from '@shared/types/api'

type SortKey = NonNullable<UserListQuery['sortBy']>

const PAGE_SIZE = 50

export default function UsersPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounced(search, 300)
  const [role, setRole] = useState<Role | 'ALL'>('ALL')
  const [status, setStatus] = useState<UserStatus | 'ALL'>('ALL')
  const [sortBy, setSortBy] = useState<SortKey>('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  const [data, setData] = useState<Paginated<UserDTO> | null>(null)
  const [loading, setLoading] = useState(true)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<UserDTO | null>(null)
  const [deleting, setDeleting] = useState<UserDTO | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await window.titan.users.list({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        role,
        status,
        sortBy,
        sortDir
      })
      setData(res)
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch, role, status, sortBy, sortDir])

  useEffect(() => {
    void load()
  }, [load])

  // Reset to first page when filters change.
  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, role, status, sortBy, sortDir])

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortBy(key)
      setSortDir('asc')
    }
  }

  const rows = data?.rows ?? []
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  // Virtualized rows
  const scrollRef = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 64,
    overscan: 12
  })

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (u: UserDTO) => {
    setEditing(u)
    setFormOpen(true)
  }
  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await window.titan.users.remove(deleting.id)
      toast.success('User deleted', deleting.name)
      void load()
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined)
    }
  }

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle={data ? `${data.total} members across the platform` : 'Manage platform members'}
        icon={<FiUsers />}
        actions={
          <Button onClick={openCreate}>
            <FiPlus /> Add user
          </Button>
        }
      />

      <GlassPanel className="overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-surface-border/50 p-4">
          <div className="relative min-w-[220px] flex-1">
            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
            <Input
              placeholder="Search name, email, department…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={role} onChange={(e) => setRole(e.target.value as Role | 'ALL')} className="w-40">
            <option value="ALL">All roles</option>
            <option value="ADMIN">Admin</option>
            <option value="MODERATOR">Moderator</option>
            <option value="MANAGER">Manager</option>
            <option value="USER">User</option>
          </Select>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as UserStatus | 'ALL')}
            className="w-40"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="SUSPENDED">Suspended</option>
          </Select>
        </div>

        {/* Header row */}
        <div className="grid grid-cols-[1.6fr_1fr_0.9fr_1fr_0.6fr] items-center gap-4 border-b border-surface-border/50 px-5 py-3 text-xs font-medium uppercase tracking-wide text-content-muted">
          <SortHeader label="User" k="name" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
          <SortHeader label="Role" k="role" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
          <SortHeader label="Status" k="email" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} sortable={false} />
          <SortHeader label="Joined" k="createdAt" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
          <span className="text-right">Actions</span>
        </div>

        {/* Virtualized body */}
        <div ref={scrollRef} className="relative h-[calc(100vh-22rem)] min-h-[320px] overflow-y-auto">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-surface-base/40 backdrop-blur-sm">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          {!loading && rows.length === 0 ? (
            <EmptyState
              icon={<FiUserX />}
              title="No users found"
              message="Try adjusting your search or filters."
              action={
                <Button variant="secondary" onClick={openCreate}>
                  <FiPlus /> Add the first user
                </Button>
              }
            />
          ) : (
            <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
              {virtualizer.getVirtualItems().map((vi) => {
                const u = rows[vi.index]
                return (
                  <div
                    key={u.id}
                    className="absolute left-0 top-0 grid w-full grid-cols-[1.6fr_1fr_0.9fr_1fr_0.6fr] items-center gap-4 border-b border-surface-border/30 px-5 transition-colors hover:bg-surface-overlay/40"
                    style={{ height: vi.size, transform: `translateY(${vi.start}px)` }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={u.name} color={u.avatarColor} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-content-primary">{u.name}</p>
                        <p className="truncate text-xs text-content-muted">{u.email}</p>
                      </div>
                    </div>
                    <div>
                      <RoleBadge role={u.role} />
                    </div>
                    <div>
                      <StatusBadge status={u.status} />
                    </div>
                    <div className="text-sm text-content-secondary">{formatDate(u.createdAt)}</div>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(u)} aria-label="Edit">
                        <FiEdit2 />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleting(u)}
                        aria-label="Delete"
                        className="hover:text-titan-rose"
                      >
                        <FiTrash2 />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-surface-border/50 px-5 py-3 text-sm text-content-muted">
          <span>
            Page {page} of {totalPages} · {data?.total ?? 0} total
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <FiChevronLeft /> Prev
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next <FiChevronRight />
            </Button>
          </div>
        </div>
      </GlassPanel>

      <UserFormModal open={formOpen} onClose={() => setFormOpen(false)} editing={editing} onSaved={load} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete user"
        message={`Permanently delete ${deleting?.name}? This cannot be undone.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}

function SortHeader({
  label,
  k,
  sortBy,
  sortDir,
  onSort,
  sortable = true
}: {
  label: string
  k: SortKey
  sortBy: SortKey
  sortDir: 'asc' | 'desc'
  onSort: (k: SortKey) => void
  sortable?: boolean
}) {
  const active = sortBy === k
  const content = useMemo(
    () => (
      <span className={cn('flex items-center gap-1', active && 'text-content-primary')}>
        {label}
        {sortable && active && (sortDir === 'asc' ? <FiChevronUp /> : <FiChevronDown />)}
      </span>
    ),
    [active, label, sortDir, sortable]
  )
  if (!sortable) return content
  return (
    <button onClick={() => onSort(k)} className="text-left transition-colors hover:text-content-primary">
      {content}
    </button>
  )
}
