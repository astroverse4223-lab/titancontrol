// The typed surface exposed to the renderer via contextBridge as `window.titan`.
// Every method maps to a validated IPC handler in the main process.

import type {
  ActivityLogDTO,
  AuthSession,
  AiConversationDTO,
  AiMessageDTO,
  BudgetDTO,
  CalendarEventDTO,
  CrmNoteDTO,
  DashboardCharts,
  DashboardStats,
  DealDTO,
  DealStage,
  FileEntryDTO,
  LeadDTO,
  LeadStatus,
  LogLevel,
  MessageDTO,
  NotificationDTO,
  Paginated,
  Priority,
  ProcessInfo,
  ProjectDTO,
  ProjectStatus,
  PromptTemplateDTO,
  Role,
  SeriesPoint,
  SystemLogDTO,
  SystemMetrics,
  TaskDTO,
  TaskStatus,
  TransactionDTO,
  TxType,
  UserDTO,
  UserStatus
} from './models'

export interface AppInfo {
  name: string
  version: string
  electron: string
  chrome: string
  node: string
  platform: string
}

export interface LoginInput {
  email: string
  password: string
  remember: boolean
}

export interface RegisterInput {
  name: string
  email: string
  password: string
}

export interface UserListQuery {
  page: number
  pageSize: number
  search?: string
  role?: Role | 'ALL'
  status?: UserStatus | 'ALL'
  sortBy?: 'name' | 'email' | 'role' | 'createdAt' | 'lastLoginAt'
  sortDir?: 'asc' | 'desc'
}

export interface UserCreateInput {
  name: string
  email: string
  password: string
  role: Role
  status: UserStatus
  department?: string
  phone?: string
}

export interface UserUpdateInput {
  id: string
  name?: string
  email?: string
  password?: string
  role?: Role
  status?: UserStatus
  department?: string
  phone?: string
}

export interface UserStatsSummary {
  total: number
  active: number
  byRole: Record<Role, number>
}

export interface WindowState {
  maximized: boolean
}

// ───────────────────────────── Projects ─────────────────────────────

export interface ProjectListQuery {
  search?: string
  status?: ProjectStatus | 'ALL'
  priority?: Priority | 'ALL'
}

export interface ProjectCreateInput {
  name: string
  description?: string
  status?: ProjectStatus
  priority?: Priority
  progress?: number
  budget?: number
  color?: string
  deadline?: string | null
  ownerId?: string
}

export interface ProjectUpdateInput {
  id: string
  name?: string
  description?: string
  status?: ProjectStatus
  priority?: Priority
  progress?: number
  budget?: number
  color?: string
  deadline?: string | null
}

export interface ProjectStatsSummary {
  total: number
  byStatus: Record<ProjectStatus, number>
  avgProgress: number
  totalBudget: number
}

// ───────────────────────────── Tasks ─────────────────────────────

export interface TaskCreateInput {
  title: string
  description?: string
  status?: TaskStatus
  priority?: Priority
  tags?: string[]
  notes?: string
  dueDate?: string | null
  projectId?: string | null
  assigneeId?: string | null
}

export interface TaskUpdateInput {
  id: string
  title?: string
  description?: string
  status?: TaskStatus
  priority?: Priority
  tags?: string[]
  notes?: string
  dueDate?: string | null
  projectId?: string | null
  assigneeId?: string | null
}

export interface TaskMoveInput {
  id: string
  status: TaskStatus
  order: number
}

// ───────────────────────────── CRM ─────────────────────────────

export interface LeadCreateInput {
  name: string
  company?: string
  email?: string
  phone?: string
  source?: string
  status?: LeadStatus
  value?: number
}

export interface LeadUpdateInput {
  id: string
  name?: string
  company?: string
  email?: string
  phone?: string
  source?: string
  status?: LeadStatus
  value?: number
}

export interface DealCreateInput {
  title: string
  amount?: number
  stage?: DealStage
  closeDate?: string | null
  leadId: string
}

export interface DealUpdateInput {
  id: string
  title?: string
  amount?: number
  stage?: DealStage
  closeDate?: string | null
}

export interface CrmStatsSummary {
  totalLeads: number
  byStatus: Record<LeadStatus, number>
  pipelineValue: number
  wonValue: number
}

// ───────────────────────────── Finance ─────────────────────────────

export interface TransactionListQuery {
  type?: TxType | 'ALL'
  category?: string
  search?: string
}

export interface TransactionCreateInput {
  label: string
  type: TxType
  category?: string
  amount: number
  date?: string
  notes?: string
}

