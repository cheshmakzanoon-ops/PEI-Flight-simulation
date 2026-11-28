"""Check archived or newly captured 1x pixel ownership and byte source custody."""
import hashlib,json,sys
from pathlib import Path
import numpy as np
from PIL import Image

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return np.asarray(Image.open(p))
def linearY(rgb):
 q=rgb/255
 return np.where(q>.04045,((q+.055)/1.055)**2.4,q/12.92)@[.2126,.7152,.0722]
def check(root):
 t=json.loads((root/'receipt.json').read_text())
 assert t['nativeFramebuffer']=={'size':[1080,700],'RGBA':8,'depthBits':24,'samples':4}
 assert t['sceneIndexedDraws']==1 and t['samplers']==0 and t['sceneTriangles']==63638
 for v in t['views']:
  name=v['view']['id']
  b,a,m,c,wet,dry=(read(root/(name+s)) for s in (
   '-before.webp','-after.webp','-bank-role.png','-1x.webp','-toe-role.png','-dry-role.png'))
  for f in v['files']:assert sha(root/f['name'])==f['sha256']
  de=np.abs(a.astype(np.int16)-b.astype(np.int16)).max(axis=2)
  assert int(de[m==0].max(initial=0))==0
  assert (v['bankAny'],v['bankPure'],v['bankPureStrongRGBOver3'])==(
    int((m>0).sum()),int((m==255).sum()),int(((m==255)&(de>3)).sum()))
  assert not (np.any((wet==255)&(dry==255)) or np.any(((wet==255)|(dry==255))&(m!=255)))
  ys=linearY(a)
  proof=v['relativeToeDryContrast']
  for key,g in [('toe',wet),('dryInterior',dry)]:
   k=g==255
   assert int(k.sum())==proof[key]['purePixels']
   assert round(float(np.median(ys[k])),6)==proof[key]['candidateMedianLinearY']
  x0,y0,x1,y1=v['view']['roi'];span=x1-x0
  assert c.shape==(y1-y0,span*2+11,3)
  assert np.array_equal(c[:,:span],b[y0:y1,x0:x1])
  assert np.array_equal(c[:,span+11:],a[y0:y1,x0:x1])
 return t

assert 2 <= len(sys.argv) <= 3, 'Usage: compare-capture.py ORIGINAL_DIR [REPLAY_DIR]'
r=Path(sys.argv[1]);l=check(r)
if len(sys.argv)==3:
 w=Path(sys.argv[2]);p=check(w)
 for k in ['planSHA','shaderSHA','actualSubmissionDigests']:assert l[k]==p[k]
 for x,y in zip(l['views'],p['views'],strict=True):
  assert x['view']==y['view']
  for f in x['files']:assert np.array_equal(read(r/f['name']),read(w/f['name'])),f['name']
print('PASS: all native-scale views, role exteriors, toe/dry masks, and literal crops'+(' reproduced' if len(sys.argv)==3 else ' verified'))
