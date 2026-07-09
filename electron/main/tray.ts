import { app, Menu, Tray, nativeImage, BrowserWindow } from 'electron'
import { getMainWindow } from './window'

let tray: Tray | null = null

// A small embedded "T" glyph so the tray works without external asset files.
const TRAY_ICON_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAU0lEQVR42mNgGAWjYBSMglEwCkbBKBgFo2AUjIJRMApGwSgYBaNgFIyCUTAKRsEoGAWjYBSMglEwCkbBKBgFo2AUjIJRMApGwSgYBaNgFAwbAAD8xQH/Wm1bAAAAAElFTkSuQmCC'

export function createTray(): void {
  if (tray) return
  const icon = nativeImage.createFromDataURL(TRAY_ICON_DATA_URL)
  tray = new Tray(icon)
  tray.setToolTip('Titan Control Center')

  const show = () => {
    const win = getMainWindow()
    if (win) {
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
    }
  }

  const menu = Menu.buildFromTemplate([
    { label: 'Open Titan Control Center', click: show },
    {
      label: 'Toggle Window',
      click: () => {
        const win = getMainWindow()
        if (!win) return
        win.isVisible() ? win.hide() : show()
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit()
      }
    }
  ])
  tray.setContextMenu(menu)
  tray.on('double-click', show)
}

export function ensureWindowOnActivate(): void {
  if (BrowserWindow.getAllWindows().length === 0) return
  getMainWindow()?.show()
}
