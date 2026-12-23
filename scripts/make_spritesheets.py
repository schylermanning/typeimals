#!/usr/bin/env python3
"""Build transparent sprite sheets from the concept sheets in mockups/.

Each mockup has four "sitting" poses on top and four typing poses in a
2x2 grid underneath:

    top-left: idle        top-right: starting to type
    bottom-left: typing   bottom-right: fast (aggressive) typing

This script cuts out those four typing poses, removes the paper background,
lines them up on the keyboard, and writes for every animal:

    src/renderer/src/assets/animals/<id>/spritesheet.png   all four frames side by side
    src/renderer/src/assets/animals/<id>/frames/1-idle.png
                                            .../2-starting.png
                                            .../3-typing.png
                                            .../4-aggressive.png

A pose can be replaced by putting a cell-sized image at
mockups/edits/<id>-<frame>.png (see make_dog_aggressive.py).

Every frame of every animal has the same size, with the keyboard in the same
place, so frames can be swapped without any offsets.

Requires Pillow and NumPy:  python3 -m pip install pillow numpy
Usage:                     python3 scripts/make_spritesheets.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MOCKUPS = ROOT / "mockups"
OUT = ROOT / "src" / "renderer" / "src" / "assets" / "animals"

# animal id -> mockup file
ANIMALS = {
    "bear": "bear.jpeg",
    "cat": "cat.jpeg",
    "dog": "dog.jpeg",
    "fish": "fish.jpeg",
    "hedgehog": "hedgehog.jpeg",
    "raccoon": "raccoon.jpeg",
}

# Typing grid cells in the 872x1024 mockups: (left, top, right, bottom)
CELLS = [
    (60, 345, 436, 690),  # idle
    (436, 345, 812, 690),  # starting
    (60, 690, 436, 1015),  # typing
    (436, 690, 812, 1015),  # aggressive
]

STROKE_DELTA = 28  # how much darker than the paper a pixel must be to count as a line
PAD = 12  # transparent margin around each frame

FRAME_NAMES = ["1-idle", "2-starting", "3-typing", "4-aggressive"]


def cut_out(cell: Image.Image) -> Image.Image:
    """Return an RGBA image with the paper outside the drawing made transparent."""
    rgb = cell.convert("RGB")
    lum = np.asarray(rgb.convert("L"), dtype=np.int16)

    # Estimate the paper colour locally so the vignette doesn't matter.
    paper = np.asarray(rgb.convert("L").filter(ImageFilter.MaxFilter(15)), dtype=np.int16)
    darkness = np.clip(paper - lum, 0, 255)
    stroke = darkness > STROKE_DELTA

    # Close small gaps in the outline, then flood the outside from the corners.
    stroke_img = Image.fromarray((stroke * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    fill = stroke_img.copy()
    w, h = fill.size
    for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        if fill.getpixel(seed) == 0:
            ImageDraw.floodfill(fill, seed, 128)
    outside = np.asarray(fill) == 128

    # Inside the drawing: opaque. Outside: transparent. In the band the dilation
    # added around the outline, fade by how dark the pixel is so lines stay soft.
    alpha = np.where(outside, 0, 255).astype(np.float32)
    band = (~outside) & (~stroke)
    near_outside = np.asarray(
        Image.fromarray((outside * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
    ) > 0
    edge = band & near_outside
    alpha[edge] = np.clip(darkness[edge] / 60.0, 0, 1) * 255

    rgba = rgb.copy()
    rgba.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    return rgba


def anchor(frame: Image.Image) -> tuple[int, int, tuple[int, int, int, int]]:
    """Return (keyboard centre x, keyboard bottom y, bbox) for a cut-out frame."""
    a = np.asarray(frame.getchannel("A")) > 128
    ys, xs = np.nonzero(a)
    bottom = int(ys.max())
    rows = a[bottom - 20 : bottom + 1]
    kx = np.nonzero(rows.any(axis=0))[0]
    centre = int((kx.min() + kx.max()) / 2)
    return centre, bottom, (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))


def main() -> None:
    frames: dict[str, list[tuple[Image.Image, int, int, tuple[int, int, int, int]]]] = {}
    left = right = up = 0

    for animal, filename in ANIMALS.items():
        src = Image.open(MOCKUPS / filename)
        if src.size != (872, 1024):
            raise SystemExit(f"{filename}: expected 872x1024, got {src.size}")
        frames[animal] = []
        for i, box in enumerate(CELLS):
            # A hand-made replacement for one pose, e.g. mockups/edits/dog-4-aggressive.png
            edit = MOCKUPS / "edits" / f"{animal}-{FRAME_NAMES[i]}.png"
            cell = Image.open(edit) if edit.exists() else src.crop(box)
            f = cut_out(cell)
            cx, by, (x0, y0, x1, _) = anchor(f)
            frames[animal].append((f, cx, by, (x0, y0, x1, by)))
            left = max(left, cx - x0)
            right = max(right, x1 - cx)
            up = max(up, by - y0)

    # One frame size shared by every animal, so they all render the same size.
    fw = 2 * max(left, right) + 2 * PAD
    fh = up + 2 * PAD
    print(f"frame size {fw}x{fh}")

    for animal, items in frames.items():
        out_dir = OUT / animal
        frames_dir = out_dir / "frames"
        frames_dir.mkdir(parents=True, exist_ok=True)
        sheet = Image.new("RGBA", (fw * len(items), fh), (0, 0, 0, 0))
        for i, (f, cx, by, _) in enumerate(items):
            frame = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
            frame.alpha_composite(f, (fw // 2 - cx, fh - PAD - by))
            frame.save(frames_dir / f"{FRAME_NAMES[i]}.png", optimize=True)
            sheet.alpha_composite(frame, (i * fw, 0))
        sheet.save(out_dir / "spritesheet.png", optimize=True)
        print(f"wrote {out_dir.relative_to(ROOT)}/spritesheet.png")


if __name__ == "__main__":
    main()
