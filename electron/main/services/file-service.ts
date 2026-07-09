import { app, BrowserWindow, dialog, shell } from 'electron'
import { copyFileSync, existsSync, mkdirSync, statSync, unlinkSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { toFileEntryDTO } from './mappers'
import { getSetting, setSetting } from './settings-service'
import { getMainWindow } from '../window'
import { logActivity, writeSystemLog } from './activity-service'
import type { FileEntryDTO } from '@shared/types/models'
import type { FileImportResult, FileListQuery, FileVaultInfo } from '@shared/types/api'

const VAULT_SETTING = 'files.vaultPath'

// Extension → { category, mime } classification for imported files.
const EXT_MAP: Record<string, { category: string; mime: string }> = {
  '.png': { category: 'Images', mime: 'image/png' },
  '.jpg': { category: 'Images', mime: 'image/jpeg' },
  '.jpeg': { category: 'Images', mime: 'image/jpeg' },
  '.gif': { category: 'Images', mime: 'image/gif' },
  '.svg': { category: 'Images', mime: 'image/svg+xml' },
  '.webp': { category: 'Images', mime: 'image/webp' },
  '.pdf': { category: 'Documents', mime: 'application/pdf' },
  '.doc': { category: 'Documents', mime: 'application/msword' },
  '.docx': { category: 'Documents', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  '.txt': { category: 'Documents', mime: 'text/plain' },
  '.md': { category: 'Documents', mime: 'text/markdown' },
  '.xlsx': { category: 'Documents', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  '.csv': { category: 'Documents', mime: 'text/csv' },
  '.mp4': { category: 'Videos', mime: 'video/mp4' },
  '.mov': { category: 'Videos', mime: 'video/quicktime' },
  '.mkv': { category: 'Videos', mime: 'video/x-matroska' },
  '.mp3': { category: 'Audio', mime: 'audio/mpeg' },
  '.wav': { category: 'Audio', mime: 'audio/wav' },
  '.zip': { category: 'Archives', mime: 'application/zip' },
  '.rar': { category: 'Archives', mime: 'application/vnd.rar' },
  '.7z': { category: 'Archives', mime: 'application/x-7z-compressed' },
  '.js': { category: 'Code', mime: 'text/javascript' },
  '.ts': { category: 'Code', mime: 'text/typescript' },
  '.json': { category: 'Code', mime: 'application/json' },
  '.html': { category: 'Code', mime: 'text/html' },
  '.py': { category: 'Code', mime: 'text/x-python' }
}

function classify(name: string): { category: string; mime: string } {
  return EXT_MAP[extname(name).toLowerCase()] ?? { category: 'Other', mime: 'application/octet-stream' }
}

async function vaultDir(): Promise<string> {
  const stored = await getSetting(VAULT_SETTING)
  const dir = stored || join(app.getPath('documents'), 'Titan Control Center', 'Vault')
  mkdirSync(dir, { recursive: true })
  return dir
}

/** Avoids clobbering an existing file by appending " (n)" before the extension. */
function uniqueDest(dir: string, name: string): string {
  let dest = join(dir, name)
  if (!existsSync(dest)) return dest
  const ext = extname(name)
  const base = name.slice(0, name.length - ext.length)
  let n = 1
  do {
    dest = join(dir, `${base} (${n})${ext}`)
    n++
  } while (existsSync(dest))
  return dest
}

function activeWindow(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() ?? getMainWindow()
}

export async function listFiles(query: FileListQuery = {}): Promise<FileEntryDTO[]> {
  const where: Prisma.FileEntryWhereInput = {}
  if (query.category && query.category !== 'All') where.category = query.category
  if (query.starred) where.starred = true
  if (query.search?.trim()) where.name = { contains: query.search.trim() }
  const rows = await prisma.fileEntry.findMany({ where, orderBy: { createdAt: 'desc' } })
  return rows.map(toFileEntryDTO)
}

export async function vaultInfo(): Promise<FileVaultInfo> {
  const path = await vaultDir()
  const agg = await prisma.fileEntry.aggregate({ _count: true, _sum: { size: true } })
  return { path, count: agg._count, totalSize: agg._sum.size ?? 0 }
}

export async function importFiles(): Promise<FileImportResult> {
  const win = activeWindow()
  const result = win
    ? await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'] })
    : await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'] })
  if (result.canceled || result.filePaths.length === 0) return { imported: 0, files: [] }

  const dir = await vaultDir()
  const created: FileEntryDTO[] = []
  for (const src of result.filePaths) {
    const name = basename(src)
    const dest = uniqueDest(dir, name)
    copyFileSync(src, dest)
    const size = statSync(dest).size
    const { category, mime } = classify(name)
    const entry = await prisma.fileEntry.create({
      data: { name: basename(dest), path: dest, category, mimeType: mime, size }
    })
    created.push(toFileEntryDTO(entry))
  }
  await logActivity({ action: 'files.imported', entity: 'FileEntry', detail: `${created.length} file(s)` })
  await writeSystemLog({ source: 'files', message: `Imported ${created.length} file(s) to vault` })
  return { imported: created.length, files: created }
}

export async function toggleStar(id: string): Promise<FileEntryDTO> {
  const current = await prisma.fileEntry.findUniqueOrThrow({ where: { id } })
  const entry = await prisma.fileEntry.update({ where: { id }, data: { starred: !current.starred } })
  return toFileEntryDTO(entry)
}

export async function removeFile(id: string, deleteFile: boolean): Promise<{ id: string }> {
  const entry = await prisma.fileEntry.findUnique({ where: { id } })
  if (entry && deleteFile && existsSync(entry.path)) {
    try {
      unlinkSync(entry.path)
    } catch {
      /* ignore — file may be locked or already gone */
    }
  }
  await prisma.fileEntry.delete({ where: { id } })
  return { id }
}

export async function openFile(id: string): Promise<void> {
  const entry = await prisma.fileEntry.findUniqueOrThrow({ where: { id } })
  await shell.openPath(entry.path)
}

export async function revealFile(id: string): Promise<void> {
  const entry = await prisma.fileEntry.findUniqueOrThrow({ where: { id } })
  shell.showItemInFolder(entry.path)
}

/** Lets the user choose a vault folder (e.g. on the D: drive). */
export async function setVault(): Promise<FileVaultInfo | null> {
  const win = activeWindow()
  const result = win
    ? await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] })
    : await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] })
  if (result.canceled || result.filePaths.length === 0) return null
  await setSetting(VAULT_SETTING, result.filePaths[0])
  await writeSystemLog({ source: 'files', message: `Vault folder set to ${result.filePaths[0]}` })
  return vaultInfo()
}
