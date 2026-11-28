"""Independent exact 4x sample accounting; a cropped or resampled comparison is refused."""
from pathlib import Path
from hashlib import sha256
import json,sys
import numpy as np
from PIL import Image

R,P,meta=map(Path,sys.argv[1:])
r=json.loads(R.read_text());plan=json.loads(P.read_text());studio=json.loads(meta.read_text())
A,B=(np.array(c,np.int16)for c in plan['palette']);D=A-B
W,H=1200,760
def bytesOf(m):
 raw=(R.parent/m['file']).read_bytes();assert len(raw)==m['bytes'] and sha256(raw).hexdigest()==m['sha256']
 return raw
def img(m):
 bytesOf(m);im=Image.open(R.parent/m['file']).convert('RGBA')
 assert im.size==(W,H)
 return np.asarray(im,dtype=np.int16)
def counts(a,b,unmarked):
 d=4*(a[:,:,:3]-b[:,:,:3])
 k=np.full((H,W),-1,np.int8)
 for i in range(5):
  inClass=(np.abs(d-i*D)<=4).all(2)
  assert np.all(k[inClass]<0)
  k[inClass]=i
 assert not np.any(k<0),'noninteger resolved sample evidence'
 assert np.array_equal(a[k==0],unmarked[k==0]) and np.array_equal(b[k==0],unmarked[k==0])
 assert (a[:,:,:3][k==4]==A).all() and (b[:,:,:3][k==4]==B).all()
 return k
def projectionSupport(t):
 support=np.zeros((H,W),bool)
 for tri in t.reshape(-1,3,2):
  l,t0=np.maximum(0,np.floor(tri.min(0)-1.).astype(int))
  r,b=np.minimum([W,H],np.ceil(tri.max(0)+1.).astype(int))
  if r<=l or b<=t0:continue
  y,x=np.ogrid[t0+.5:b+.5,l+.5:r+.5]
  pos=np.ones((b-t0,r-l),bool);neg=pos.copy()
  for i,(ax,ay) in enumerate(tri):
   dx,dy=tri[(i+1)%3]-[ax,ay];e=dx*(y-ay)-dy*(x-ax)
   g=.57*(abs(dx)+abs(dy))+1e-5
   pos&=e>=-g;neg&=e<=g
  support[t0:b,l:r]|=pos|neg
 return support
def mat(mapping,k):
 return np.asarray(mapping[k],float).reshape(4,4,order='F')
shape=None
assert r['status'].startswith('CAPTURED') and len(r['windows'])==3
summary=[]
labels={'original','neutral','red','blue','subject','shipNeutral','seaWithSubjectA','seaWithSubjectB',
        'subjectA','subjectB','jointA','jointB','restore'}
for i,f in enumerate(r['windows']):
 im={k:img(z)for k,z in f['images'].items()}
 assert set(im)==labels and all(np.array_equal(a[:,:,3],im['original'][:,:,3]) for a in im.values())
 assert f['images']['original']==f['images']['neutral']==f['images']['restore']
 host=f['proof']['original']['matrices']
 assert all(v['matrices']==host for v in f['proof'].values())
 w=mat(host,'viewMatrix');p=mat(host,'projectionMatrix')
 if i<2:
  assert f['images']['subject']==f['images']['shipNeutral']
  for arm in f['protectiveLedger'].values():
   assert not any(x.get('anySamples') is not False for x in arm['blended'] if 'provenProjectedDisjoint' not in x)
  n=f['subjectProof']['subject'];lanes=n['lanes']
  locked=studio['actualSubmissionDigests']['subject']
  assert set(lanes)=={'paintRole','position','normal','pigment'}
  assert all(sha256(bytesOf(z)).hexdigest()==locked[k] for k,z in lanes.items())
  body=np.frombuffer(bytesOf(lanes['position']),'<f4').reshape(-1,3).astype(float)
  assert body.shape==(32316,3)
  model=mat(n['matrices'],'modelMatrix')
  if shape is None:shape=model,np.c_[body,np.ones(len(body))]
  assert np.array_equal(model,shape[0])
  assert all(x['matrices']==n['matrices'] for x in f['subjectProof'].values())
  assert n['matrices']['projectionMatrix']==host['projectionMatrix'] and n['matrices']['viewMatrix']==host['viewMatrix']
  q=(p@w@model@shape[1].T).T
  assert (q[:,3]>.08).all()
  xy=(q[:,:2]/q[:,3,None]*.5+.5)*[W,-H]+[0,H]
  bound=projectionSupport(xy)
  old=counts(im['red'],im['blue'],im['original'])
  now=counts(im['seaWithSubjectA'],im['seaWithSubjectB'],im['subject'])
  own=counts(im['subjectA'],im['subjectB'],im['subject'])
  joint=counts(im['jointA'],im['jointB'],im['subject'])
  assert not ((own>0)&~bound).any()
  assert np.array_equal(old,now+own) and np.array_equal(old,joint)
  assert np.array_equal(im['subject'][own==0],im['original'][own==0])
  d=(np.abs(im['subject'][:,:,:3]-im['original'][:,:,:3]).max(2)>2)
  assert int(d.sum())>=1000 and int((own==4).sum())>=500
  summary.append({'actualTravelM':f['travel'],'nativeFerryPixelHistogram':np.bincount(own.ravel(),minlength=5).tolist(),
                 'pixelsChangedOver2Rgb':int(d.sum()),'noForeignOpaqueOrAlphaChange':True,
                 'insideNativeTriangleSampleSupport':True,'exactNativeWaterSubtractionAndJoint':True})
 else:
  assert shape is not None
  q=(p@w@shape[0]@shape[1].T).T
  assert np.max(q[:,3])<-.12 and all(f['images']['original']==x for x in f['images'].values())
  summary.append({'actualTravelM':f['travel'],'allThirteenNativeFramesExactOriginal':True,'actualClosedGeometryMaxClipW':float(np.max(q[:,3]))})
print(json.dumps({'scope':'Independent virtual detached geometry sample attribution, not a real vessel placement or gameplay admission.',
                  'windows':summary},indent=2))
