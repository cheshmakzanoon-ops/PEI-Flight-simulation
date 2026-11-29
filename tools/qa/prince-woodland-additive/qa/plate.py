#!/usr/bin/env python3
"""Build untouched 1:1 primary views from four admitted native flight readbacks."""
from hashlib import sha256
from pathlib import Path
import argparse
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BIG = '#f3f7ef'
MUTED = '#b5cabc'
BG = '#13221d'
GOLD = '#f2c47c'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
WIDTH, HEIGHT = 760, 650
BOX_W, BOX_H = 350, 214


def label(d, xy, text, px=14, fill=BIG, bold=False):
    d.text(xy, text, font=ImageFont.truetype(FONT + ('-Bold' if bold else '') + '.ttf', px), fill=fill)


def checked_image(path, hashes):
    if sha256(path.read_bytes()).hexdigest() != hashes['png']:
        raise ValueError(f'wrong original PNG: {path.name}')
    im = Image.open(path).convert('RGBA')
    if im.size != (1200, 760) or sha256(im.tobytes()).hexdigest() != hashes['RGBA']:
        raise ValueError(f'wrong native RGBA: {path.name}')
    return im.convert('RGB')


def origin(frame, crown):
    x, y, z, height, *_ = frame['reg'][crown - 1]['tuple']
    p = np.asarray(frame['matrixP']).reshape(4, 4).T
    v = np.asarray(frame['matrixV']).reshape(4, 4).T
    clip = p @ v @ [x, y + .58 * height, z, 1.0]
    if not np.isfinite(clip).all() or clip[3] <= 0:
        raise ValueError('wrong fixed original crown clip position')
    sx = int(600 * (1 + clip[0] / clip[3]))
    sy = int(380 * (1 - clip[1] / clip[3]))
    return (max(0, min(1200 - BOX_W, sx - BOX_W // 2)),
            max(0, min(760 - BOX_H, sy - BOX_H // 2)))


def build(raw, output):
    rec = json.loads((raw / 'receipt.json').read_bytes())
    frames = rec['frames']
    if rec['complete'] is not True or rec['errors'] or len(frames) != 4 or [x['companion'] for x in frames] != [False, True, False, True]:
        raise ValueError('not all four original neutral flight evidence frames')
    out = Image.new('RGB', (WIDTH, HEIGHT), BG)
    d = ImageDraw.Draw(out)
    label(d, (18, 12), 'PRINCE COUNTY  /  WOODLAND', 25, bold=True)
    label(d, (19, 46), 'Two actual Chase views  •  1:1 native pixels', 15, MUTED)
    label(d, (588, 19), 'NOT SHIPPED', 17, GOLD, True)
    lefts = (19, 391)
    labels = ('Original foliage cards', 'Cards + detached 3D branches')
    for x, col in zip(lefts, labels):
        label(d, (x, 74), col, 16, bold=True)
    for i, crown, y in ((0, 5, 105), (2, 1, 367)):
        f = frames[i]
        dx, dy = origin(f, crown)
        caption = f"{f['distanceM']:.2f} m flown  •  fixed original crown {crown:02d}  •  same crop ({dx}, {dy})"
        for name, x in zip(('old', 'new'), lefts):
            image = checked_image(raw / f'{i}-{name}.png', f['native'][name])
            out.paste(image.crop((dx, dy, dx + BOX_W, dy + BOX_H)), (x, y))
        label(d, (19, y + BOX_H + 11), caption, 14, MUTED)
    d.line((19, 619, 741, 619), fill='#495d53')
    label(d, (19, 627), 'Identical camera and light; no image enhancement, replaced textures or removed cards.', 13, MUTED)
    out.save(output, 'WEBP', lossless=True, method=6)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('raw', type=Path)
    p.add_argument('output', type=Path)
    a = p.parse_args()
    build(a.raw, a.output)
