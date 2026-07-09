import { app } from 'electron'
import { existsSync, copyFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { PrismaClient } from '@prisma/client'

/**
 * Resolves the SQLite database location and configures DATABASE_URL before the
 * Prisma client is instantiated.
 *
 * - Development: use the migrated/seeded database at <projectRoot>/prisma/dev.db.
 * - Production: use a writable copy in the per-user data directory, seeded from
 *   the database bundled as an extra resource on first launch.
 */
function resolveDatabaseUrl(): string {
  if (!app.isPackaged) {
    const devDb = join(app.getAppPath(), 'prisma', 'dev.db')
    return `file:${devDb}`
  }

  const userDb = join(app.getPath('userData'), 'titan.db')
  if (!existsSync(userDb)) {
    mkdirSync(dirname(userDb), { recursive: true })
    const bundled = join(process.resourcesPath, 'prisma', 'dev.db')
    if (existsSync(bundled)) {
      copyFileSync(bundled, userDb)
    }
  }
  return `file:${userDb}`
}

process.env.DATABASE_URL = resolveDatabaseUrl()

export const prisma = new PrismaClient({
  log: app.isPackaged ? ['error'] : ['error', 'warn']
})

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect()
}
