import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { toSystemLogDTO } from './mappers'
import { listActivity } from './activity-service'
import type { ActivityLogDTO, SystemLogDTO } from '@shared/types/models'
import type { LogQuery } from '@shared/types/api'

export async function systemLogs(query: LogQuery = {}): Promise<SystemLogDTO[]> {
  const where: Prisma.SystemLogWhereInput = {}
  if (query.level && query.level !== 'ALL') where.level = query.level
  if (query.source && query.source.trim()) where.source = query.source.trim()
  if (query.search?.trim()) {
    const s = query.search.trim()
    where.OR = [{ message: { contains: s } }, { source: { contains: s } }]
  }
  const rows = await prisma.systemLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(query.limit ?? 200, 1), 500)
  })
  return rows.map(toSystemLogDTO)
}

export async function activityLogs(limit = 100): Promise<ActivityLogDTO[]> {
  return listActivity(limit)
}

export async function clearSystemLogs(): Promise<{ cleared: number }> {
  const { count } = await prisma.systemLog.deleteMany()
  return { cleared: count }
}
