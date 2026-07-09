import { prisma } from './db'
import { toNotificationDTO } from './mappers'
import { currentUserId } from './auth-service'
import type { NotificationDTO, NotificationLevel } from '@shared/types/models'

async function targetUserId(): Promise<string> {
  const uid = currentUserId()
  if (uid) return uid
  const anyUser = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } })
  if (!anyUser) throw new Error('No user available for notifications.')
  return anyUser.id
}

export async function listNotifications(limit = 20): Promise<NotificationDTO[]> {
  const userId = await targetUserId()
  const rows = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(limit, 1), 100)
  })
  return rows.map(toNotificationDTO)
}

export async function unreadCount(): Promise<number> {
  const userId = await targetUserId()
  return prisma.notification.count({ where: { userId, read: false } })
}

export async function markRead(id: string): Promise<void> {
  await prisma.notification.update({ where: { id }, data: { read: true } })
}

export async function markAllRead(): Promise<void> {
  const userId = await targetUserId()
  await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } })
}

export async function createNotification(input: {
  title: string
  body?: string
  level?: NotificationLevel
}): Promise<NotificationDTO> {
  const userId = await targetUserId()
  const n = await prisma.notification.create({
    data: { title: input.title, body: input.body ?? '', level: input.level ?? 'INFO', userId }
  })
  return toNotificationDTO(n)
}
