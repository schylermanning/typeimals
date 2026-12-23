import { uIOhook } from 'uiohook-napi';
import { BrowserWindow } from 'electron';

let isHookActive = false;
let keystrokeCount = 0;
let keyTimestamps: number[] = [];

export function setupKeyboardHook(mainWindow: BrowserWindow, initialCount: number = 0) {
  if (isHookActive) return;
  keystrokeCount = initialCount;

  uIOhook.on('keydown', (e) => {
    keystrokeCount++;
    const now = Date.now();
    
    // Add to rolling buffer for WPM calculation
    keyTimestamps.push(now);
    
    // Remove timestamps older than 1 minute (60000 ms)
    keyTimestamps = keyTimestamps.filter(t => now - t <= 60000);
    
    // WPM calculation: (keystrokes per minute) / 5
    const currentWpm = Math.round((keyTimestamps.length) / 5);

    // Send keystroke event to renderer
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send('on-keystroke', {
        key: e.keycode,
        count: keystrokeCount,
        wpm: currentWpm
      });
    }
  });

  uIOhook.start();
  isHookActive = true;
}

export function teardownKeyboardHook() {
  if (isHookActive) {
    uIOhook.stop();
    isHookActive = false;
  }
}
