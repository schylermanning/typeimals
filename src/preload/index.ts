import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

export interface KeystrokeEvent {
  count: number
  wpm: number
}

export interface PermissionStatus {
  granted: boolean
  hookActive: boolean
  platform: string
  /** True when running from the source folder rather than a packaged app. */
  fromSource: boolean
}

type StoreValue = string | number | boolean

function subscribe<T>(channel: string, callback: (value: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, value: T): void => callback(value)
  ipcRenderer.on(channel, listener)
  return () => {
    ipcRenderer.removeListener(channel, listener)
  }
}

// Custom APIs for renderer
const api = {
  onKeystroke: (callback: (data: KeystrokeEvent) => void) =>
    subscribe<KeystrokeEvent>('on-keystroke', callback),
  setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }): void => {
    ipcRenderer.send('set-ignore-mouse-events', ignore, options)
  },
  setAlwaysOnTop: (isAlwaysOnTop: boolean): void => {
    ipcRenderer.send('set-always-on-top', isAlwaysOnTop)
  },
  setAnimal: (animalId: string): void => {
    ipcRenderer.send('set-animal', animalId)
  },
  setScale: (scale: string): void => {
    ipcRenderer.send('set-scale', scale)
  },
  resizeWindow: (width: number, height: number): void => {
    ipcRenderer.send('resize-window', width, height)
  },
  resetScore: (): void => {
    ipcRenderer.send('reset-score')
  },
  getPermissionStatus: (): Promise<PermissionStatus> => ipcRenderer.invoke('permission-status'),
  openAccessibilitySettings: (): void => {
    ipcRenderer.send('open-accessibility-settings')
  },
  relaunch: (): void => {
    ipcRenderer.send('relaunch-app')
  },
  onPermissionChange: (callback: (status: PermissionStatus) => void) =>
    subscribe<PermissionStatus>('on-permission-change', callback),
  store: {
    get: (key: string): Promise<StoreValue | undefined> => ipcRenderer.invoke('store-get', key),
    set: (key: string, val: StoreValue): void => ipcRenderer.send('store-set', key, val)
  },
  onSetAnimal: (callback: (animalId: string) => void) =>
    subscribe<string>('on-set-animal', callback),
  onSetScale: (callback: (scale: string) => void) => subscribe<string>('on-set-scale', callback)
}

export type TypeimalsAPI = typeof api

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
