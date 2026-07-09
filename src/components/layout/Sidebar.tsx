import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { FiChevronDown, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { NAV_ITEMS, visibleNavItems, type NavItem } from '@/app/navigation'
import { useUiStore } from '@/stores/ui-store'
import { useAuthStore } from '@/stores/auth-store'
import { cn } from '@/lib/utils'

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const toggle = useUiStore((s) => s.toggleSidebar)
  const role = useAuthStore((s) => s.user?.role)
  const [unread, setUnread] = useState(0)

  const items = visibleNavItems(role)

  useEffect(() => {
    let active = true
    const load = () =>
      window.titan.notifications.unreadCount().then((n) => active && setUnread(n)).catch(() => {})
    load()
    const id = setInterval(load, 15000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [])

  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 256 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="relative z-20 flex h-full shrink-0 flex-col border-r border-surface-border/50 bg-surface-base/40 backdrop-blur-xl"
    >
      <div className="flex h-16 items-center gap-3 px-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-titan-gradient text-lg font-bold text-white shadow-glow">
          T
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              className="overflow-hidden"
            >
              <p className="font-display text-sm font-bold leading-tight text-content-primary">TITAN</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-content-muted">Control Center</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <nav className="scrollbar-none flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {items.map((item) => (
          <SidebarItem
            key={item.path}
            item={item}
            collapsed={collapsed}
            badge={item.badgeKey === 'notifications' ? unread : undefined}
          />
        ))}
      </nav>

      <button
        onClick={toggle}
        className="m-3 flex h-9 items-center justify-center gap-2 rounded-xl border border-surface-border/60 text-content-muted transition-colors hover:border-titan-cyan/50 hover:text-titan-cyan"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <FiChevronRight /> : <FiChevronLeft />}
        {!collapsed && <span className="text-xs font-medium">Collapse</span>}
      </button>
    </motion.aside>
  )
}

function SidebarItem({
  item,
  collapsed,
  badge
}: {
  item: NavItem
  collapsed: boolean
  badge?: number
}) {
  const location = useLocation()
  const hasChildren = !!item.children?.length
  const childActive = item.children?.some((c) => location.pathname === c.path)
  const [open, setOpen] = useState<boolean>(!!childActive)
  const Icon = item.icon

  return (
    <div>
      <NavLink
        to={item.path}
        onClick={(e) => {
          if (hasChildren && !collapsed) {
            e.preventDefault()
            setOpen((v) => !v)
          }
        }}
        className={({ isActive }) =>
          cn(
            'group relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all',
            isActive || childActive
              ? 'bg-surface-overlay text-content-primary'
              : 'text-content-secondary hover:bg-surface-overlay/60 hover:text-content-primary'
          )
        }
        title={collapsed ? item.label : undefined}
        end={!hasChildren}
      >
        {({ isActive }) => (
          <>
            {(isActive || childActive) && (
              <motion.span
                layoutId="nav-indicator"
                className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-titan-gradient"
              />
            )}
            <Icon className="shrink-0 text-lg" />
            {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
            {!collapsed && badge !== undefined && badge > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-titan-rose px-1.5 text-[10px] font-bold text-white">
                {badge > 99 ? '99+' : badge}
              </span>
            )}
            {!collapsed && hasChildren && (
              <FiChevronDown className={cn('text-content-muted transition-transform', open && 'rotate-180')} />
            )}
            {collapsed && badge !== undefined && badge > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-titan-rose" />
            )}
          </>
        )}
      </NavLink>

      <AnimatePresence>
        {hasChildren && open && !collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="ml-5 mt-1 space-y-1 border-l border-surface-border/60 pl-3">
              {item.children!.map((child) => (
                <NavLink
                  key={child.path + child.label}
                  to={child.path}
                  end
                  className={({ isActive }) =>
                    cn(
                      'block rounded-lg px-3 py-2 text-[13px] transition-colors',
                      isActive
                        ? 'text-titan-cyan'
                        : 'text-content-muted hover:text-content-primary'
                    )
                  }
                >
                  {child.label}
                </NavLink>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export { NAV_ITEMS }
