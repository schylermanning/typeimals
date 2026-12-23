import { contextBridge } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

import { ipcRenderer, IpcRendererEvent } from 'electron'

// Custom APIs for renderer
const api = {
  onKeystroke: (callback: (data: { key: number; count: number; wpm: number }) => void) => {
    const listener = (_event: IpcRendererEvent, data: any) => callback(data)
    ipcRenderer.on('on-keystroke', listener)
    return () => ipcRenderer.removeListener('on-keystroke', listener)
  },
  setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }) => {
    ipcRenderer.send('set-ignore-mouse-events', ignore, options)
  },
  setAlwaysOnTop: (isAlwaysOnTop: boolean) => {
    ipcRenderer.send('set-always-on-top', isAlwaysOnTop)
  },
  setAnimal: (animalId: string) => {
    ipcRenderer.send('set-animal', animalId)
  },
  setScale: (scale: string) => {
    ipcRenderer.send('set-scale', scale)
  },
  resizeWindow: (width: number, height: number) => {
    ipcRenderer.send('resize-window', width, height)
  },
  store: {
    get: (key: string) => ipcRenderer.invoke('store-get', key),
    set: (key: string, val: any) => ipcRenderer.send('store-set', key, val)
  },
  onSetAnimal: (callback: (animalId: string) => void) => {
    const listener = (_event: any, value: string) => callback(value)
    ipcRenderer.on('on-set-animal', listener)
    return () => {
      ipcRenderer.removeListener('on-set-animal', listener)
    }
  },
  onSetScale: (callback: (scale: string) => void) => {
    const listener = (_event: any, value: string) => callback(value)
    ipcRenderer.on('on-set-scale', listener)
    return () => {
      ipcRenderer.removeListener('on-set-scale', listener)
    }
  }
}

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