export interface TransactionUpdateInput {
  id: string
  label?: string
  type?: TxType
  category?: string
  amount?: number
  date?: string
  notes?: string
}

export interface BudgetInput {
  category: string
  limit: number
  period?: string
}

export interface FinanceSummary {
  income: number
  expense: number
  net: number
  byCategory: SeriesPoint[]
  monthly: { label: string; income: number; expense: number }[]
}

// ───────────────────────────── AI Center ─────────────────────────────

export type AiProviderId = 'ollama' | 'claude' | 'openai'

export interface AiProviderInfo {
  id: AiProviderId
  label: string
  available: boolean
  models: string[]
  detail: string
}

export interface AiSendInput {
  conversationId?: string
  provider: AiProviderId
  model: string
  content: string
}

export interface AiSendResult {
  conversation: AiConversationDTO
  message: AiMessageDTO
}

// ───────────────────────────── Reports ─────────────────────────────

export type ReportKind = 'summary' | 'users' | 'transactions' | 'projects' | 'backup'

export interface ReportResult {
  message: string
  path?: string
}

// ───────────────────────────── Analytics ─────────────────────────────

export interface AnalyticsKpis {
  totalUsers: number
  activeProjects: number
  completedTasks: number
  pipelineValue: number
  netProfit: number
  totalFiles: number
}

export interface AnalyticsData {
  kpis: AnalyticsKpis
  projectStatus: SeriesPoint[]
  taskStatus: SeriesPoint[]
  taskPriority: SeriesPoint[]
  leadFunnel: SeriesPoint[]
  userGrowth: SeriesPoint[]
  revenue: SeriesPoint[]
  expense: SeriesPoint[]
  categorySpend: SeriesPoint[]
}

// ───────────────────────────── Messages ─────────────────────────────

export type MessageBox = 'inbox' | 'sent'

export interface MessageSendInput {
  recipientId: string
  subject?: string
  body: string
}

// ───────────────────────────── Calendar ─────────────────────────────

export interface CalendarEventCreateInput {
  title: string
  description?: string
  location?: string
  color?: string
  allDay?: boolean
  start: string
  end: string
  reminder?: number | null
}

export interface CalendarEventUpdateInput {
  id: string
  title?: string
  description?: string
  location?: string
  color?: string
  allDay?: boolean
  start?: string
  end?: string
  reminder?: number | null
}

// ───────────────────────────── Logs ─────────────────────────────

export interface LogQuery {
  level?: LogLevel | 'ALL'
  source?: string
  search?: string
  limit?: number
}

// ───────────────────────────── File Manager ─────────────────────────────

export interface FileListQuery {
  category?: string
  search?: string
  starred?: boolean
}

export interface FileImportResult {
  imported: number
  files: FileEntryDTO[]
}

export interface FileVaultInfo {
  path: string
  count: number
  totalSize: number
}

