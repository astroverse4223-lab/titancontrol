import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { toCalendarEventDTO } from './mappers'
import { currentUserId } from './auth-service'
import type { CalendarEventDTO } from '@shared/types/models'
import type { CalendarEventCreateInput, CalendarEventUpdateInput } from '@shared/types/api'

async function meId(): Promise<string> {
  const uid = currentUserId()
  if (uid) return uid
  const anyUser = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } })
  if (!anyUser) throw new Error('No user available.')
  return anyUser.id
}

export async function listEvents(): Promise<CalendarEventDTO[]> {
  const userId = await meId()
  const rows = await prisma.calendarEvent.findMany({ where: { userId }, orderBy: { start: 'asc' } })
  return rows.map(toCalendarEventDTO)
}

export async function createEvent(input: CalendarEventCreateInput): Promise<CalendarEventDTO> {
  const userId = await meId()
  const event = await prisma.calendarEvent.create({
    data: {
      title: input.title.trim(),
      description: input.description?.trim() ?? '',
      location: input.location?.trim() ?? '',
      color: input.color ?? '#22d3ee',
      allDay: input.allDay ?? false,
      start: new Date(input.start),
      end: new Date(input.end),
      reminder: input.reminder ?? null,
      userId
    }
  })
  return toCalendarEventDTO(event)
}

export async function updateEvent(input: CalendarEventUpdateInput): Promise<CalendarEventDTO> {
  const data: Prisma.CalendarEventUpdateInput = {}
  if (input.title !== undefined) data.title = input.title.trim()
  if (input.description !== undefined) data.description = input.description.trim()
  if (input.location !== undefined) data.location = input.location.trim()
  if (input.color !== undefined) data.color = input.color
  if (input.allDay !== undefined) data.allDay = input.allDay
  if (input.start !== undefined) data.start = new Date(input.start)
  if (input.end !== undefined) data.end = new Date(input.end)
  if (input.reminder !== undefined) data.reminder = input.reminder

  const event = await prisma.calendarEvent.update({ where: { id: input.id }, data })
  return toCalendarEventDTO(event)
}

export async function deleteEvent(id: string): Promise<{ id: string }> {
  await prisma.calendarEvent.delete({ where: { id } })
  return { id }
}
