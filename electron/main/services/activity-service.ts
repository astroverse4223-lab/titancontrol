import { prisma } from './db'
import { toActivityDTO } from './mappers'
import type { ActivityLogDTO } from '@shared/types/models'

/** Records an audit-trail entry. Fire-and-forget friendly. */
export async function logActivity(params: {
  action: string
  entity?: string
  detail?: string
  userId?: string | null
}): Promise<void> {
  await prisma.activityLog.create({
    data: {
      action: params.action,
      entity: params.entity ?? '',
      detail: params.detail ?? '',
      userId: params.userId ?? null
    }
  })
}

export async function listActivity(limit = 20): Promise<ActivityLogDTO[]> {
  const rows = await prisma.activityLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(limit, 1), 200),
    include: { user: { select: { id: true, name: true, avatarColor: true } } }
  })
  return rows.map(toActivityDTO)
}

export async function writeSystemLog(params: {
  level?: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR'
  source?: string
  message: string
  meta?: string
}): Promise<void> {
  await prisma.systemLog.create({
    data: {
      level: params.level ?? 'INFO',
      source: params.source ?? 'system',
      message: params.message,
      meta: params.meta ?? ''
    }
  })
}