export interface TitanApi {
  app: {
    getInfo: () => Promise<AppInfo>
  }
  window: {
    minimize: () => Promise<void>
    toggleMaximize: () => Promise<void>
    close: () => Promise<void>
    isMaximized: () => Promise<boolean>
    onStateChange: (cb: (state: WindowState) => void) => () => void
  }
  auth: {
    register: (input: RegisterInput) => Promise<AuthSession>
    login: (input: LoginInput) => Promise<AuthSession>
    logout: () => Promise<void>
    current: () => Promise<AuthSession | null>
  }
  users: {
    list: (query: UserListQuery) => Promise<Paginated<UserDTO>>
    get: (id: string) => Promise<UserDTO | null>
    create: (input: UserCreateInput) => Promise<UserDTO>
    update: (input: UserUpdateInput) => Promise<UserDTO>
    remove: (id: string) => Promise<{ id: string }>
    stats: () => Promise<UserStatsSummary>
    options: () => Promise<Pick<UserDTO, 'id' | 'name' | 'avatarColor'>[]>
  }
  dashboard: {
    stats: () => Promise<DashboardStats>
    charts: () => Promise<DashboardCharts>
    activity: (limit?: number) => Promise<ActivityLogDTO[]>
    runQuickAction: (
      action: 'backup' | 'export' | 'report'
    ) => Promise<{ message: string; path?: string }>
  }
  notifications: {
    list: (limit?: number) => Promise<NotificationDTO[]>
    unreadCount: () => Promise<number>
    markRead: (id: string) => Promise<void>
    markAllRead: () => Promise<void>
    create: (input: {
      title: string
      body?: string
      level?: NotificationDTO['level']
    }) => Promise<NotificationDTO>
  }
  system: {
    snapshot: () => Promise<SystemMetrics>
    processes: () => Promise<ProcessInfo[]>
    start: () => Promise<void>
    stop: () => Promise<void>
    onMetrics: (cb: (m: SystemMetrics) => void) => () => void
  }
  settings: {
    all: () => Promise<Record<string, string>>
    get: (key: string) => Promise<string | null>
    set: (key: string, value: string) => Promise<void>
  }
  projects: {
    list: (query?: ProjectListQuery) => Promise<ProjectDTO[]>
    get: (id: string) => Promise<ProjectDTO | null>
    create: (input: ProjectCreateInput) => Promise<ProjectDTO>
    update: (input: ProjectUpdateInput) => Promise<ProjectDTO>
    remove: (id: string) => Promise<{ id: string }>
    stats: () => Promise<ProjectStatsSummary>
  }
  tasks: {
    board: (projectId?: string) => Promise<TaskDTO[]>
    create: (input: TaskCreateInput) => Promise<TaskDTO>
    update: (input: TaskUpdateInput) => Promise<TaskDTO>
    move: (input: TaskMoveInput) => Promise<TaskDTO>
    remove: (id: string) => Promise<{ id: string }>
  }
  crm: {
    listLeads: () => Promise<LeadDTO[]>
    createLead: (input: LeadCreateInput) => Promise<LeadDTO>
    updateLead: (input: LeadUpdateInput) => Promise<LeadDTO>
    removeLead: (id: string) => Promise<{ id: string }>
    listDeals: () => Promise<DealDTO[]>
    createDeal: (input: DealCreateInput) => Promise<DealDTO>
    updateDeal: (input: DealUpdateInput) => Promise<DealDTO>
    removeDeal: (id: string) => Promise<{ id: string }>
    notes: (leadId: string) => Promise<CrmNoteDTO[]>
    addNote: (leadId: string, body: string) => Promise<CrmNoteDTO>
    stats: () => Promise<CrmStatsSummary>
  }
  finance: {
    listTransactions: (query?: TransactionListQuery) => Promise<TransactionDTO[]>
    createTransaction: (input: TransactionCreateInput) => Promise<TransactionDTO>
    updateTransaction: (input: TransactionUpdateInput) => Promise<TransactionDTO>
    removeTransaction: (id: string) => Promise<{ id: string }>
    listBudgets: () => Promise<BudgetDTO[]>
    saveBudget: (input: BudgetInput) => Promise<BudgetDTO>
    removeBudget: (id: string) => Promise<{ id: string }>
    summary: () => Promise<FinanceSummary>
  }
  ai: {
    providers: () => Promise<AiProviderInfo[]>
    conversations: () => Promise<AiConversationDTO[]>
    conversation: (id: string) => Promise<AiConversationDTO | null>
    createConversation: (title?: string) => Promise<AiConversationDTO>
    removeConversation: (id: string) => Promise<{ id: string }>
    send: (input: AiSendInput) => Promise<AiSendResult>
    templates: () => Promise<PromptTemplateDTO[]>
  }
  reports: {
    generate: (kind: ReportKind) => Promise<ReportResult>
    openFolder: () => Promise<void>
  }
  analytics: {
    overview: () => Promise<AnalyticsData>
  }
  messages: {
    list: (box: MessageBox) => Promise<MessageDTO[]>
    get: (id: string) => Promise<MessageDTO | null>
    send: (input: MessageSendInput) => Promise<MessageDTO>
    markRead: (id: string) => Promise<void>
    toggleStar: (id: string) => Promise<MessageDTO>
    remove: (id: string) => Promise<{ id: string }>
    unreadCount: () => Promise<number>
  }
  calendar: {
    list: () => Promise<CalendarEventDTO[]>
    create: (input: CalendarEventCreateInput) => Promise<CalendarEventDTO>
    update: (input: CalendarEventUpdateInput) => Promise<CalendarEventDTO>
    remove: (id: string) => Promise<{ id: string }>
  }
  logs: {
    system: (query?: LogQuery) => Promise<SystemLogDTO[]>
    activity: (limit?: number) => Promise<ActivityLogDTO[]>
    clear: () => Promise<{ cleared: number }>
  }
  files: {
    list: (query?: FileListQuery) => Promise<FileEntryDTO[]>
    vault: () => Promise<FileVaultInfo>
    import: () => Promise<FileImportResult>
    toggleStar: (id: string) => Promise<FileEntryDTO>
    remove: (id: string, deleteFile: boolean) => Promise<{ id: string }>
    open: (id: string) => Promise<void>
    reveal: (id: string) => Promise<void>
    setVault: () => Promise<FileVaultInfo | null>
  }
}

declare global {
  interface Window {
    titan: TitanApi
  }
}
