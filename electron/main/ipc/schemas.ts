import { z } from 'zod'

export const roleSchema = z.enum(['ADMIN', 'MODERATOR', 'MANAGER', 'USER'])
export const statusSchema = z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED'])
export const levelSchema = z.enum(['INFO', 'SUCCESS', 'WARNING', 'ERROR'])

export const voidSchema = z.undefined()
export const idSchema = z.string().min(1)

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  remember: z.boolean()
})

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(200)
})

export const userListQuerySchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1).max(100),
  search: z.string().max(120).optional(),
  role: z.union([roleSchema, z.literal('ALL')]).optional(),
  status: z.union([statusSchema, z.literal('ALL')]).optional(),
  sortBy: z.enum(['name', 'email', 'role', 'createdAt', 'lastLoginAt']).optional(),
  sortDir: z.enum(['asc', 'desc']).optional()
})

export const userCreateSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(200),
  role: roleSchema,
  status: statusSchema,
  department: z.string().max(80).optional(),
  phone: z.string().max(40).optional()
})

export const userUpdateSchema = z.object({
  id: idSchema,
  name: z.string().min(2).max(80).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).max(200).optional(),
  role: roleSchema.optional(),
  status: statusSchema.optional(),
  department: z.string().max(80).optional(),
  phone: z.string().max(40).optional()
})

export const limitSchema = z.number().int().min(1).max(200).optional()

export const quickActionSchema = z.enum(['backup', 'export', 'report'])

export const notificationCreateSchema = z.object({
  title: z.string().min(1).max(120),
  body: z.string().max(500).optional(),
  level: levelSchema.optional()
})

export const settingSetSchema = z.object({
  key: z.string().min(1).max(120),
  value: z.string().max(2000)
})

// ───────────────────────────── Shared enums ─────────────────────────────

export const projectStatusSchema = z.enum(['PENDING', 'IN_PROGRESS', 'REVIEW', 'COMPLETED'])
export const prioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
export const taskStatusSchema = z.enum(['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'])
export const leadStatusSchema = z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'CUSTOMER', 'LOST'])
export const dealStageSchema = z.enum(['PROSPECT', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'])
export const txTypeSchema = z.enum(['INCOME', 'EXPENSE'])

const optionalIsoDate = z.string().datetime().nullish()

// ───────────────────────────── Projects ─────────────────────────────

export const projectListQuerySchema = z
  .object({
    search: z.string().max(120).optional(),
    status: z.union([projectStatusSchema, z.literal('ALL')]).optional(),
    priority: z.union([prioritySchema, z.literal('ALL')]).optional()
  })
  .optional()

export const projectCreateSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  status: projectStatusSchema.optional(),
  priority: prioritySchema.optional(),
  progress: z.number().int().min(0).max(100).optional(),
  budget: z.number().min(0).optional(),
  color: z.string().max(20).optional(),
  deadline: optionalIsoDate,
  ownerId: idSchema.optional()
})

export const projectUpdateSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(2000).optional(),
  status: projectStatusSchema.optional(),
  priority: prioritySchema.optional(),
  progress: z.number().int().min(0).max(100).optional(),
  budget: z.number().min(0).optional(),
  color: z.string().max(20).optional(),
  deadline: optionalIsoDate
})

// ───────────────────────────── Tasks ─────────────────────────────

export const optionalIdSchema = z.string().min(1).nullish()

export const taskCreateSchema = z.object({
  title: z.string().min(1).max(160),
  description: z.string().max(2000).optional(),
  status: taskStatusSchema.optional(),
  priority: prioritySchema.optional(),
  tags: z.array(z.string().max(30)).max(12).optional(),
  notes: z.string().max(2000).optional(),
  dueDate: optionalIsoDate,
  projectId: optionalIdSchema,
  assigneeId: optionalIdSchema
})

export const taskUpdateSchema = z.object({
  id: idSchema,
  title: z.string().min(1).max(160).optional(),
  description: z.string().max(2000).optional(),
  status: taskStatusSchema.optional(),
  priority: prioritySchema.optional(),
  tags: z.array(z.string().max(30)).max(12).optional(),
  notes: z.string().max(2000).optional(),
  dueDate: optionalIsoDate,
  projectId: optionalIdSchema,
  assigneeId: optionalIdSchema
})

export const taskMoveSchema = z.object({
  id: idSchema,
  status: taskStatusSchema,
  order: z.number().int().min(0)
})

export const optionalProjectIdSchema = z.string().min(1).optional()

// ───────────────────────────── CRM ─────────────────────────────

