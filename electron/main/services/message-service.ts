import { prisma } from './db'
import { toMessageDTO } from './mappers'
import { currentUserId } from './auth-service'
import type { MessageDTO } from '@shared/types/models'
import type { MessageBox, MessageSendInput } from '@shared/types/api'

const userSelect = { select: { id: true, name: true, avatarColor: true } }

async function meId(): Promise<string> {
  const uid = currentUserId()
  if (uid) return uid
  const anyUser = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } })
  if (!anyUser) throw new Error('No user available.')
  return anyUser.id
}

export async function listMessages(box: MessageBox): Promise<MessageDTO[]> {
  const uid = await meId()
  const rows = await prisma.message.findMany({
    where: box === 'inbox' ? { recipientId: uid } : { senderId: uid },
    include: { sender: userSelect, recipient: userSelect },
    orderBy: { createdAt: 'desc' }
  })
  return rows.map(toMessageDTO)
}

export async function getMessage(id: string): Promise<MessageDTO | null> {
  const m = await prisma.message.findUnique({
    where: { id },
    include: { sender: userSelect, recipient: userSelect }
  })
  if (m && !m.read) await prisma.message.update({ where: { id }, data: { read: true } })
  return m ? toMessageDTO({ ...m, read: true }) : null
}

export async function sendMessage(input: MessageSendInput): Promise<MessageDTO> {
  const senderId = await meId()
  const m = await prisma.message.create({
    data: {
      subject: input.subject?.trim() ?? '',
      body: input.body.trim(),
      senderId,
      recipientId: input.recipientId
    },
    include: { sender: userSelect, recipient: userSelect }
  })
  return toMessageDTO(m)
}

export async function markRead(id: string): Promise<void> {
  await prisma.message.update({ where: { id }, data: { read: true } })
}

export async function toggleStar(id: string): Promise<MessageDTO> {
  const current = await prisma.message.findUniqueOrThrow({ where: { id } })
  const m = await prisma.message.update({
    where: { id },
    data: { starred: !current.starred },
    include: { sender: userSelect, recipient: userSelect }
  })
  return toMessageDTO(m)
}

export async function deleteMessage(id: string): Promise<{ id: string }> {
  await prisma.message.delete({ where: { id } })
  return { id }
}

export async function unreadCount(): Promise<number> {
  const uid = await meId()
  return prisma.message.count({ where: { recipientId: uid, read: false } })
}
