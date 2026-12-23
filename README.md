<div align="center">
  <img src="src/renderer/src/assets/logo.jpg" alt="Typeimals logo" width="200" />
  <h1>Typeimals</h1>
  <p><em>A desktop pet that types along with you.</em></p>
</div>

---

**Typeimals** puts a small hand-drawn animal on your desktop with its own little keyboard. Whenever you type, in any app, it types too. Type fast enough and it starts pounding the keys. Every keystroke adds to a retro arcade-style score.

> **Status:** early prototype. It runs on macOS and should run on Windows and Linux, but there are no releases yet. See the [roadmap](ROADMAP.md) for what is planned.

## Features

- **Types when you type.** A global keyboard listener ([`uiohook-napi`](https://github.com/SnosMe/uiohook-napi)) notices keystrokes in every app.
- **Four animation states:** idle, starting, typing, and aggressive typing (above roughly 60 WPM, with a screen shake).
- **Lifetime score:** an LED-style counter of every keystroke you have made, saved between launches.
- **Pick your pet:** dog or raccoon for now, in small, medium, or large.
- **Stays out of the way:** a transparent, frameless window that clicks pass through. Drag the pet to move it, and choose whether it stays on top of other windows.
- **Tray menu:** settings, a short tutorial, and quit live in the system tray / menu bar.

## Privacy

Typeimals needs to see keyboard events from your whole system, so it is worth being clear about what it does with them:

- It only **counts** key presses and their timing. It never reads which key you pressed, and never records what you type.
- The only things saved are your score and settings, in a local file managed by [`electron-store`](https://github.com/sindresorhus/electron-store).
- Typeimals makes **no network requests**. (Optional Steam integration is off unless you turn it on, see below.)

The keyboard code is short and lives in [`src/main/input/keyboardHook.ts`](src/main/input/keyboardHook.ts) if you would like to check.

## Getting started

### Prerequisites

- Node.js 20.19 or newer (or 22.12+), and npm
- **macOS:** the app needs **Accessibility** permission to see keystrokes. The first launch opens the prompt; enable it in _System Settings → Privacy & Security → Accessibility_, then restart the app. In development the permission is granted to the Electron binary (or your terminal), not to "Typeimals".

### Run it

```bash
git clone https://github.com/schylermanning/typeimals.git
cd typeimals
npm install
npm run dev
```

### Build a desktop app

```bash
npm run build:mac     # .dmg
npm run build:win     # .exe installer
npm run build:linux   # AppImage, snap, deb
```

Builds land in `dist/`. They are not code-signed yet, so macOS and Windows will warn when you open them.

### Other scripts

| Command             | What it does                       |
| ------------------- | ---------------------------------- |
| `npm run lint`      | ESLint                             |
| `npm run typecheck` | TypeScript checks for main and web |
| `npm run format`    | Prettier                           |

## How it works

- **Main process** (`src/main`): creates the transparent pet window and the settings window, owns the tray menu, runs the global keyboard hook, works out a rolling words-per-minute estimate, and saves the score and settings.
- **Preload** (`src/preload`): exposes a small, typed `window.api` to the renderer over IPC.
- **Renderer** (`src/renderer`): React UI. `GameRenderer` draws the pet on a `<canvas>` from a four-frame sprite sheet and picks the frame from the current typing state. The same page renders the settings view when loaded with `#settings`.

### Sprite sheets

Each animal is one PNG in `src/renderer/src/assets/animals/<name>/spritesheet.png`: four equal-width frames side by side, on a transparent background, in this order:

1. Idle, paws above the keyboard
2. Starting to type
3. Typing
4. Aggressive typing

Keep the head and keyboard in the same place in every frame so the animation does not jitter. Early concept sketches for more animals are in [`mockups/`](mockups/).

### Steam (optional)

[`steamworks.js`](https://github.com/ceifa/steamworks.js) is wired in for future achievements and stats, but it stays off unless you set an app ID:

```bash
TYPEIMALS_STEAM_APP_ID=480 npm run dev   # 480 is Valve's public test app
```

## Tech stack

[Electron](https://www.electronjs.org/), [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [electron-vite](https://electron-vite.org/), [Tailwind CSS v4](https://tailwindcss.com/), [Framer Motion](https://motion.dev/), and the Canvas API.

## Contributing

The project is not open to contributions yet. Once it is, the [roadmap](ROADMAP.md) is the best place to find something to pick up.

## License

Not chosen yet. Until a license is added, all rights are reserved.
