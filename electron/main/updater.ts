import { app } from 'electron'
import * as updaterPkg from 'electron-updater'
import { getMainWindow } from './window'

/**
 * Auto-update framework. Wired and ready: when the app is packaged and a publish
 * feed is configured (electron-builder `publish`), it checks for updates on
 * launch and notifies the renderer. No-ops in development.
 *
 * electron-updater is required lazily so its eager `autoUpdater` getter never
 * runs in development (where there is no update feed and no packaged app).
 */
export function initAutoUpdater(): void {
  if (!app.isPackaged) return

  // Accessing the getter here (not at import time) keeps it from constructing in dev.
  const { autoUpdater } = updaterPkg

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  const notify = (channel: string, payload?: unknown) => {
    getMainWindow()?.webContents.send(channel, payload)
  }

  autoUpdater.on('update-available', (info) => notify('updater:available', info))
  autoUpdater.on('update-downloaded', (info) => notify('updater:downloaded', info))
  autoUpdater.on('error', (err) => notify('updater:error', { message: err.message }))

  autoUpdater.checkForUpdates().catch(() => {
    /* no publish feed configured — expected in local builds */
  })
}
