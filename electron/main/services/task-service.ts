import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { toTaskDTO } from './mappers'
import { logActivity } from './activity-service'
import type { TaskDTO } from '@shared/types/models'
import type { TaskCreateInput, TaskMoveInput, TaskUpdateInput } from '@shared/types/api'

const withAssignee = {
  assignee: { select: { id: true, name: true, avatarColor: true } }
} satisfies Prisma.TaskInclude

const joinTags = (tags?: string[]) => (tags ? tags.join(',') : undefined)

export async function board(projectId?: string): Promise<TaskDTO[]> {
  const where: Prisma.TaskWhereInput = {}
  if (projectId) where.projectId = projectId
  const rows = await prisma.task.findMany({
    where,
    include: withAssignee,
    orderBy: [{ status: 'asc' }, { order: 'asc' }, { createdAt: 'asc' }]
  })
  return rows.map(toTaskDTO)
}

export async function createTask(input: TaskCreateInput): Promise<TaskDTO> {
  const status = input.status ?? 'TODO'
  // Place the new card at the end of its column.
  const last = await prisma.task.aggregate({ where: { status }, _max: { order: true } })
  const task = await prisma.task.create({
    data: {
      title: input.title.trim(),
      description: input.description?.trim() ?? '',
      status,
      priority: input.priority ?? 'MEDIUM',
      order: (last._max.order ?? -1) + 1,
      tags: joinTags(input.tags) ?? '',
      notes: input.notes?.trim() ?? '',
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      projectId: input.projectId ?? null,
      assigneeId: input.assigneeId ?? null
    },
    include: withAssignee
  })
  await logActivity({ action: 'task.created', entity: 'Task', detail: task.title })
  return toTaskDTO(task)
}

export async function updateTask(input: TaskUpdateInput): Promise<TaskDTO> {
  const data: Prisma.TaskUpdateInput = {}
  if (input.title !== undefined) data.title = input.title.trim()
  if (input.description !== undefined) data.description = input.description.trim()
  if (input.status !== undefined) data.status = input.status
  if (input.priority !== undefined) data.priority = input.priority
  if (input.tags !== undefined) data.tags = joinTags(input.tags)
  if (input.notes !== undefined) data.notes = input.notes.trim()
  if (input.dueDate !== undefined) data.dueDate = input.dueDate ? new Date(input.dueDate) : null
  if (input.projectId !== undefined) {
    data.project = input.projectId ? { connect: { id: input.projectId } } : { disconnect: true }
  }
  if (input.assigneeId !== undefined) {
    data.assignee = input.assigneeId ? { connect: { id: input.assigneeId } } : { disconnect: true }
  }

  const task = await prisma.task.update({ where: { id: input.id }, data, include: withAssignee })
  return toTaskDTO(task)
}

/** Moves a card to a new column/position (drag-and-drop). */
export async function moveTask(input: TaskMoveInput): Promise<TaskDTO> {
  const task = await prisma.task.update({
    where: { id: input.id },
    data: { status: input.status, order: input.order },
    include: withAssignee
  })
  return toTaskDTO(task)
}

export async function deleteTask(id: string): Promise<{ id: string }> {
  await prisma.task.delete({ where: { id } })
  return { id }
}
