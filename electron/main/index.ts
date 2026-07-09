import { app, BrowserWindow, session } from 'electron'
import { createMainWindow, getMainWindow } from './window'
import { createTray } from './tray'
import { initAutoUpdater } from './updater'
import { registerIpcHandlers } from './ipc'
import { startMetricsBroadcast, stopMetricsBroadcast, sampleMetrics } from './services/system-metrics'
import { disconnectDb } from './services/db'
import { writeSystemLog } from './services/activity-service'

// Single-instance lock — focus the existing window instead of opening a second.
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const win = getMainWindow()
    if (win) {
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
    }
  })

  app.whenReady().then(async () => {
    hardenSession()
    registerIpcHandlers()

    createMainWindow()
    createTray()
    initAutoUpdater()

    // Prime a first metrics sample so the dashboard has CPU/RAM immediately,
    // then start the 1Hz broadcast loop.
    await sampleMetrics().catch(() => undefined)
    startMetricsBroadcast()
    await writeSystemLog({ source: 'system', message: 'Application started.' }).catch(() => undefined)

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
    })
  })
}

/** Applies process-wide security hardening before any window loads. */
function hardenSession(): void {
  // Block all permission requests (camera, geolocation, etc.) — this app needs none.
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false))

  // Prevent navigation away from the app and creation of arbitrary child windows.
  app.on('web-contents-created', (_e, contents) => {
    contents.on('will-navigate', (event, url) => {
      const allowed = process.env['ELECTRON_RENDERER_URL']
      if (allowed && url.startsWith(allowed)) return
      if (url.startsWith('file://')) return
      event.preventDefault()
    })
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    stopMetricsBroadcast()
    app.quit()
  }
})

app.on('before-quit', async () => {
  stopMetricsBroadcast()
  await disconnectDb().catch(() => undefined)
})
