import { BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import { store } from './services/store'
import { startMetricsBroadcast, stopMetricsBroadcast } from './services/system-metrics'

let mainWindow: BrowserWindow | null = null

export function getMainWindow(): BrowserWindow | null {
  return mainWindow
}

export function createMainWindow(): BrowserWindow {
  const bounds = store.get('windowBounds')

  mainWindow = new BrowserWindow({
    width: bounds?.width ?? 1440,
    height: bounds?.height ?? 900,
    x: bounds?.x,
    y: bounds?.y,
    minWidth: 1100,
    minHeight: 720,
    show: false,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0a0e1a',
    // Translucent acrylic blur behind the window on Windows 11.
    backgroundMaterial: 'acrylic',
    title: 'Titan Control Center',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  // Persist window size/position.
  const saveBounds = () => {
    if (!mainWindow || mainWindow.isMaximized()) return
    store.set('windowBounds', mainWindow.getBounds())
  }
  mainWindow.on('resized', saveBounds)
  mainWindow.on('moved', saveBounds)

  // Broadcast maximize state so the custom title bar can update its icon.
  const sendState = () => {
    mainWindow?.webContents.send('window:state', { maximized: mainWindow.isMaximized() })
  }
  mainWindow.on('maximize', sendState)
  mainWindow.on('unmaximize', sendState)

  // Pause the 1 Hz system-metrics sampling loop whenever the window is not
  // visible (minimized or hidden to tray). No point burning CPU on telemetry
  // nobody can see; it resumes the moment the window comes back.
  mainWindow.on('minimize', stopMetricsBroadcast)
  mainWindow.on('hide', stopMetricsBroadcast)
  mainWindow.on('restore', startMetricsBroadcast)
  mainWindow.on('show', startMetricsBroadcast)

  // External links open in the OS browser, never inside the app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) {
    void mainWindow.loadURL(devUrl)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return mainWindow
}
