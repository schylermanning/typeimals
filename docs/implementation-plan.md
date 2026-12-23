# Typeimals Implementation Plan

Based on the requirements outlined in the project overview, here is the proposed initial scaffolding and architectural plan for Typeimals.

## 1. Framework Recommendation: Electron

**Recommendation:** I strongly recommend using **Electron** (with TypeScript and a modern bundler like Vite) for this project. 

**Why?**
* **Global Keystroke Tracking:** Tracking *every* keystroke globally (not just registered shortcuts) requires native OS-level hooks. Node.js (which powers Electron's main process) has mature native modules like `uiohook-napi` that handle this seamlessly on both Windows and macOS. Tauri can do this via Rust, but it requires writing and maintaining custom platform-specific Rust code for hooks, which slows down development if your primary language is TypeScript.
* **Transparent Overlays:** Electron has robust, long-standing support for frameless, transparent, click-through windows (`transparent: true`, `frame: false`, `setIgnoreMouseEvents`). This is critical for a desktop pet that sits on top of other applications.
* **Steam Integration:** The `steamworks.js` library makes integrating the Steamworks SDK (achievements, stats, cloud saves) incredibly easy in Electron.
* **Rapid Prototyping:** The ecosystem for React/Vue within Electron is vast, making UI development for settings and tutorials very fast.

## 2. Setup Commands

We will use `electron-vite`, a fast build tooling created specifically for Electron. We will also install `uiohook-napi` for global keyboard listening and `electron-store` for data persistence (auto-saving).

```bash
# 1. Scaffold the project using electron-vite (choose React or Vanilla TS, we'll assume React for UI)
npm create @quick-start/electron@latest typeimals -- --template react-ts

# 2. Navigate into the project
cd typeimals

# 3. Install core dependencies
npm install

# 4. Install native global keyboard hook library
npm install uiohook-napi

# 5. Install local storage solution for data persistence
npm install electron-store

# 6. Install an animation library (optional, but good for UI transitions)
npm install framer-motion

# 7. Start the development server
npm run dev
```

## 3. Folder Structure

Here is a logical organization for the project, keeping the modular asset system in mind:

```text
typeimals/
├── build/                        # Assets used for the final executable (icons, etc.)
├── src/
│   ├── main/                     # ELECTRON MAIN PROCESS (Node.js backend)
│   │   ├── index.ts              # Main entry point, window creation
│   │   ├── input/                # Global keystroke hooking logic (uiohook-napi)
│   │   │   └── keyboardHook.ts
│   │   ├── store/                # Data persistence logic (electron-store)
│   │   │   └── saveManager.ts
│   │   ├── ipc/                  # IPC handlers (communication between main & renderer)
│   │   │   └── handlers.ts
│   │   └── tray/                 # System tray configuration
│   │       └── trayMenu.ts
│   ├── preload/                  # PRELOAD SCRIPT
│   │   └── index.ts              # Context bridge (exposes safe APIs to renderer)
│   └── renderer/                 # ELECTRON RENDERER PROCESS (Frontend UI & Game)
│       ├── index.html            # Main HTML file
│       ├── src/
│       │   ├── assets/           # Game Assets
│       │   │   ├── animals/      # Base animal sprite sheets
│       │   │   │   └── cat/
│       │   │   │       └── spritesheet.png
│       │   │   ├── accessories/  # Hats, glasses, etc. (Modular)
│       │   │   └── audio/        # Sound effects (typing sounds, notifications)
│       │   ├── components/       # React UI Components (Settings, Tutorial)
│       │   ├── game/             # Core Game Rendering Logic
│       │   │   ├── engine.ts     # Main game loop and state management
│       │   │   ├── renderer.ts   # HTML Canvas drawing logic for sprites
│       │   │   └── animal.ts     # Animal class managing animation states
│       │   ├── styles/           # Global CSS/SCSS
│       │   └── App.tsx           # Root React component (Routes to Game or Settings)
├── electron.vite.config.ts       # Build configuration
├── package.json
└── tsconfig.json
```

## 4. Core Architecture Plan

### OS-Level Global Keyboard Hook
* **Where:** Electron Main Process (`src/main/input/keyboardHook.ts`).
* **How:** We will use `uiohook-napi`. The main process will start a listener that increments the global keystroke counter and calculates typing speed (WPM) to determine if the animal should enter the "Aggressive typing" state.
* **Communication:** The main process will send IPC (Inter-Process Communication) messages to the Renderer process (`webContents.send`) every time a key is pressed, or batch them slightly for performance, allowing the renderer to trigger the typing animation.

### Transparent Window Rendering
* **Where:** Electron Main Process (`src/main/index.ts`).
* **How:** The `BrowserWindow` will be configured with:
  * `transparent: true`
  * `frame: false`
  * `alwaysOnTop: true` (toggleable via settings)
  * `skipTaskbar: true` (so it lives only on the screen and system tray)
  * We will use `win.setIgnoreMouseEvents(true, { forward: true })` so clicks pass through the transparent areas of the pet, but we can still click on the pet itself if we add interactive elements later.

### Modular Layered Sprite Rendering System
* **Where:** Electron Renderer Process (`src/renderer/src/game/renderer.ts`).
* **How:** We will use an **HTML5 `<canvas>`** element rather than DOM nodes.
  * **Why Canvas?** Canvas is highly performant for rendering stacked 2D images and animations at 60fps without burdening the DOM.
  * **Layering System:** The renderer will have a draw loop (`requestAnimationFrame`). It will draw layers in a specific Z-index order:
    1. Base Animal Body (Current frame from sprite sheet)
    2. Universal Accessories (e.g., glasses)
    3. Specific Clothing (e.g., shirt)
  * Since the prompt dictates that "The animal's head and hands must remain in the exact same relative position across all frames," stacking accessory sprites on top of the base sprite sheet will be straightforward.
  * The rendering engine will simply read the current state (Idle, Starting, Typing, Aggressive) and draw the corresponding frame (1-4) from the spritesheet.

## Open Questions

1. **Window Draggability:** Should the user be able to click and drag the animal around the screen? (If yes, we need to handle CSS `-webkit-app-region: drag` or custom mouse events on the canvas).
2. **Settings UI:** Should the settings open in a separate Electron window, or as a full-screen overlay/modal within the transparent pet window? (A separate standard window is usually better for background utilities).
3. **Steam Integration Timing:** Do you want to set up the Steamworks SDK scaffolding now, or leave placeholders and implement it later in development?

## Next Steps

If you approve of this architecture and framework choice, I can proceed with running the setup commands, scaffolding the directory structure, and implementing the core main/renderer IPC pipeline to get a transparent window on screen.
