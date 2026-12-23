#!/usr/bin/env python3
"""Make the dog's aggressive typing pose.

The dog mockup's fourth typing pose has its paws in the air, unlike the other
animals, which pound the keys. This builds a replacement from the dog's own
art: the paws-on-keys typing pose, the angry face from the sitting poses at
the top of the mockup, and the motion lines from the bear's aggressive pose.

Writes mockups/edits/dog-4-aggressive.png (the size of one typing cell), which
make_spritesheets.py uses in place of that cell. Run this, then
make_spritesheets.py.
"""

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MOCKUPS = ROOT / "mockups"

TYPING_CELL = (60, 690, 436, 1015)  # bottom-left pose: paw on the keys

# Angry face in the top row (brows to frown), and where its nose is
ANGRY_FACE = (697, 90, 799, 168)
ANGRY_NOSE = (747, 132)
ANGRY_EYE_GAP = 72

# The same landmarks on the typing pose
TYPING_NOSE = (250, 802)
TYPING_EYE_GAP = 94

# Motion lines next to the bear's raised paw
BEAR_LINES = (722, 870, 746, 910)


def main() -> None:
    dog = Image.open(MOCKUPS / "dog.jpeg").convert("RGB")
    bear = Image.open(MOCKUPS / "bear.jpeg").convert("RGB")

    canvas = dog.copy()

    # 1. Angry face, scaled to the typing pose and centred on its nose,
    #    blended in with a soft oval so no patch edge shows.
    scale = TYPING_EYE_GAP / ANGRY_EYE_GAP
    face = dog.crop(ANGRY_FACE)
    face = face.resize((round(face.width * scale), round(face.height * scale)), Image.LANCZOS)
    nose_x = round((ANGRY_NOSE[0] - ANGRY_FACE[0]) * scale)
    nose_y = round((ANGRY_NOSE[1] - ANGRY_FACE[1]) * scale)
    pos = (TYPING_NOSE[0] - nose_x, TYPING_NOSE[1] - nose_y)

    mask = Image.new("L", face.size, 0)
    m = 10
    ImageDraw.Draw(mask).ellipse((m, m, face.width - m, face.height - m), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(6))
    canvas.paste(face, pos, mask)

    # 2. Motion lines beside the raised paw, drawn on with "darken" so only
    #    the pencil marks carry over.
    lines = bear.crop(BEAR_LINES)
    for x, y in [(338, 868)]:
        region = canvas.crop((x, y, x + lines.width, y + lines.height))
        canvas.paste(ImageChops.darker(region, lines), (x, y))

    out = MOCKUPS / "edits"
    out.mkdir(exist_ok=True)
    canvas.crop(TYPING_CELL).save(out / "dog-4-aggressive.png")
    print(f"wrote {(out / 'dog-4-aggressive.png').relative_to(ROOT)}")


if __name__ == "__main__":
    main()
