# Contributing to Typeimals

Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).

Thanks for your interest! Typeimals is a small hobby project, so issues and pull requests are
welcome, but replies may take a little while.

## Getting set up

```bash
npm install
npm run dev
```

On macOS, grant Accessibility access when the app asks (see the README).

## Before you open a pull request

```bash
npm run lint
npm run typecheck
npm test          # unit tests (fast)
npm run test:e2e  # launches the real app a few times
```

CI runs the same checks on every pull request.

## Good places to start

Open work is tracked in [GitHub issues](https://github.com/schylermanning/typeimals/issues). Bugs and small polish items are the easiest way in.

## Artwork

The code is MIT licensed, but the artwork is under a separate license (see
[LICENSE-ART.md](LICENSE-ART.md)). New animals are very welcome. Please only submit art you made
yourself and are happy to license the same way.

## Privacy

Typeimals listens to the whole keyboard, so it has to stay trustworthy. Pull requests must not
record which keys are pressed, store typed text, or add network requests.
