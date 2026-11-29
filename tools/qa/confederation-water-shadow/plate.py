"""Make the comparison plate from native game screenshots, without retouching."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ap=argparse.ArgumentParser()
ap.add_argument('flight', type=Path)
ap.add_argument('close', type=Path)
ap.add_argument('output', type=Path)
q=ap.parse_args()
paper='#102026'; text='#f0f6f3'; muted='#adbfca'; accent='#c4d7bd'
sheet=Image.new('RGB',(1112,1115),paper)
g=ImageDraw.Draw(sheet)
def font(size):
    try:return ImageFont.truetype('DejaVuSans.ttf',size)
    except OSError:return ImageFont.load_default()
g.text((22,18),'CONFEDERATION BRIDGE',font=font(26),fill=text)
g.text((22,53),'Water shadow from the bridge’s actual geometry  /  Standard flight',font=font(16),fill=muted)
def img(src, name, crop, xy, size=None):
    a=Image.open(src/name).convert('RGB').crop(crop)
    if size:a=a.resize(size,Image.Resampling.LANCZOS)
    sheet.paste(a,xy)
close_box=(0,242,1080,505)
g.text((22,86),'01   ORIGINAL WATER  /  FIXED LOWER CAMERA',font=font(15),fill=accent)
img(q.close,'0-stock.png',close_box,(22,110),(1068,260))
g.text((22,383),'02   MEASURED BRIDGE SHAPE BLOCKS SUNLIGHT',font=font(15),fill=accent)
img(q.close,'0-native.png',close_box,(22,408),(1068,260))
g.text((22,678),'03   ORDINARY CHASE VIEWS  /  MATCHED CROPS',font=font(15),fill=accent)
regions=[(416,257,668,620),(415,257,667,620)]
for i,box in enumerate(regions):
    for j,label in enumerate(('stock','native')):
        x=22+i*536+j*268
        g.text((x,704),('Before' if j==0 else 'After')+'  ·  flight '+str(i+1),font=font(14),fill=muted)
        img(q.flight,f'{i}-{label}.png',box,(x,728),(250,360))
g.text((22,1090),'Original in-engine pixels; the panels use matched frames and crops.',font=font(12),fill=muted)
sheet.save(q.output,lossless=True,method=6)
