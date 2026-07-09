import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { toProjectDTO } from './mappers'
import { currentUserId } from './auth-service'
import { logActivity } from './activity-service'
import type { ProjectDTO, ProjectStatus } from '@shared/types/models'
import type {
  ProjectCreateInput,
  ProjectListQuery,
  ProjectStatsSummary,
  ProjectUpdateInput
} from '@shared/types/api'

const withRelations = {
  owner: { select: { id: true, name: true, avatarColor: true } },
  _count: { select: { members: true, tasks: true } }
} satisfies Prisma.ProjectInclude

async function resolveOwnerId(preferred?: string): Promise<string> {
  if (preferred) return preferred
  const uid = currentUserId()
  if (uid) return uid
  const anyUser = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } })
  if (!anyUser) throw new Error('Create a user before adding projects.')
  return anyUser.id
}

export async function listProjects(query: ProjectListQuery = {}): Promise<ProjectDTO[]> {
  const where: Prisma.ProjectWhereInput = {}
  if (query.search?.trim()) {
    const s = query.search.trim()
    where.OR = [{ name: { contains: s } }, { description: { contains: s } }]
  }
  if (query.status && query.status !== 'ALL') where.status = query.status
  if (query.priority && query.priority !== 'ALL') where.priority = query.priority

  const rows = await prisma.project.findMany({
    where,
    include: withRelations,
    orderBy: { updatedAt: 'desc' }
  })
  return rows.map(toProjectDTO)
}

export async function getProject(id: string): Promise<ProjectDTO | null> {
  const p = await prisma.project.findUnique({ where: { id }, include: withRelations })
  return p ? toProjectDTO(p) : null
}

export async function createProject(input: ProjectCreateInput): Promise<ProjectDTO> {
  const ownerId = await resolveOwnerId(input.ownerId)
  const project = await prisma.project.create({
    data: {
      name: input.name.trim(),
      description: input.description?.trim() ?? '',
      status: input.status ?? 'PENDING',
      priority: input.priority ?? 'MEDIUM',
      progress: input.progress ?? 0,
      budget: input.budget ?? 0,
      color: input.color ?? '#8b5cf6',
      deadline: input.deadline ? new Date(input.deadline) : null,
      ownerId
    },
    include: withRelations
  })
  await logActivity({ action: 'project.created', entity: 'Project', detail: project.name })
  return toProjectDTO(project)
}

export async function updateProject(input: ProjectUpdateInput): Promise<ProjectDTO> {
  const data: Prisma.ProjectUpdateInput = {}
  if (input.name !== undefined) data.name = input.name.trim()
  if (input.description !== undefined) data.description = input.description.trim()
  if (input.status !== undefined) data.status = input.status
  if (input.priority !== undefined) data.priority = input.priority
  if (input.progress !== undefined) data.progress = input.progress
  if (input.budget !== undefined) data.budget = input.budget
  if (input.color !== undefined) data.color = input.color
  if (input.deadline !== undefined) data.deadline = input.deadline ? new Date(input.deadline) : null

  const project = await prisma.project.update({
    where: { id: input.id },
    data,
    include: withRelations
  })
  await logActivity({ action: 'project.updated', entity: 'Project', detail: project.name })
  return toProjectDTO(project)
}

export async function deleteProject(id: string): Promise<{ id: string }> {
  const project = await prisma.project.findUnique({ where: { id } })
  if (!project) throw new Error('Project not found.')
  await prisma.project.delete({ where: { id } })
  await logActivity({ action: 'project.deleted', entity: 'Project', detail: project.name })
  return { id }
}

export async function projectStats(): Promise<ProjectStatsSummary> {
  const [total, grouped, progressAgg, budgetAgg] = await Promise.all([
    prisma.project.count(),
    prisma.project.groupBy({ by: ['status'], _count: { status: true } }),
    prisma.project.aggregate({ _avg: { progress: true } }),
    prisma.project.aggregate({ _sum: { budget: true } })
  ])
  const byStatus: Record<ProjectStatus, number> = {
    PENDING: 0,
    IN_PROGRESS: 0,
    REVIEW: 0,
    COMPLETED: 0
  }
  for (const g of grouped) byStatus[g.status as ProjectStatus] = g._count.status
  return {
    total,
    byStatus,
    avgProgress: Math.round(progressAgg._avg.progress ?? 0),
    totalBudget: Math.round(budgetAgg._sum.budget ?? 0)
  }
}
