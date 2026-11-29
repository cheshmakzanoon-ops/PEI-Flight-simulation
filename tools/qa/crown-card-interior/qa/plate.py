"""Two complete original 1200×760 framebuffers, native 1:1; no art changes, scale, filters, or replacements. Pillow + DejaVu Sans."""
from pathlib import Path
import sys
from PIL import Image,ImageDraw,ImageFont
raw=Path(sys.argv[1]);out=Path(sys.argv[2]);font=lambda n,b=False:ImageFont.truetype('DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
z=Image.new('RGB',(2468,1006),'#121d21');draw=ImageDraw.Draw(z)
draw.text((24,17),'SCENERY LAB  /  RENDERING METHODS                                    DETACHED SYNTHETIC TEST  •  NOT PART OF GAMEPLAY',font=font(18,True),fill='#a9c3b4')
draw.text((24,55),'What can a tree card show without changing its silhouette?',font=font(38,True),fill='#f3f1e9')
draw.text((24,115),'01   ORIGINAL CARD',font=font(19,True),fill='#e4e4dc');draw.text((1244,115),'02   SAME CARD  /  FRONT-FACING BRANCH INTERIOR',font=font(19,True),fill='#e4e4dc')
for x,k in[(24,'old'),(1244,'next')]:z.paste(Image.open(raw/'calibration-center'/(k+'.png')).convert('RGB'),(x,154))
draw.text((24,939),'Native 1:1 • fabricated trees and texture • colored squares are optical test targets • the rear tree, leaf cutouts, original depth and shadows stay in place.',font=font(22),fill='#ced9ce')
draw.text((24,973),'The new branch is visible only on the original front card. This isolates the rendering technique; the bent trunk and clipped foliage are not a finished tree asset.',font=font(18),fill='#a5bab6')
z.save(out,'WEBP',lossless=True,method=6,exact=True)
