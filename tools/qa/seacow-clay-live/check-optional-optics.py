"""Project signed original dry face support for the composed optional run."""
from pathlib import Path
import json,sys,hashlib
from PIL import Image
import numpy as np
H=lambda q:hashlib.sha256(q).hexdigest()
def clip(points,sd):
 out=[]
 for u,v in zip(points,points[1:]+points[:1]):
  a,b=sd(u),sd(v)
  if a>=0:out.append(u)
  if (a>=0)!=(b>=0):out.append(u+(v-u)*(a/(a-b)))
 return out
def area(p):
 if len(p)<3:return 0
 Q=np.asarray(p);r=Q-Q[0];return np.abs(np.dot(r[:,0],np.roll(r[:,1],-1))-np.dot(r[:,1],np.roll(r[:,0],-1)))*.5
def polys(P,V,W,wh,box=None):
 transform=np.asarray(P).reshape((4,4),order='F')@np.asarray(V).reshape((4,4),order='F')
 clips=[]
 for t in W:
  q=list(t)
  if box is not None:
   x0,z0,x1,z1=box
   for f in [lambda s:s[0]-(x0+.3),lambda s:x1-.3-s[0],lambda s:s[2]-(z0+.3),lambda s:z1-.3-s[2],lambda s:s[1]-1.3]:
    q=clip(q,f)
  if len(q)<3:continue
  s=[transform@np.r_[a,1] for a in q]
  for i in range(3):
   for d in [-1,1]:
    s=clip(s,lambda p:p[3]+p[i]*d)
  if len(s)<3:continue
  N=np.asarray(s);assert np.min(N[:,3])>0
  screen=(N[:,:2]/N[:,3,None]*[.5,-.5]+.5)*wh
  if area(screen)>1e-10:clips.append(screen)
 return clips
def pixel_squares(p,changed):
 yx=np.argwhere(changed);xy=yx[:,[1,0]]
 yes=np.zeros(len(xy),bool)
 for poly in p:
  lo=poly.min(0);hi=poly.max(0)
  inds=np.flatnonzero(~yes & np.all(xy+1>lo,axis=1) & np.all(xy<hi,axis=1))
  for k in inds:
   x,y=xy[k]; q=list(poly)
   for f in [lambda s:s[0]-x,lambda s:x+1-s[0],lambda s:s[1]-y,lambda s:y+1-s[1]]:q=clip(q,f)
   yes[k]=area(q)>1e-10
 return int(np.count_nonzero(~yes))

src, ref=map(Path,sys.argv[1:3]); qualification=json.loads(ref.read_bytes())
W=np.asarray(qualification['quads'],dtype=np.float32).reshape(-1,3,3).astype(float)
assert len(W)==14
data=json.loads((src/'receipt.json').read_bytes())
rows=[]
for i,r in enumerate(data['frames']):
 assert r['samples']==4 and r['error']==0 and r['pose']['status']=='flying'
 assert np.array_equal(np.asarray(r['model']).reshape(4,4),np.eye(4))
 def original_png(s):
  p=src/f'{i}-{s}.png'
  assert H(p.read_bytes())==r[s]['pngSha256']
  a=np.asarray(Image.open(p).convert('RGBA')).copy()
  assert H(a.tobytes())==r[s]['rgbaSHA256'] and a.shape==(760,1200,4)
  return a
 old,new=map(original_png,('original','sample'))
 def restore(s):
  p=src/f'{i}-{s}.npz';a=old.copy()
  with np.load(p,allow_pickle=False) as f:
   k,v=f['index'],f['replace'];d=np.diff(k.astype('int64'))
   assert k.dtype.str=='<u4' and k.ndim==1 and np.all(d>0) and np.all(k<760*1200)
   assert v.dtype.str=='|u1' and v.shape==(k.size,4)
   a.reshape(-1,4)[k]=v
  assert H(a.tobytes())==r[s]['rgbaSHA256']
  return a
 a,b,o=map(restore,('A','B','restore'))
 assert np.array_equal(o,old) and all(np.array_equal(z[:,:,3],old[:,:,3]) for z in (new,a,b))
 rgb=old[:,:,:3].astype('i2')-new[:,:,:3].astype('i2')
 delta=np.abs(rgb).max(2)
 chroma=(a[:,:,:3]!=b[:,:,:3]).any(2)
 support=polys(r['projection'],r['view'],W,np.array([1200,760]),qualification['rectangle'])
 spill=pixel_squares(support,delta>0)
 markers_spill=pixel_squares(support,chroma)
 assert spill==markers_spill==0 and not np.any((delta>0)&~chroma)
 strong=int((delta>6).sum()); adequate=int((delta>2).sum()); all_code=int((delta>0).sum())
 luma=float(np.median(rgb[(delta>2)&chroma]@np.array([.2126,.7152,.0722])))
 assert len(support)==14 and strong>=175 and adequate>=600 and chroma.sum()>=1200
 assert strong==r['result']['rgbOver6'] and abs(luma-r['result']['medianSignedLumaLoss'])<1e-9
 assert r['result']['exactStockQueueAndCalls'] and r['result']['exactHookRestore']
 rows.append({'timeS':r['pose']['t'],'strong':strong,'adequate':adequate,'anyRgb':all_code,'medianLuma':luma,
  'originalClippedFaces':len(support),'anyPixelOutside':spill,'markerPixelsOutside':markers_spill,
  'restoresRgbaExactly':True,'artPass':luma<=14,'actualUndilatedRolePixels':int(chroma.sum())})
print(json.dumps({'role':'Native optical replay paired on exact rank of existing optional owner',
 'nativeReceiptHash':H((src/'receipt.json').read_bytes()),'signedSourceRegistration':H(ref.read_bytes()),
 'scope':'Independently clipped world-space owner and exact original pixel square bounds. Original archived test separately marks wet and adjacent stock roles. Not end-user performance or full cliff geometry.',
 'recheck':rows,'both':len(rows)==2 and all(x['artPass'] for x in rows)},indent=2))
