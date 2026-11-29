#!/usr/bin/env python3
"""Layout original stock and optional native woodland pixels, no scaling."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

F = '/usr/share/fonts/truetype/dejavu/DejaVuSans'

def label(d, location, text, size, ink='#dfe9de', bold=False):
    d.text(location, text, fill=ink, font=ImageFont.truetype(F + ('-Bold' if bold else '') + '.ttf', size))

def paint(raw, out):
    data = json.loads((raw / 'receipt.json').read_bytes())
    if data['pass'] is not True or data['errors'] or len(data['frames']) != 2:
        raise ValueError('require the two verified natural flight frames')
    im = Image.new('RGB', (1300, 620), '#15231f'); d = ImageDraw.Draw(im)
    label(d, (20, 12), 'GEORGETOWN  /  WOODLAND AIRLIGHT', 26, bold=True)
    label(d, (20, 48), 'Chase flight  •  1,440 × 912 render target  •  Four samples  •  Native pixel crops', 16, '#a9bdb0')
    label(d, (20, 91), 'Original canopy', 17, bold=True)
    label(d, (662, 91), 'Optional distance-matched airlight', 17, bold=True)
    for i, (x, y) in enumerate(((270, 340), (198, 351))):
        frame = data['frames'][i]; top = 122 + 225 * i
        for name, left in (('old', 20), ('next', 662)):
            path = raw / f'{i}-{name}.png'; native = frame['native'][name]
            original = Image.open(path).convert('RGBA')
            if (original.size != (1440, 912) or sha256(path.read_bytes()).hexdigest() != native['png']
                    or sha256(original.tobytes()).hexdigest() != native['RGBA']):
                raise ValueError(f'newly changed pixels in {path.name}')
            im.paste(original.convert('RGB').crop((x, y, x + 618, y + 176)), (left, top))
        label(d, (20, top + 184), f"{frame['exactPose']['time']:.3f} s   •   Same view, native pixels", 15, '#a9bdb0')
        strong = frame['scored']['fullyCoveredStrong']; exterior = frame['scored']['exterior']
        label(d, (662, top + 184), f'{strong:,} fully covered pixels change >2 codes   •   {exterior} outside trees', 15, '#a9bdb0')
    d.line((20, 575, 1280, 575), fill='#5a6b5e')
    label(d, (20, 589), 'Identical geometry, foliage atlas, shadow, alpha and background. This is the local opt-in, not Standard.', 15)
    im.save(out, 'WEBP', lossless=True, method=6)

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('raw', type=Path)
    p.add_argument('out', type=Path)
    x = p.parse_args()
    paint(x.raw, x.out)
