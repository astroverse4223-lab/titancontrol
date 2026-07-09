import type { Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { prisma } from './db'
import { toUserDTO } from './mappers'
import { logActivity } from './activity-service'
import type { Paginated, Role, UserDTO } from '@shared/types/models'
import type {
  UserCreateInput,
  UserListQuery,
  UserStatsSummary,
  UserUpdateInput
} from '@shared/types/api'

const ACCENTS = ['#22d3ee', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6']

export async function listUsers(query: UserListQuery): Promise<Paginated<UserDTO>> {
  const page = Math.max(1, query.page)
  const pageSize = Math.min(Math.max(query.pageSize, 1), 100)

  const where: Prisma.UserWhereInput = {}
  if (query.search && query.search.trim()) {
    const s = query.search.trim()
    where.OR = [{ name: { contains: s } }, { email: { contains: s } }, { department: { contains: s } }]
  }
  if (query.role && query.role !== 'ALL') where.role = query.role
  if (query.status && query.status !== 'ALL') where.status = query.status

  const sortBy = query.sortBy ?? 'createdAt'
  const sortDir = query.sortDir ?? 'desc'
  const orderBy: Prisma.UserOrderByWithRelationInput = { [sortBy]: sortDir }

  const [rows, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.user.count({ where })
  ])

  return { rows: rows.map(toUserDTO), total, page, pageSize }
}

export async function getUser(id: string): Promise<UserDTO | null> {
  const user = await prisma.user.findUnique({ where: { id } })
  return user ? toUserDTO(user) : null
}

export async function createUser(input: UserCreateInput): Promise<UserDTO> {
  const email = input.email.trim().toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) throw new Error('A user with that email already exists.')

  const passwordHash = await bcrypt.hash(input.password, 10)
  const user = await prisma.user.create({
    data: {
      email,
      name: input.name.trim(),
      passwordHash,
      role: input.role,
      status: input.status,
      department: input.department?.trim() || null,
      phone: input.phone?.trim() || null,
      avatarColor: ACCENTS[Math.floor(Math.random() * ACCENTS.length)]
    }
  })
  await logActivity({ action: 'user.created', entity: 'User', detail: email })
  return toUserDTO(user)
}

export async function updateUser(input: UserUpdateInput): Promise<UserDTO> {
  const data: Prisma.UserUpdateInput = {}
  if (input.name !== undefined) data.name = input.name.trim()
  if (input.email !== undefined) {
    const email = input.email.trim().toLowerCase()
    const clash = await prisma.user.findFirst({ where: { email, NOT: { id: input.id } } })
    if (clash) throw new Error('Another user already uses that email.')
    data.email = email
  }
  if (input.role !== undefined) data.role = input.role
  if (input.status !== undefined) data.status = input.status
  if (input.department !== undefined) data.department = input.department.trim() || null
  if (input.phone !== undefined) data.phone = input.phone.trim() || null
  if (input.password) data.passwordHash = await bcrypt.hash(input.password, 10)

  const user = await prisma.user.update({ where: { id: input.id }, data })
  await logActivity({ action: 'user.updated', entity: 'User', detail: user.email })
  return toUserDTO(user)
}

export async function deleteUser(id: string): Promise<{ id: string }> {
  const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } })
  const target = await prisma.user.findUnique({ where: { id } })
  if (!target) throw new Error('User not found.')
  if (target.role === 'ADMIN' && adminCount <= 1) {
    throw new Error('Cannot delete the last administrator.')
  }
  await prisma.user.delete({ where: { id } })
  await logActivity({ action: 'user.deleted', entity: 'User', detail: target.email })
  return { id }
}

export async function userStats(): Promise<UserStatsSummary> {
  const [total, active, grouped] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: 'ACTIVE' } }),
    prisma.user.groupBy({ by: ['role'], _count: { role: true } })
  ])
  const byRole: Record<Role, number> = { ADMIN: 0, MODERATOR: 0, MANAGER: 0, USER: 0 }
  for (const g of grouped) byRole[g.role as Role] = g._count.role
  return { total, active, byRole }
}

export async function userOptions(): Promise<Pick<UserDTO, 'id' | 'name' | 'avatarColor'>[]> {
  const rows = await prisma.user.findMany({
    select: { id: true, name: true, avatarColor: true },
    orderBy: { name: 'asc' }
  })
  return rows
}
