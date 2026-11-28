"""Independently project every original closed-hull triangle in the native old water captures."""
from pathlib import Path
import base64,json,sys
from hashlib import sha256
from PIL import Image
import numpy as np
root=Path(sys.argv[1]);q=json.load(sys.stdin)
R=json.loads(root.read_text())
raw=base64.b64decode(q['packedBodyPositions'],validate=True)
assert sha256(raw).hexdigest()==q['sha256']=='8190bc961d05f22152e3c441ac14d73136d0c66075f141eca72f9fcc8565354d'
p=np.frombuffer(raw,'<f4').reshape(-1,3).astype(float)
assert len(p)==32316
w,h=1200,760
owned=np.zeros((h,w),bool);owned[418:735,28:459]=True
M=np.array(q['modelMatrix'],float).reshape(4,4,order='F')
def mask(screen,guard):
 m=np.zeros((h,w),bool)
 for t in screen.reshape(-1,3,2):
  x0,y0=np.maximum(0,np.floor(t.min(0)-guard-1.).astype(int))
  x1,y1=np.minimum([w,h],np.ceil(t.max(0)+guard+1.).astype(int))
  if x1<=x0 or y1<=y0:continue
  y,x=np.ogrid[y0+.5:y1+.5,x0+.5:x1+.5]
  pos=np.ones((y1-y0,x1-x0),bool);neg=pos.copy()
  for i,(a,b) in enumerate(t):
   dx,dy=t[(i+1)%3]-[a,b]
   e=dx*(y-b)-dy*(x-a);admissible=guard*(abs(dx)+abs(dy))+1e-5
   pos&=e>=-admissible;neg&=e<=admissible
  m[y0:y1,x0:x1]|=pos|neg
 return m
def img(d):
 data=(root.parent/d['file']).read_bytes()
 assert len(data)==d['bytes'] and sha256(data).hexdigest()==d['sha256']
 return np.asarray(Image.open(root.parent/d['file']).convert('RGBA'))
assert R['status'].startswith('CAPTURED') and len(R['windows'])==3
out=[]
for i,s in enumerate(R['windows']):
 m=s['proof']['original']['matrices']
 V,P=(np.array(m[k],float).reshape(4,4,order='F')for k in ('viewMatrix','projectionMatrix'))
 Q=(P@V@M@np.c_[p,np.ones(len(p))].T).T
 if i==2:
  assert Q[:,3].max()<-.12 and len({v['sha256']for v in s['images'].values()})==1
  out.append({'travelM':s['travel'],'wholeClosedPackedBodyMaxClipW':float(Q[:,3].max()),'fiveLiteralOldFrames':True});continue
 assert (Q[:,3]>.08).all()
 xy=(Q[:,:2]/Q[:,3,None]*.5+.5)*[w,-h]+[0,h]
 pure=((img(s['images']['red'])[:,:,:3]==[231,27,89]).all(2)&
       (img(s['images']['blue'])[:,:,:3]==[26,195,241]).all(2))
 labels={'travelM':s['travel'],'completeTaggedWaterInPredeclaredBodyBox':True,'support':[]}
 for g in [.505,8.505]:
  mask0=mask(xy,g)
  assert not (mask0&~owned).any() and not (mask0&~pure).any()
  labels['support'].append({'edgeGuardPixels':g,'pureWaterPossibleHullPixels':int(mask0.sum()),'nonFullWater':0})
 out.append(labels)
print(json.dumps({'scope':'Hypothetical closed original full geometry against actual stock water, not a drawn vessel.',
                  'sourceClosedPackedBodySha256':q['sha256'],'windows':out},indent=2))
