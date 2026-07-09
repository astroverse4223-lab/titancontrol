// Domain types shared across main, preload, and renderer.
// These mirror the Prisma schema but keep the renderer decoupled from the
// Prisma client. Dates cross the IPC boundary as ISO strings.

export type Role = 'ADMIN' | 'MODERATOR' | 'MANAGER' | 'USER'
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
export type ProjectStatus = 'PENDING' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED'
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type TaskStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE'
export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CUSTOMER' | 'LOST'
export type DealStage = 'PROSPECT' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST'
export type NotificationLevel = 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR'
export type TxType = 'INCOME' | 'EXPENSE'
export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR'

export interface UserDTO {
  id: string
  email: string
  name: string
  role: Role
  status: UserStatus
  avatarColor: string
  department: string | null
  phone: string | null
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ProjectDTO {
  id: string
  name: string
  description: string
  status: ProjectStatus
  priority: Priority
  progress: number
  budget: number
  color: string
  startDate: string
  deadline: string | null
  createdAt: string
  updatedAt: string
  ownerId: string
  owner?: Pick<UserDTO, 'id' | 'name' | 'avatarColor'>
  memberCount?: number
  taskCount?: number
}

export interface TaskDTO {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: Priority
  order: number
  tags: string[]
  notes: string
  dueDate: string | null
  createdAt: string
  updatedAt: string
  projectId: string | null
  assigneeId: string | null
  assignee?: Pick<UserDTO, 'id' | 'name' | 'avatarColor'> | null
}

export interface LeadDTO {
  id: string
  name: string
  company: string
  email: string
  phone: string
  source: string
  status: LeadStatus
  value: number
  createdAt: string
  updatedAt: string
  ownerId: string | null
  dealCount?: number
}

export interface DealDTO {
  id: string
  title: string
  amount: number
  stage: DealStage
  closeDate: string | null
  createdAt: string
  leadId: string
  ownerId: string | null
  leadName?: string
}

export interface ContactDTO {
  id: string
  name: string
  email: string
  phone: string
  position: string
  createdAt: string
  leadId: string
}

export interface CrmNoteDTO {
  id: string
  body: string
  createdAt: string
  leadId: string
}

export interface MessageDTO {
  id: string
  subject: string
  body: string
  read: boolean
  starred: boolean
  createdAt: string
  senderId: string
  recipientId: string
  sender?: Pick<UserDTO, 'id' | 'name' | 'avatarColor'>
  recipient?: Pick<UserDTO, 'id' | 'name' | 'avatarColor'>
}

export interface NotificationDTO {
  id: string
  title: string
  body: string
  level: NotificationLevel
  read: boolean
  createdAt: string
  userId: string
}

export interface CalendarEventDTO {
  id: string
  title: string
  description: string
  location: string
  color: string
  allDay: boolean
  start: string
  end: string
  reminder: number | null
  userId: string
}

export interface TransactionDTO {
  id: string
  label: string
  type: TxType
  category: string
  amount: number
  date: string
  notes: string
}

export interface BudgetDTO {
  id: string
  category: string
  limit: number
  period: string
}

export interface FileEntryDTO {
  id: string
  name: string
  path: string
  category: string
  mimeType: string
  size: number
  starred: boolean
  createdAt: string
}

export interface SystemLogDTO {
  id: string
  level: LogLevel
  source: string
  message: string
  meta: string
  createdAt: string
}

export interface ActivityLogDTO {
  id: string
  action: string
  entity: string
  detail: string
  createdAt: string
  userId: string | null
  user?: Pick<UserDTO, 'id' | 'name' | 'avatarColor'> | null
}

export interface AiConversationDTO {
  id: string
  title: string
  provider: string
  model: string
  createdAt: string
  updatedAt: string
  messages?: AiMessageDTO[]
}

export interface AiMessageDTO {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: string
  conversationId: string
}

export interface PromptTemplateDTO {
  id: string
  title: string
  body: string
  category: string
}

// ───────────────────────────── Pagination ─────────────────────────────

export interface Paginated<T> {
  rows: T[]
  total: number
  page: number
  pageSize: number
}

// ───────────────────────────── System metrics ─────────────────────────────

export interface SystemMetrics {
  timestamp: number
  cpu: {
    load: number // 0-100
    cores: number
    speedGHz: number
    perCore: number[]
    brand: string
  }
  memory: {
    total: number
    used: number
    free: number
    usedPercent: number
  }
  disk: {
    total: number
    used: number
    usedPercent: number
    readPerSec: number
    writePerSec: number
  }
  network: {
    rxSec: number
    txSec: number
    iface: string
  }
  uptimeSec: number
  os: {
    platform: string
    distro: string
    hostname: string
    arch: string
  }
}

export interface ProcessInfo {
  pid: number
  name: string
  cpu: number
  memPercent: number
}

// ───────────────────────────── Dashboard ─────────────────────────────

export interface DashboardStats {
  totalUsers: number
  activeUsers: number
  revenue: number
  revenueChange: number
  projects: number
  tasks: number
  messages: number
  cpuUsage: number
  memoryUsage: number
}

export interface SeriesPoint {
  label: string
  value: number
}

export interface DashboardCharts {
  revenue: SeriesPoint[]
  userGrowth: SeriesPoint[]
  performance: SeriesPoint[]
  taskDistribution: SeriesPoint[]
  activity: SeriesPoint[]
}

// ───────────────────────────── Auth ─────────────────────────────

export interface AuthSession {
  user: UserDTO
  token: string
}
