<div align="center">
  <img src="src/renderer/src/assets/logo.jpg" alt="Typeimals Logo" width="200" style="border-radius: 20px; margin-bottom: 20px;" />
  <h1>Typeimals</h1>
  <p><em>Your desktop typing companion.</em></p>
</div>

---

**Typeimals** is a fun and interactive desktop application that brings a virtual typing companion to your screen. Built with Electron, React, and TypeScript, it places a cute animated pet (like a dog or raccoon) on your desktop that types along with you in real-time as you work in any application.

## 🌟 Features

- **Global Typing Detection:** Uses low-level system keyboard hooks (`uiohook-napi`) to detect every keystroke you make across your entire OS.
- **Dynamic Animations:** Your pet sits idle when you rest, types when you type, and aggressively smashes the keyboard if your Words Per Minute (WPM) exceeds 60!
- **Retro Score Counter:** An arcade-style LED score overlay keeps track of your total lifetime keystrokes.
- **Customizable Pets:** Choose between different animals (Dog, Raccoon) in the settings.
- **Scalable Size:** Adjust your pet's size (Small, Medium, Large) to fit perfectly on your screen without taking up too much space.
- **Draggable & Transparent:** The app window is fully transparent and frameless. Click and drag the animal to place it anywhere on your desktop.
- **Always on Top:** Toggle the option to keep your pet visible above all other windows.
- **Persistent Data:** Your settings and total keystroke score are securely saved to your local disk and restored on launch using `electron-store`.
- **Steamworks Ready:** Scaffolded with `steamworks.js` for future Steam achievements and rich presence integration.

## 🛠 Tech Stack

- **Frameworks:** [Electron](https://www.electronjs.org/), [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **Build Tool:** [electron-vite](https://electron-vite.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Animations:** [Framer Motion](https://www.framer.com/motion/) & HTML5 Canvas API
- **System Hooks:** [uiohook-napi](https://github.com/vespakoen/uiohook-napi)

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm

### Installation

1. Clone the repository and install the dependencies:
   ```bash
   npm install
   ```

2. Run the application in development mode:
   ```bash
   npm run dev
   ```

### Building for Production

Typeimals can be packaged into a standalone executable for your operating system using `electron-builder`.

```bash
# For macOS (.dmg, .app)
npm run build:mac

# For Windows (.exe)
npm run build:win

# For Linux (.AppImage)
npm run build:linux
```

*Note: The generated binaries will be placed in the `dist` folder.*

## ⚙️ How it Works

- **Main Process:** Handles the Electron window lifecycle, tray icon, IPC routing, persistent storage, and the global `uiohook-napi` keyboard listener.
- **Preload Script:** Exposes secure APIs to the renderer for resizing the window, changing settings, and listening to keystroke events.
- **Renderer Process:** Powers the React UI. The `GameRenderer` class handles the highly-optimized Canvas API sprite drawing and frame calculations for the pet animations.

## 📝 License

All rights reserved.