export const leadCreateSchema = z.object({
  name: z.string().min(1).max(120),
  company: z.string().max(120).optional(),
  email: z.string().email().or(z.literal('')).optional(),
  phone: z.string().max(40).optional(),
  source: z.string().max(60).optional(),
  status: leadStatusSchema.optional(),
  value: z.number().min(0).optional()
})

export const leadUpdateSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(120).optional(),
  company: z.string().max(120).optional(),
  email: z.string().email().or(z.literal('')).optional(),
  phone: z.string().max(40).optional(),
  source: z.string().max(60).optional(),
  status: leadStatusSchema.optional(),
  value: z.number().min(0).optional()
})

export const dealCreateSchema = z.object({
  title: z.string().min(1).max(160),
  amount: z.number().min(0).optional(),
  stage: dealStageSchema.optional(),
  closeDate: optionalIsoDate,
  leadId: idSchema
})

export const dealUpdateSchema = z.object({
  id: idSchema,
  title: z.string().min(1).max(160).optional(),
  amount: z.number().min(0).optional(),
  stage: dealStageSchema.optional(),
  closeDate: optionalIsoDate
})

export const crmNoteSchema = z.object({
  leadId: idSchema,
  body: z.string().min(1).max(1000)
})

// ───────────────────────────── Finance ─────────────────────────────

export const transactionListQuerySchema = z
  .object({
    type: z.union([txTypeSchema, z.literal('ALL')]).optional(),
    category: z.string().max(80).optional(),
    search: z.string().max(120).optional()
  })
  .optional()

export const transactionCreateSchema = z.object({
  label: z.string().min(1).max(160),
  type: txTypeSchema,
  category: z.string().max(80).optional(),
  amount: z.number().min(0),
  date: z.string().datetime().optional(),
  notes: z.string().max(1000).optional()
})

export const transactionUpdateSchema = z.object({
  id: idSchema,
  label: z.string().min(1).max(160).optional(),
  type: txTypeSchema.optional(),
  category: z.string().max(80).optional(),
  amount: z.number().min(0).optional(),
  date: z.string().datetime().optional(),
  notes: z.string().max(1000).optional()
})

export const budgetSchema = z.object({
  category: z.string().min(1).max(80),
  limit: z.number().min(0),
  period: z.string().max(20).optional()
})

// ───────────────────────────── AI Center ─────────────────────────────

export const aiProviderSchema = z.enum(['ollama', 'claude', 'openai'])

export const aiSendSchema = z.object({
  conversationId: idSchema.optional(),
  provider: aiProviderSchema,
  model: z.string().min(1).max(120),
  content: z.string().min(1).max(8000)
})

export const optionalTitleSchema = z.string().max(160).optional()

// ───────────────────────────── Reports ─────────────────────────────

export const reportKindSchema = z.enum(['summary', 'users', 'transactions', 'projects', 'backup'])

// ───────────────────────────── Messages ─────────────────────────────

export const messageBoxSchema = z.enum(['inbox', 'sent'])

export const messageSendSchema = z.object({
  recipientId: idSchema,
  subject: z.string().max(160).optional(),
  body: z.string().min(1).max(4000)
})

// ───────────────────────────── Calendar ─────────────────────────────

export const calendarCreateSchema = z.object({
  title: z.string().min(1).max(160),
  description: z.string().max(2000).optional(),
  location: z.string().max(160).optional(),
  color: z.string().max(20).optional(),
  allDay: z.boolean().optional(),
  start: z.string().datetime(),
  end: z.string().datetime(),
  reminder: z.number().int().min(0).nullish()
})

export const calendarUpdateSchema = z.object({
  id: idSchema,
  title: z.string().min(1).max(160).optional(),
  description: z.string().max(2000).optional(),
  location: z.string().max(160).optional(),
  color: z.string().max(20).optional(),
  allDay: z.boolean().optional(),
  start: z.string().datetime().optional(),
  end: z.string().datetime().optional(),
  reminder: z.number().int().min(0).nullish()
})

// ───────────────────────────── Logs ─────────────────────────────

export const logLevelSchema = z.enum(['DEBUG', 'INFO', 'WARN', 'ERROR'])

export const logQuerySchema = z
  .object({
    level: z.union([logLevelSchema, z.literal('ALL')]).optional(),
    source: z.string().max(80).optional(),
    search: z.string().max(120).optional(),
    limit: z.number().int().min(1).max(500).optional()
  })
  .optional()

// ───────────────────────────── File Manager ─────────────────────────────

export const fileListQuerySchema = z
  .object({
    category: z.string().max(80).optional(),
    search: z.string().max(120).optional(),
    starred: z.boolean().optional()
  })
  .optional()

export const fileRemoveSchema = z.object({
  id: idSchema,
  deleteFile: z.boolean()
})
