import { app, shell, BrowserWindow, ipcMain, Tray, Menu, systemPreferences } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import trayIcon from '../../resources/tray.png?asset'
import {
  setupKeyboardHook,
  teardownKeyboardHook,
  getKeystrokeCount,
  resetKeystrokeCount,
  isKeyboardHookActive
} from './input/keyboardHook'
import steamworks from 'steamworks.js'
import Store from 'electron-store'

// electron-store is ESM-only; depending on how it is bundled the class may sit on `.default`.
const StoreClass = (Store as unknown as { default?: typeof Store }).default ?? Store

const store = new StoreClass({
  defaults: {
    score: 0,
    activeScale: 'large',
    activeAnimal: 'dog',
    alwaysOnTop: true
  }
})

// The raccoon's id was misspelled "racoon" in early builds.
if (store.get('activeAnimal') === 'racoon') store.set('activeAnimal', 'raccoon')

let tray: Tray | null = null
let mainWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null

// Steam integration is opt-in: set TYPEIMALS_STEAM_APP_ID to enable it.
// (480 is Valve's public "Spacewar" test app ID.)
const steamAppId = Number(process.env['TYPEIMALS_STEAM_APP_ID'])
if (steamAppId) {
  try {
    steamworks.init(steamAppId)
    console.log(`Steamworks initialized with app ID ${steamAppId}`)
  } catch (e) {
    console.error('Steamworks failed to initialize (is Steam running?)', e)
  }
}

// Persist the score at most every few seconds instead of on every keystroke.
const SCORE_SAVE_INTERVAL_MS = 5000
let scoreSaveTimer: NodeJS.Timeout | null = null

function scheduleScoreSave(): void {
  if (scoreSaveTimer) return
  scoreSaveTimer = setTimeout(() => {
    scoreSaveTimer = null
    store.set('score', getKeystrokeCount())
  }, SCORE_SAVE_INTERVAL_MS)
}

function flushScoreSave(): void {
  if (scoreSaveTimer) {
    clearTimeout(scoreSaveTimer)
    scoreSaveTimer = null
  }
  store.set('score', getKeystrokeCount())
}

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 350,
    height: 450,
    show: false,
    autoHideMenuBar: true,
    transparent: true,
    frame: false,
    alwaysOnTop: store.get('alwaysOnTop') as boolean,
    skipTaskbar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow?.setIgnoreMouseEvents(true, { forward: true })

  mainWindow?.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow?.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow?.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow?.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function createSettingsWindow(): void {
  if (settingsWindow) {
    settingsWindow.show()
    settingsWindow.focus()
    return
  }

  settingsWindow = new BrowserWindow({
    width: 640,
    height: 720,
    title: 'Typeimals',
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  settingsWindow.on('ready-to-show', () => {
    settingsWindow?.show()
  })

  settingsWindow.on('closed', () => {
    settingsWindow = null
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    settingsWindow.loadURL(`${process.env['ELECTRON_RENDERER_URL']}#settings`)
  } else {
    settingsWindow.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'settings' })
  }
}

// ---- Keyboard access (macOS Accessibility permission) ----

const ACCESSIBILITY_SETTINGS_URL =
  'x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility'

let permissionPoll: NodeJS.Timeout | null = null

function hasKeyboardAccess(): boolean {
  if (process.platform !== 'darwin') return true
  return systemPreferences.isTrustedAccessibilityClient(false)
}

function permissionStatus(): { granted: boolean; hookActive: boolean; platform: string } {
  return {
    granted: hasKeyboardAccess(),
    hookActive: isKeyboardHookActive(),
    platform: process.platform
  }
}

function broadcastPermissionStatus(): void {
  const status = permissionStatus()
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send('on-permission-change', status)
  }
  updateTrayMenu()
}

function startKeyboardHook(): void {
  if (!mainWindow || isKeyboardHookActive()) return
  const initialScore = (store.get('score') as number) || 0
  setupKeyboardHook(mainWindow, initialScore, scheduleScoreSave)
}

// Start the hook now if we can; otherwise show the onboarding screen and
// keep checking until the user grants access, then start without a restart.
function ensureKeyboardAccess(): void {
  if (hasKeyboardAccess()) {
    startKeyboardHook()
    broadcastPermissionStatus()
    return
  }

  createSettingsWindow()
  if (permissionPoll) return
  permissionPoll = setInterval(() => {
    if (!hasKeyboardAccess()) return
    if (permissionPoll) clearInterval(permissionPoll)
    permissionPoll = null
    startKeyboardHook()
    broadcastPermissionStatus()
  }, 1500)
}

function updateTrayMenu(): void {
  if (!tray) return
  const needsAccess = !isKeyboardHookActive()
  const contextMenu = Menu.buildFromTemplate([
    ...(needsAccess
      ? [
          { label: 'Keyboard access needed…', click: () => createSettingsWindow() },
          { type: 'separator' as const }
        ]
      : []),
    { label: 'Settings', click: () => createSettingsWindow() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ])
  tray.setContextMenu(contextMenu)
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.typeimals.app')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  ipcMain.on('set-ignore-mouse-events', (event, ignore, options) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win) {
      win.setIgnoreMouseEvents(ignore, options)
    }
  })

  ipcMain.on('set-always-on-top', (_event, isAlwaysOnTop) => {
    if (mainWindow) {
      mainWindow.setAlwaysOnTop(isAlwaysOnTop)
    }
  })

  ipcMain.on('set-animal', (_event, animalId) => {
    if (mainWindow) {
      mainWindow.webContents.send('on-set-animal', animalId)
    }
  })

  ipcMain.on('set-scale', (_event, scale) => {
    if (mainWindow) {
      mainWindow.webContents.send('on-set-scale', scale)
    }
  })

  ipcMain.on('resize-window', (_event, width, height) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setSize(width, height)
    }
  })

  ipcMain.handle('store-get', (_event, key) => {
    return store.get(key)
  })

  ipcMain.on('store-set', (_event, key, val) => {
    store.set(key, val)
  })

  ipcMain.on('reset-score', () => {
    resetKeystrokeCount()
    flushScoreSave()
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('on-keystroke', { count: 0, wpm: 0 })
    }
  })

  ipcMain.handle('permission-status', () => permissionStatus())

  ipcMain.on('open-accessibility-settings', () => {
    if (process.platform !== 'darwin') return
    // Passing true adds Typeimals to the Accessibility list (and shows the
    // system prompt the first time); then jump straight to that pane.
    systemPreferences.isTrustedAccessibilityClient(true)
    shell.openExternal(ACCESSIBILITY_SETTINGS_URL)
  })

  ipcMain.on('relaunch-app', () => {
    app.relaunch()
    app.quit()
  })

  createWindow()

  // Setup system tray
  tray = new Tray(trayIcon)
  tray.setToolTip('Typeimals')
  updateTrayMenu()

  ensureKeyboardAccess()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('will-quit', () => {
  teardownKeyboardHook()
  flushScoreSave()
})
