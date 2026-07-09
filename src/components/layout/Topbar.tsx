import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { FiBell, FiCheck, FiLogOut, FiMoon, FiSearch, FiSun } from 'react-icons/fi'
import { useThemeStore } from '@/stores/theme-store'
import { useAuthStore } from '@/stores/auth-store'
import { Avatar } from '@/components/ui/Avatar'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { timeAgo } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { NotificationDTO } from '@shared/types/models'

const LEVEL_DOT: Record<NotificationDTO['level'], string> = {
  INFO: 'bg-titan-blue',
  SUCCESS: 'bg-titan-emerald',
  WARNING: 'bg-titan-amber',
  ERROR: 'bg-titan-rose'
}

export function Topbar() {
  const theme = useThemeStore((s) => s.theme)
  const toggleTheme = useThemeStore((s) => s.toggle)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  const [openMenu, setOpenMenu] = useState<'none' | 'notifications' | 'user'>('none')
  const [notifications, setNotifications] = useState<NotificationDTO[]>([])
  const [unread, setUnread] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)

  const refresh = () => {
    window.titan.notifications.list(8).then(setNotifications).catch(() => {})
    window.titan.notifications.unreadCount().then(setUnread).catch(() => {})
  }

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, 15000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpenMenu('none')
    }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [])

  const markAll = async () => {
    await window.titan.notifications.markAllRead()
    refresh()
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-4 border-b border-surface-border/50 bg-surface-base/30 px-6 backdrop-blur-xl">
      <div className="relative flex-1 max-w-md">
        <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
        <input
          placeholder="Search…"
          onKeyDown={(e) => {
            const v = (e.target as HTMLInputElement).value.trim().toLowerCase()
            if (e.key === 'Enter' && v) navigate(`/${v.replace(/\s/g, '')}`)
          }}
          className="h-10 w-full rounded-xl border border-surface-border/60 bg-surface-base/50 pl-10 pr-4 text-sm text-content-primary placeholder:text-content-muted ring-focus focus:border-titan-cyan/60"
        />
      </div>

      <div ref={rootRef} className="flex items-center gap-1.5">
        <IconButton onClick={toggleTheme} label="Toggle theme">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {theme === 'dark' ? <FiSun /> : <FiMoon />}
            </motion.span>
          </AnimatePresence>
        </IconButton>

        <div className="relative">
          <IconButton
            onClick={() => setOpenMenu((m) => (m === 'notifications' ? 'none' : 'notifications'))}
            label="Notifications"
          >
            <FiBell />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-titan-rose px-1 text-[9px] font-bold text-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </IconButton>

          <AnimatePresence>
            {openMenu === 'notifications' && (
              <Dropdown>
                <div className="flex items-center justify-between border-b border-surface-border/60 px-4 py-3">
                  <span className="font-display text-sm font-semibold text-content-primary">
                    Notifications
                  </span>
                  <button
                    onClick={markAll}
                    className="flex items-center gap-1 text-xs text-titan-cyan hover:underline"
                  >
                    <FiCheck /> Mark all read
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-content-muted">All caught up.</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={async () => {
                          await window.titan.notifications.markRead(n.id)
                          refresh()
                        }}
                        className={cn(
                          'flex w-full gap-3 border-b border-surface-border/40 px-4 py-3 text-left transition-colors hover:bg-surface-overlay/60',
                          !n.read && 'bg-surface-overlay/30'
                        )}
                      >
                        <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', LEVEL_DOT[n.level])} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-content-primary">
                            {n.title}
                          </span>
                          <span className="block truncate text-xs text-content-muted">{n.body}</span>
                          <span className="text-[10px] text-content-muted">{timeAgo(n.createdAt)}</span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </Dropdown>
            )}
          </AnimatePresence>
        </div>

        <div className="relative ml-1">
          <button
            onClick={() => setOpenMenu((m) => (m === 'user' ? 'none' : 'user'))}
            className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2.5 transition-colors hover:bg-surface-overlay/60"
          >
            {user && <Avatar name={user.name} color={user.avatarColor} size="sm" />}
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold leading-tight text-content-primary">{user?.name}</p>
              <p className="text-[10px] text-content-muted">{user?.role}</p>
            </div>
          </button>

          <AnimatePresence>
            {openMenu === 'user' && (
              <Dropdown>
                <div className="border-b border-surface-border/60 px-4 py-3">
                  <p className="text-sm font-semibold text-content-primary">{user?.name}</p>
                  <p className="text-xs text-content-muted">{user?.email}</p>
                </div>
                <button
                  onClick={() => {
                    setOpenMenu('none')
                    navigate('/settings')
                  }}
                  className="block w-full px-4 py-2.5 text-left text-sm text-content-secondary hover:bg-surface-overlay/60"
                >
                  Settings
                </button>
                <button
                  onClick={() => logout()}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-titan-rose hover:bg-titan-rose/10"
                >
                  <FiLogOut /> Sign out
                </button>
              </Dropdown>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}

function IconButton({
  children,
  onClick,
  label
}: {
  children: React.ReactNode
  onClick: () => void
  label: string
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="relative flex h-10 w-10 items-center justify-center rounded-xl text-content-secondary transition-colors hover:bg-surface-overlay/60 hover:text-content-primary"
    >
      {children}
    </button>
  )
}

function Dropdown({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className="absolute right-0 top-12 z-50 w-80 origin-top-right"
    >
      <GlassPanel strong className="overflow-hidden">
        {children}
      </GlassPanel>
    </motion.div>
  )
}
