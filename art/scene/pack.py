"""Packs the drawings in out/ into the sheets the site loads.

    python pack.py [folder with the drawings]

Needs Pillow. Writes src/features/unsent/effects/scene/pictures/*.webp and
frames.json, which says where every frame is on its sheet and on the page.
"""

import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "out"
SITE = HERE.parents[1] / "src/features/unsent/effects/scene/pictures"

# The part of a full drawing that is on the page, which has half its pixels.
CROP = (55, 327, 2079, 1871)
# Only this part of the two friends ever moves, so the rest is kept once.
MOVES = (766, 454, 1378, 998)
SHEET_WIDTH = 2048
GAP = 2

PUFFS, FLOWERS = range(7), range(22)
TAIL = {"tail": 200}
CAT = {
    "sit": 25, "shut": 15, "lick": 28, "bat": 24, "rise": 35, "long": 25,
    "stand": 9, "walk": 72, "jump": 45, "roll": 12, "belly": 32, "side": 2, "ear": 12,
}
# Each sheet: its quality, and that of its soft edges, then what is on it and how many frames that has.
# What the opening needs comes first, so it is on sheets of its own.
SHEETS = {
    "day": (72, 74, {"gd0": 0, "trunk0": 0, "bench-d": 0, "up-d": 10, "loaf": 35,
                 **{f"p0_{i}": 0 for i in PUFFS}, **{f"fd{i}": 0 for i in FLOWERS}}),
    "day-near": (64, 70, {"near-d": 40}),
    "day-later": (72, 70, {"lean-d": 20, "friends-d": 10, "bird-d": 4}),
    "cat": (72, 70, CAT),
    "cat-tail": (72, 70, TAIL),
    "night": (76, 90, {"ground-n": 0, "lamp": 0, "bench-n": 0, "up-n": 10, "bird-n": 1, "cat-n": 8,
                   **{f"fn{i}": 0 for i in FLOWERS}}),
    "night-near": (72, 90, {"near-n": 5}),
    "night-later": (72, 70, {"lean-n": 20, "friends-n": 10}),
    "birds": (74, 80, {"fly": 8}),
    # Where nobody sits, for an address without a page.
    "day-empty": (72, 74, {"empty-ground-d": 0, "empty-bench-d": 0}),
    "night-empty": (76, 90, {"empty-ground-n": 0, "empty-bench-n": 0}),
}


def kind(name):
    """How large it is kept, and where 0, 0 is in the drawing."""
    if name.startswith("near"):
        return 0.62, (620, 500)
    if name == "fly":
        return 0.5, (260, 260)
    if name in CAT or name in ("tail", "loaf"):
        return 0.42, (260, 260)
    return 0.5, (0, 0)


def inside(box, other):
    return (min(box[0], other[0]), min(box[1], other[1]), max(box[2], other[2]), max(box[3], other[3]))


def ink(image):
    return image.getchannel("A").point(lambda value: 255 if value > 3 else 0).getbbox()


def read(name, count):
    pair = name[:-2] in ("up", "lean", "friends")
    source = name.replace("bench", "up") if name.startswith("bench") else name
    frames = []
    for i in range(max(count, 1)):
        number = i if count or name.startswith("bench") else ""
        image = Image.open(OUT / f"{source}{number}.png").convert("RGBA")
        if kind(name)[1] == (0, 0):
            image = image.crop(CROP)
        if pair:
            only = Image.new("RGBA", image.size)
            only.paste(image.crop(MOVES), MOVES[:2])
            image = only
        if name.startswith("bench"):
            # Reaches a little under the moving part, so no seam can show.
            left, top, right, bottom = MOVES
            image.paste((0, 0, 0, 0), (left + 6, top + 6, right - 6, bottom - 6))
        frames.append(image)
    return frames


def shrink(item):
    """All frames at the size they are kept in, each cut to what is drawn on it."""
    name, count = item
    scale, middle = kind(name)
    frames = read(name, count)
    box = None
    for image in frames:
        found = ink(image)
        if found:
            box = found if box is None else inside(box, found)
    left, top = box[0] // 2 * 2 - 4, box[1] // 2 * 2 - 4
    width, height = (round((box[2] + 4 - left) * scale) + 1, round((box[3] + 4 - top) * scale) + 1)
    area = (left, top, left + round(width / scale), top + round(height / scale))
    way = Image.BOX if scale == 0.5 else Image.LANCZOS
    kept = []
    for image in frames:
        small = image.crop(area).convert("RGBa").resize((width, height), way).convert("RGBA")
        found = ink(small) or (0, 0, 1, 1)
        cut = (max(0, found[0] - 1), max(0, found[1] - 1), min(width, found[2] + 1), min(height, found[3] + 1))
        kept.append((small.crop(cut), cut[0], cut[1]))
    return name, round(left * scale - middle[0] * scale, 2), round(top * scale - middle[1] * scale, 2), kept


def pack(item):
    sheet, (quality, edges, parts) = item
    drawn = [shrink(part) for part in parts.items()]
    order = sorted(
        ((image, n, i) for n, (_, _, _, kept) in enumerate(drawn) for i, (image, _, _) in enumerate(kept)),
        key=lambda one: -one[0].height,
    )
    places, x, y, row = {}, 0, 0, 0
    for image, n, i in order:
        if x + image.width > SHEET_WIDTH:
            x, y, row = 0, y + row + GAP, 0
        places[n, i] = (x, y)
        x += image.width + GAP
        row = max(row, image.height)
    paper = Image.new("RGBA", (SHEET_WIDTH, y + row))
    for image, n, i in order:
        paper.paste(image, places[n, i])
    paper = paper.crop((0, 0, paper.getbbox()[2], y + row))
    file = SITE / f"{sheet}.webp"
    paper.save(file, "WEBP", quality=quality, alpha_quality=edges, method=6)
    print(f"{sheet}: {paper.width} by {paper.height}, {file.stat().st_size // 1024} KB")
    return {
        name: {
            "sheet": sheet,
            "x": x,
            "y": y,
            "frames": [
                [*places[n, i], image.width, image.height, dx, dy]
                for i, (image, dx, dy) in enumerate(kept)
            ],
        }
        for n, (name, x, y, kept) in enumerate(drawn)
    }


SITE.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(6) as workers:
    pictures = {name: part for sheet in workers.map(pack, SHEETS.items()) for name, part in sheet.items()}
lines = ",\n".join(f"  {json.dumps(name)}: {json.dumps(part, separators=(',', ':'))}" for name, part in pictures.items())
(SITE / "frames.json").write_text(f"{{\n{lines}\n}}\n", encoding="utf8", newline="\n")
