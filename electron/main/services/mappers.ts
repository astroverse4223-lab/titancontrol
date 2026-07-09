import type {
  ActivityLog,
  AiConversation,
  AiMessage,
  Budget,
  CalendarEvent,
  Contact,
  CrmNote,
  Deal,
  FileEntry,
  Lead,
  Message,
  Notification,
  Project,
  PromptTemplate,
  SystemLog,
  Task,
  Transaction,
  User
} from '@prisma/client'
import type {
  ActivityLogDTO,
  AiConversationDTO,
  AiMessageDTO,
  BudgetDTO,
  CalendarEventDTO,
  ContactDTO,
  CrmNoteDTO,
  DealDTO,
  DealStage,
  FileEntryDTO,
  LeadDTO,
  LeadStatus,
  LogLevel,
  MessageDTO,
  NotificationDTO,
  Priority,
  ProjectDTO,
  ProjectStatus,
  PromptTemplateDTO,
  Role,
  SystemLogDTO,
  TaskDTO,
  TaskStatus,
  TransactionDTO,
  TxType,
  UserDTO,
  UserStatus,
  NotificationLevel
} from '@shared/types/models'

const iso = (d: Date | null): string | null => (d ? d.toISOString() : null)

type UserPick = Pick<User, 'id' | 'name' | 'avatarColor'>
const userPick = (u?: UserPick | null) =>
  u ? { id: u.id, name: u.name, avatarColor: u.avatarColor } : undefined

export function toUserDTO(u: User): UserDTO {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role as Role,
    status: u.status as UserStatus,
    avatarColor: u.avatarColor,
    department: u.department,
    phone: u.phone,
    lastLoginAt: iso(u.lastLoginAt),
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString()
  }
}

export function toNotificationDTO(n: Notification): NotificationDTO {
  return {
    id: n.id,
    title: n.title,
    body: n.body,
    level: n.level as NotificationLevel,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
    userId: n.userId
  }
}

type ActivityWithUser = ActivityLog & {
  user?: Pick<User, 'id' | 'name' | 'avatarColor'> | null
}

export function toActivityDTO(a: ActivityWithUser): ActivityLogDTO {
  return {
    id: a.id,
    action: a.action,
    entity: a.entity,
    detail: a.detail,
    createdAt: a.createdAt.toISOString(),
    userId: a.userId,
    user: a.user
      ? { id: a.user.id, name: a.user.name, avatarColor: a.user.avatarColor }
      : null
  }
}

type ProjectWithRelations = Project & {
  owner?: UserPick | null
  _count?: { members?: number; tasks?: number }
}

export function toProjectDTO(p: ProjectWithRelations): ProjectDTO {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    status: p.status as ProjectStatus,
    priority: p.priority as Priority,
    progress: p.progress,
    budget: p.budget,
    color: p.color,
    startDate: p.startDate.toISOString(),
    deadline: iso(p.deadline),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    ownerId: p.ownerId,
    owner: userPick(p.owner),
    memberCount: p._count?.members,
    taskCount: p._count?.tasks
  }
}

type TaskWithAssignee = Task & { assignee?: UserPick | null }

export function toTaskDTO(t: TaskWithAssignee): TaskDTO {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status as TaskStatus,
    priority: t.priority as Priority,
    order: t.order,
    tags: t.tags ? t.tags.split(',').map((x) => x.trim()).filter(Boolean) : [],
    notes: t.notes,
    dueDate: iso(t.dueDate),
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    projectId: t.projectId,
    assigneeId: t.assigneeId,
    assignee: userPick(t.assignee) ?? null
  }
}

type LeadWithCount = Lead & { _count?: { deals?: number } }

export function toLeadDTO(l: LeadWithCount): LeadDTO {
  return {
    id: l.id,
    name: l.name,
    company: l.company,
    email: l.email,
    phone: l.phone,
    source: l.source,
    status: l.status as LeadStatus,
    value: l.value,
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString(),
    ownerId: l.ownerId,
    dealCount: l._count?.deals
  }
}

type DealWithLead = Deal & { lead?: Pick<Lead, 'name'> | null }

export function toDealDTO(d: DealWithLead): DealDTO {
  return {
    id: d.id,
    title: d.title,
    amount: d.amount,
    stage: d.stage as DealStage,
    closeDate: iso(d.closeDate),
    createdAt: d.createdAt.toISOString(),
    leadId: d.leadId,
    ownerId: d.ownerId,
    leadName: d.lead?.name
  }
}

export function toContactDTO(c: Contact): ContactDTO {
  return {
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    position: c.position,
    createdAt: c.createdAt.toISOString(),
    leadId: c.leadId
  }
}

export function toCrmNoteDTO(n: CrmNote): CrmNoteDTO {
  return {
    id: n.id,
    body: n.body,
    createdAt: n.createdAt.toISOString(),
    leadId: n.leadId
  }
}

export function toTransactionDTO(t: Transaction): TransactionDTO {
  return {
    id: t.id,
    label: t.label,
    type: t.type as TxType,
    category: t.category,
    amount: t.amount,
    date: t.date.toISOString(),
    notes: t.notes
  }
}

export function toBudgetDTO(b: Budget): BudgetDTO {
  return {
    id: b.id,
    category: b.category,
    limit: b.limit,
    period: b.period
  }
}

export function toAiMessageDTO(m: AiMessage): AiMessageDTO {
  return {
    id: m.id,
    role: m.role as AiMessageDTO['role'],
    content: m.content,
    createdAt: m.createdAt.toISOString(),
    conversationId: m.conversationId
  }
}

type ConversationWithMessages = AiConversation & { messages?: AiMessage[] }

export function toAiConversationDTO(c: ConversationWithMessages): AiConversationDTO {
  return {
    id: c.id,
    title: c.title,
    provider: c.provider,
    model: c.model,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    messages: c.messages ? c.messages.map(toAiMessageDTO) : undefined
  }
}

export function toPromptTemplateDTO(p: PromptTemplate): PromptTemplateDTO {
  return {
    id: p.id,
    title: p.title,
    body: p.body,
    category: p.category
  }
}

type MessageWithUsers = Message & {
  sender?: UserPick | null
  recipient?: UserPick | null
}

export function toMessageDTO(m: MessageWithUsers): MessageDTO {
  return {
    id: m.id,
    subject: m.subject,
    body: m.body,
    read: m.read,
    starred: m.starred,
    createdAt: m.createdAt.toISOString(),
    senderId: m.senderId,
    recipientId: m.recipientId,
    sender: userPick(m.sender),
    recipient: userPick(m.recipient)
  }
}

export function toCalendarEventDTO(e: CalendarEvent): CalendarEventDTO {
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    location: e.location,
    color: e.color,
    allDay: e.allDay,
    start: e.start.toISOString(),
    end: e.end.toISOString(),
    reminder: e.reminder,
    userId: e.userId
  }
}

export function toSystemLogDTO(l: SystemLog): SystemLogDTO {
  return {
    id: l.id,
    level: l.level as LogLevel,
    source: l.source,
    message: l.message,
    meta: l.meta,
    createdAt: l.createdAt.toISOString()
  }
}

export function toFileEntryDTO(f: FileEntry): FileEntryDTO {
  return {
    id: f.id,
    name: f.name,
    path: f.path,
    category: f.category,
    mimeType: f.mimeType,
    size: f.size,
    starred: f.starred,
    createdAt: f.createdAt.toISOString()
  }
}
