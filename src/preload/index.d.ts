import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      onKeystroke: (
        callback: (data: { key: number; count: number; wpm: number }) => void
      ) => () => void
      setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }) => void
      setAlwaysOnTop: (isAlwaysOnTop: boolean) => void
      setAnimal: (animalId: string) => void
      setScale: (scale: string) => void
      resizeWindow: (width: number, height: number) => void
      store: {
        get: (key: string) => Promise<any>
        set: (key: string, val: any) => void
      }
      onSetAnimal: (callback: (animalId: string) => void) => () => void
      onSetScale: (callback: (scale: string) => void) => () => void
    }
  }
}
