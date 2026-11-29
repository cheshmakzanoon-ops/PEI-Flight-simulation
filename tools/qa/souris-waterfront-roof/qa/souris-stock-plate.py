"""Use literal native old/marked crops from the same fixed city roof frames."""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont

W,H=1200,760; w,h=410,170
F='/usr/share/fonts/truetype/dejavu/DejaVuSans'
def label(d,p,s,sz=15,c='#deebdf',bold=False):
    d.text(p,s,font=ImageFont.truetype(F+('-Bold' if bold else '')+'.ttf',sz),fill=c)
def crop_origin(a,points):
    P=np.asarray(a['P']).reshape(4,4).T;V=np.asarray(a['V']).reshape(4,4).T
    xy=P@V@np.r_[points.mean(0),1]
    p=(xy[:2]/xy[3]*[1,-1]+1)*[W*.5,H*.5]
    return [max(0,min(z-n,int(x)-n//2)) for x,z,n in zip(p,(W,H),(w,h))]
def checked_crop(path,a,area):
    H=lambda b:hashlib.sha256(b).hexdigest()
    data=path.read_bytes();assert H(data)==a['png']
    im=Image.open(path).convert('RGBA');assert im.size==(1200,760) and H(im.tobytes())==a['RGBA']
    return im.convert('RGB').crop(area)
def main(a):
    D=a.raw;r=json.loads((D/'receipt.json').read_bytes());assert r['complete'] and not r['errors'] and r['route']=='souris-waterfront-pass'
    authority=json.loads(a.source.read_bytes())
    subject=next(x for x in authority['rows']if x['route']==r['route'])
    points=np.asarray(subject['triangles']).reshape(-1,3)
    im=Image.new('RGB',(880,790),'#14231e');g=ImageDraw.Draw(im)
    label(g,(20,13),'SOURIS  /  WATERFRONT',28,bold=True)
    label(g,(20,51),'Existing roof • three original Chase views • native pixel crops',15,'#a7bfb1')
    label(g,(20,82),'Original player',16,bold=True);label(g,(450,82),'Same old roof, marked for measurement',16,bold=True)
    for j,f in enumerate(r['frames']):
        x,y=crop_origin(f,points);top=107+210*j
        area=(x,y,x+w,y+h)
        for arm,left in [('old',20),('A',450)]:
            im.paste(checked_crop(D/f'{j}-{arm}.png',f['reads'][arm],area),(left,top))
        t=f['f']['time'];label(g,(20,top+h+10),f'{t:.3f} s  •  same camera and crop',14,'#a7bfb1')
        label(g,(450,top+h+10),f"{f['roofPixels']:,} original pixels  •  {f['fullyCovered']:,} full four-sample",14,'#a7bfb1')
    g.line((20,738,860,738),fill='#52655b')
    label(g,(20,754),'The probe colours surviving original pixels only. It does not rebuild the roof.',14)
    im.save(a.out,'WEBP',lossless=True,method=6)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('raw',type=Path);p.add_argument('source',type=Path);p.add_argument('out',type=Path);main(p.parse_args())
