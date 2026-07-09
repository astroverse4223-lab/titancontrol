import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { prisma } from './db'
import { store } from './store'
import { toUserDTO } from './mappers'
import { logActivity } from './activity-service'
import type { AuthSession } from '@shared/types/models'
import type { LoginInput, RegisterInput } from '@shared/types/api'

const DEFAULT_SESSION_MINUTES = 720

const ACCENTS = ['#22d3ee', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6']

function newToken(): string {
  return randomBytes(32).toString('hex')
}

async function sessionMinutes(): Promise<number> {
  const setting = await prisma.setting.findUnique({ where: { key: 'security.sessionMinutes' } })
  const n = setting ? Number(setting.value) : DEFAULT_SESSION_MINUTES
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_SESSION_MINUTES
}

export async function register(input: RegisterInput): Promise<AuthSession> {
  const email = input.email.trim().toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    throw new Error('An account with that email already exists.')
  }
  const passwordHash = await bcrypt.hash(input.password, 10)
  const isFirstUser = (await prisma.user.count()) === 0
  const user = await prisma.user.create({
    data: {
      email,
      name: input.name.trim(),
      passwordHash,
      role: isFirstUser ? 'ADMIN' : 'USER',
      status: 'ACTIVE',
      avatarColor: ACCENTS[Math.floor(Math.random() * ACCENTS.length)],
      lastLoginAt: new Date()
    }
  })
  await logActivity({ action: 'user.registered', entity: 'User', detail: email, userId: user.id })
  return startSession(user.id, true)
}

export async function login(input: LoginInput): Promise<AuthSession> {
  const email = input.email.trim().toLowerCase()
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) throw new Error('Invalid email or password.')
  if (user.status === 'SUSPENDED') throw new Error('This account is suspended.')
  const ok = await bcrypt.compare(input.password, user.passwordHash)
  if (!ok) throw new Error('Invalid email or password.')

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
  await logActivity({ action: 'login', entity: 'Session', detail: email, userId: user.id })
  return startSession(user.id, input.remember)
}

async function startSession(userId: string, remember: boolean): Promise<AuthSession> {
  const token = newToken()
  const minutes = await sessionMinutes()
  const expiresAt = Date.now() + minutes * 60 * 1000
  store.set('session', { token, userId, remember, expiresAt })

  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
  return { token, user: toUserDTO(user) }
}

export async function current(): Promise<AuthSession | null> {
  const session = store.get('session')
  if (!session) return null
  if (Date.now() > session.expiresAt) {
    store.set('session', null)
    return null
  }
  const user = await prisma.user.findUnique({ where: { id: session.userId } })
  if (!user || user.status === 'SUSPENDED') {
    store.set('session', null)
    return null
  }
  // Sliding expiration on valid use.
  const minutes = await sessionMinutes()
  store.set('session', { ...session, expiresAt: Date.now() + minutes * 60 * 1000 })
  return { token: session.token, user: toUserDTO(user) }
}

export async function logout(): Promise<void> {
  const session = store.get('session')
  if (session) {
    await logActivity({ action: 'logout', entity: 'Session', userId: session.userId })
  }
  store.set('session', null)
}

/** Returns the authenticated user id, or null. Used by IPC handlers for RBAC. */
export function currentUserId(): string | null {
  const session = store.get('session')
  if (!session || Date.now() > session.expiresAt) return null
  return session.userId
}
