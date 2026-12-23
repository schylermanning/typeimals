<div align="center">
  <img src="src/renderer/src/assets/logo.jpg" alt="Typeimals logo" width="200" />
  <h1>Typeimals</h1>
  <p><em>A desktop pet that types along with you.</em></p>
</div>

<p align="center">
  <img src="docs/images/typeimals.gif" alt="Six Typeimals, a bear, cat, dog, fish, hedgehog and raccoon, typing on little keyboards" width="760" />
</p>

---

**Typeimals** puts a small hand-drawn animal on your desktop with its own little keyboard. Whenever you type, in any app, it types too. Type fast enough and it starts pounding the keys. Every keystroke adds to a retro arcade-style score.

The animals are based on **original artwork by Schyler Manning**.

> **Status:** early prototype. It runs on macOS and should run on Windows and Linux, but there are no releases yet. See the [roadmap](ROADMAP.md) and [issues](https://github.com/schylermanning/typeimals/issues) for what is planned.

## Features

- **Types when you type.** A global keyboard listener ([`uiohook-napi`](https://github.com/SnosMe/uiohook-napi)) notices keystrokes in every app.
- **Four animation states:** idle, starting, typing, and aggressive typing (above roughly 60 WPM, with a screen shake).
- **Lifetime score:** an LED-style counter of every keystroke you have made, saved between launches.
- **Pick your pet:** bear, cat, dog, fish, hedgehog, or raccoon, in small, medium, or large.
- **Stays out of the way:** a transparent, frameless window that clicks pass through. Drag the pet to move it, and choose whether it stays on top of other windows.
- **Tray menu:** settings, a short tutorial, and quit live in the system tray / menu bar.

## Privacy

**Typeimals never records, saves or sends what you type.**

To react to your typing it has to hear about key presses from your whole system (on macOS that is what the Accessibility permission is for), so here is exactly what happens to them:

- Each time the operating system reports a key press, Typeimals adds one to a counter and notes the time, to work out your typing speed. It ignores which key it was. Nothing about the key is kept, logged or passed on, and the pet window only ever receives the count and the speed (an automated test checks this).
- The only things saved are your score and settings, in a local file managed by [`electron-store`](https://github.com/sindresorhus/electron-store).
- Typeimals has no analytics or tracking and makes **no network requests**. (Optional Steam integration is off unless you turn it on, see below.)

The keyboard code is short and lives in [`src/main/input/keyboardHook.ts`](src/main/input/keyboardHook.ts) if you would like to check.

## Install the beta

Typeimals is in **public beta**. Download it from the [releases page](https://github.com/schylermanning/typeimals/releases/latest).

- **macOS:** download the `.dmg` for your Mac (`arm64` for Apple silicon, `x64` for Intel) and drag Typeimals into Applications. If macOS says it can't check the app for malware, open _System Settings → Privacy & Security_ and click **Open Anyway** (once per version). Then turn on Typeimals under **Accessibility** when asked.
- **Windows:** run the `-setup.exe`. If SmartScreen appears, click **More info → Run anyway**.
- **Linux:** run the `.AppImage` or install the `.deb` (X11 session needed).

Beta builds aren't signed with an Apple Developer ID yet, which is why the extra macOS step is needed.

## Releasing

Push a tag such as `v0.1.0-beta.1`. The [release workflow](.github/workflows/release.yml) builds every platform and attaches the files to a **draft** GitHub Release, which goes public only when you publish it. Mac builds are ad-hoc signed unless these repository secrets are set, in which case they are signed and notarised: `MAC_CERTIFICATE_P12_BASE64`, `MAC_CERTIFICATE_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` and `APPLE_TEAM_ID`.

## Getting started

### Prerequisites

- Node.js 22.12 or newer, and npm
- **Linux:** X11 development headers for the keyboard hook, e.g. on Debian/Ubuntu `sudo apt install libx11-dev libxtst-dev libxt-dev libxinerama-dev libx11-xcb-dev libxkbcommon-dev libxkbcommon-x11-dev libxkbfile-dev libxrandr-dev libxfixes-dev libxi-dev`
- **macOS:** the app needs **Accessibility** permission to see keystrokes. If it is missing, the settings window opens with a button that takes you to _System Settings → Privacy & Security → Accessibility_; turn Typeimals on and the pet starts typing, no restart needed. When you run it from source (`npm run dev` or `npm start`), macOS lists it as **Electron** (or as your terminal), so turn that switch on instead. After you rebuild the packaged app, an old Typeimals switch can stay on without working: remove it with the minus button and add the new copy.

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

| Command             | What it does                                                                                        |
| ------------------- | --------------------------------------------------------------------------------------------------- |
| `npm run lint`      | ESLint                                                                                              |
| `npm run typecheck` | TypeScript checks for main and web                                                                  |
| `npm run format`    | Prettier                                                                                            |
| `npm test`          | Unit tests (Vitest)                                                                                 |
| `npm run test:e2e`  | Builds and launches the real app with Playwright to test every animal, animation, setting and reset |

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

![All six animals in their four frames](docs/images/sprite-grid.png)

The same four frames are also saved one per file in `animals/<name>/frames/` (`1-idle.png`, `2-starting.png`, `3-typing.png`, `4-aggressive.png`). Every frame of every animal is 316×318 px with the keyboard in the same spot.

Keep the head and keyboard in the same place in every frame so the animation does not jitter. Then add the animal to [`src/renderer/src/game/animals.ts`](src/renderer/src/game/animals.ts).

The current sheets are generated from the concept art in [`mockups/`](mockups/), which is based on Schyler Manning's original drawings (the 2×2 typing grid in each image is used). A single pose can be replaced by dropping a cell-sized image in `mockups/edits/`; the dog's aggressive pose is built this way by `scripts/make_dog_aggressive.py`.

```bash
python3 -m pip install pillow numpy
python3 scripts/make_dog_aggressive.py
python3 scripts/make_spritesheets.py
```

### Steam (optional)

[`steamworks.js`](https://github.com/ceifa/steamworks.js) is wired in for future achievements and stats, but it stays off unless you set an app ID:

```bash
TYPEIMALS_STEAM_APP_ID=480 npm run dev   # 480 is Valve's public test app
```

## Tech stack

[Electron](https://www.electronjs.org/), [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [electron-vite](https://electron-vite.org/), [Tailwind CSS v4](https://tailwindcss.com/), [Framer Motion](https://motion.dev/), and the Canvas API.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Open work is tracked in [GitHub issues](https://github.com/schylermanning/typeimals/issues); [good first issues](https://github.com/schylermanning/typeimals/labels/good%20first%20issue) are a nice place to start.

## License

- **Code:** [MIT](LICENSE).
- **Artwork** (sprites, logo, icons and mockups): [CC BY-NC 4.0](LICENSE-ART.md). The characters are based on Schyler Manning's original artwork; the final images were generated from those drawings with AI image tools.
