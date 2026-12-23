# Typeimals roadmap

This is a living list, roughly in priority order. The original design brief and first architecture plan are kept in [`docs/`](docs/) for reference.

## 1. Before going public

These are the things to settle before the repository is made public.

- [ ] **Choose a license.** The code needs one (MIT is a common, simple choice). The artwork can be licensed separately, for example CC BY-NC 4.0, if the art should not be reused commercially.
- [ ] **Decide how to describe the artwork.** The sprites, logo and mockups appear to be AI-generated (one sprite sheet carries Google C2PA provenance data). That is fine to ship, but say so in the README, and note that AI-only images may not be protected by copyright in some places, so an art license may not hold up.
- [ ] **Update Electron and audit dependencies.** `npm audit` reports 4 high and 1 moderate issues, mostly in Electron 39 (current is 45) and its build tools.
- [ ] **Add continuous integration.** A GitHub Actions workflow that runs `npm run lint`, `npm run typecheck` and a build on pull requests.
- [ ] **Add community files:** `CONTRIBUTING.md`, a code of conduct, and issue templates.
- [ ] **Add a screenshot or GIF** of the pet typing to the README.
- [ ] **GitHub Pages site** with a short pitch, the GIF, and download links.

## 2. Make the prototype solid

Bugs and rough edges in what already exists.

- [ ] **Drag area does not match the pet.** `checkHit` in `GameRenderer` uses a fixed circle (60 px, 150 px from the bottom) that ignores the size setting, so on small or medium the pet is hard to grab.
- [ ] **Accessibility onboarding on macOS.** If permission is missing, the hook now logs an error, but the user sees nothing. Show a friendly prompt with a button that opens System Settings, and start the hook once permission is granted, without a restart.
- [ ] **Sound effects toggle does nothing** and is not saved. Either add sounds or hide the toggle for now.
- [ ] **Unused STARTING state.** The state machine never enters `STARTING`; typing just alternates frames 2 and 3. Use it as a short transition on the first keystroke after idle.
- [ ] **Clean up assets.** The cat sprite sheet is a JPEG with a background and is not in the animal picker; the dog has leftover `spritesheet.jpg` and a 3.6 MB `.psd`. Decide whether source files live in the repo (maybe with Git LFS) or elsewhere.
- [ ] **Validate IPC input.** The renderer can write any key to the settings store; restrict it to known settings.
- [ ] **Remember the pet's position** between launches.
- [ ] **Multi-monitor and high-DPI checks.**
- [ ] **Code signing and notarisation** for macOS and Windows so builds open without warnings.
- [ ] **Basic tests** for the WPM calculation and animation state machine.

## 3. Core gameplay

The ideas from the original design brief.

- [ ] **Progression and unlocks.** Keystroke milestones unlock accessories, outfits and animations.
- [ ] **Layered sprites.** Draw accessories as separate layers on top of the base animal, relying on consistent head and paw positions across frames.
- [ ] **More animals.** Concept sketches already exist for a bear, cat, fish, hedgehog and raccoon in `mockups/`.
- [ ] **Animal moods.** The dog concept sheet includes happy, sad and angry faces that could react to typing streaks or breaks.
- [ ] **Sound effects and optional notifications** for milestones.
- [ ] **Stats view:** today's keystrokes, best WPM, streaks.

## 4. Later

- [ ] **Steam release:** achievements, stats and cloud saves through `steamworks.js` (already wired in, off by default).
- [ ] **Content packs:** a folder format so new animals and accessories can be added without code changes, which also opens the door to community-made animals and optional paid packs.
- [ ] **Auto-updates** through GitHub Releases.
- [ ] **Localisation.**
