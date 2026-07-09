import type { IconType } from 'react-icons'
import {
  FiActivity,
  FiBell,
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiCpu,
  FiDollarSign,
  FiFileText,
  FiFolder,
  FiGrid,
  FiHardDrive,
  FiList,
  FiMessageSquare,
  FiSettings,
  FiUsers
} from 'react-icons/fi'
import type { Role } from '@shared/types/models'

export interface NavItem {
  label: string
  path: string
  icon: IconType
  /** Roles allowed to see this item. Empty = everyone. */
  roles?: Role[]
  children?: NavChild[]
  badgeKey?: 'notifications' | 'messages'
}

export interface NavChild {
  label: string
  path: string
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: FiGrid },
  { label: 'Analytics', path: '/analytics', icon: FiActivity },
  {
    label: 'Users',
    path: '/users',
    icon: FiUsers,
    roles: ['ADMIN', 'MODERATOR', 'MANAGER']
  },
  {
    label: 'Projects',
    path: '/projects',
    icon: FiFolder,
    children: [
      { label: 'All Projects', path: '/projects' },
      { label: 'Board', path: '/tasks' }
    ]
  },
  { label: 'Tasks', path: '/tasks', icon: FiCheckSquare },
  {
    label: 'CRM',
    path: '/crm',
    icon: FiBriefcase,
    children: [
      { label: 'Leads', path: '/crm' },
      { label: 'Pipeline', path: '/crm/pipeline' }
    ]
  },
  { label: 'Messages', path: '/messages', icon: FiMessageSquare, badgeKey: 'messages' },
  { label: 'Notifications', path: '/notifications', icon: FiBell, badgeKey: 'notifications' },
  { label: 'Calendar', path: '/calendar', icon: FiCalendar },
  { label: 'Finance', path: '/finance', icon: FiDollarSign, roles: ['ADMIN', 'MANAGER'] },
  { label: 'AI Center', path: '/ai', icon: FiCpu },
  { label: 'Reports', path: '/reports', icon: FiFileText },
  { label: 'Logs', path: '/logs', icon: FiList, roles: ['ADMIN', 'MODERATOR'] },
  { label: 'File Manager', path: '/files', icon: FiHardDrive },
  { label: 'System', path: '/system', icon: FiActivity },
  { label: 'Settings', path: '/settings', icon: FiSettings }
]

export function visibleNavItems(role: Role | undefined): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || (role && item.roles.includes(role)))
}
