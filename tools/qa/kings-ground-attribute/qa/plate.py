"""Native-size old seam and bounded base-only diagnostic crops, not a repair preview."""
from pathlib import Path
from hashlib import sha256
import argparse,json
import numpy as np
from PIL import Image,ImageDraw,ImageFont
def H(b):return sha256(b).hexdigest()
def label(draw,p,s,n=14,b=False,c='#ddede2'):
    face='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold'if b else '')+'.ttf'
    draw.text(p,s,font=ImageFont.truetype(face,n),fill=c)
p=argparse.ArgumentParser(description=__doc__);p.add_argument('raw',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
r=json.loads((a.raw/'receipt.json').read_bytes());assert r['complete']and len(r['frames'])==2 and not r['errors']
W,Ht=920,645
sheet=Image.new('RGB',(W,Ht),'#14231e');g=ImageDraw.Draw(sheet)
label(g,(20,15),'KINGS  /  WOODLAND GROUND',27,True);label(g,(20,56),'Two original Chase views   •   native pixels   •   visible seam, cause unconfirmed',16,c='#a8c2b4')
label(g,(20,94),'Original terrain composition',17,True);label(g,(470,94),'Base imagery only, within the recorded band',15,True)
ST=(79209.40083469571,9545.010671764918+.625*(9599.959616575077-9545.010671764918))
for i,f in enumerate(r['frames']):
    x,z=ST;y=float(np.median([p[1]for cut in f['cuts']for tri in cut['triangles']for p in tri]))
    P=np.asarray(f['P']).reshape(4,4).T;V=np.asarray(f['V']).reshape(4,4).T
    q=P@V@[x,y,z,1];assert q[3]>0
    sx=int(600*(1+q[0]/q[3]));sy=int(380*(1-q[1]/q[3]))
    w,h=430,188;lx=max(0,min(1200-w,sx-w//2));ly=max(0,min(760-h,sy-h//2));top=123+231*i
    for name,xx in [('old',20),('baseOnly',470)]:
        path=a.raw/str(i)/(name+'.png');raw=path.read_bytes();im=Image.open(path).convert('RGBA')
        assert H(raw)==f['reads'][name]['pngSHA256'] and H(im.tobytes())==f['reads'][name]['topDownSHA256']
        sheet.paste(im.convert('RGB').crop((lx,ly,lx+w,ly+h)),(xx,top))
    label(g,(20,top+h+8),f"{f['progress']:.3f} m   •   same crop and camera",14,c='#a8c2b4')
    label(g,(470,top+h+8),'A comparison input, not new terrain',14,c='#a8c2b4')
g.line((20,601,900,601),fill='#5a7064')
label(g,(20,614),'The candidate correction was not made. Both stock textures and the original terrain stay in the game.')
sheet.save(a.out,'WEBP',lossless=True,method=6)
