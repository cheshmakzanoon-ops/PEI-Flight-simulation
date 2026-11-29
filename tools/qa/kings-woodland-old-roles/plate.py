"""Unscaled source crops and clearly labelled role overlays, not candidate tree art."""
from pathlib import Path
import argparse,json
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=argparse.ArgumentParser();P.add_argument('raw',type=Path);P.add_argument('docs',type=Path);a=P.parse_args();d=a.docs;r=json.loads((d/'optical-flight.json').read_bytes());cp=np.load(d/'signed-endpoints.npz',allow_pickle=False)
out=Image.new('RGB',(1232,1160),'#172121');g=ImageDraw.Draw(out)
def font(n):return ImageFont.load_default(size=n)
g.text((16,12),'KINGS COUNTY  /  THE EXISTING WOODLAND',font=font(24),fill='#f0f4eb')
g.text((17,47),'Original Chase camera at natural size. Colour keys below identify existing trees, not a change to the landscape.',font=font(17),fill='#b9ccc2')
palette=np.array([[221,146,87],[79,194,164],[197,142,202],[227,190,85],[121,168,224],[153,185,106]],dtype=np.float32)
for j,i in enumerate((0,2)):
 f=r['frames'][i];orig=np.asarray(Image.open(a.raw/f'{i}-old.png').convert('RGB'));code=cp[f'{i}/binaryEndpoint'];u=np.unpackbits(cp[f'{i}/unionFull'],count=1200*760,bitorder='little').reshape(760,1200).astype(bool);mark=orig.copy()
 for n in f['score']['legible']:
  m=u&(code==n);mark[m]=np.rint(.52*orig[m]+.48*palette[n-1]).astype(np.uint8)
 y=86+536*j;lo=512;hi=746
 g.text((16,y),f"{'01' if not j else '02'}  /  {f['d']:.1f} m flown    ORIGINAL",font=font(16),fill='#eff4e9')
 out.paste(Image.fromarray(orig[lo:hi]),(16,y+27))
 g.text((16,y+270),f"OPPOSED MARKER  /  {len(f['score']['legible'])} resolved original IDs   ·   {f['score']['purePixels']:,} full-frame pixels individually assigned",font=font(16),fill='#b9ccc2')
 out.paste(Image.fromarray(mark[lo:hi]),(16,y+295))
g.text((16,1147),'Same 1200-pixel-wide strip from both arms. Four original visits in the data; the comparison shows the two required primaries.',font=font(10),fill='#a6b9ac')
out.save(d/'stock-crowns.webp',format='WEBP',lossless=True,exact=True,method=6)
