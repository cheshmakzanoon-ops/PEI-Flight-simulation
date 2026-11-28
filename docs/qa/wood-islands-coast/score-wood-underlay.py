"""Require exact per-pixel native sky transfer with every original opaque role held."""
from pathlib import Path
import json,sys
from hashlib import sha256
from PIL import Image
import numpy as np
R,P,O=map(Path,sys.argv[1:]);rule=json.loads(P.read_text());raw=json.loads(R.read_bytes())
assert raw['status'].startswith('CAPTURED') and len(raw['windows'])==3 and not raw['outside'] and not raw['errors']
w,h=1200,760
l,t,r,b=rule['oldViewApertureXYXY']
ap=np.zeros((h,w),bool);ap[t:b,l:r]=True
A,B=map(np.array,rule['palette']);D=A-B
def bytesOf(z):
 v=(R.parent/z['file']).read_bytes()
 assert sha256(v).hexdigest()==z['sha256'] and len(v)==z['bytes']
 return v
def image(n):
 bytesOf(n);im=Image.open(R.parent/n['file']).convert('RGBA');assert im.size==(w,h)
 return np.asarray(im,dtype=np.int16)
def count(a,b,base):
 k=np.full(base.shape[:2],-1,np.int8);d=4*(a[:,:,:3]-b[:,:,:3])
 for i in range(5):
  v=((abs(d-i*D))<=4).all(2)
  assert not (k[v]>=0).any()
  k[v]=i
 assert (k>=0).all()
 assert (a[:,:,:3][k==4]==A).all() and (b[:,:,:3][k==4]==B).all()
 assert np.array_equal(a[k==0],base[k==0]) and np.array_equal(b[k==0],base[k==0])
 return k
def projected(c,m):
 g=np.frombuffer(bytesOf(c),'<f4').reshape(-1,3).astype(float);assert g.shape==(192,3)
 clip=np.eye(4)
 for k in ['projectionMatrix','viewMatrix','modelMatrix']:clip=clip@np.asarray(m[k],float).reshape(4,4,order='F')
 q=(clip@np.c_[g,np.ones(len(g))].T).T
 return q
def region(p):
 out=np.zeros((h,w),bool)
 for row in p.reshape(-1,3,2):
  lo=np.maximum(0,np.floor(row.min(0)-1.).astype(int));hi=np.minimum([w,h],np.ceil(row.max(0)+1.).astype(int))
  x0,y0=lo;x1,y1=hi
  if x1<=x0 or y1<=y0:continue
  y,x=np.ogrid[y0+.5:y1+.5,x0+.5:x1+.5]
  c=np.ones((y1-y0,x1-x0),bool);d=c.copy()
  for j,(a,b) in enumerate(row):
   u,v=row[(j+1)%3]-[a,b];edge=u*(y-b)-v*(x-a);g=.56*(abs(u)+abs(v))+1e-6
   c&=edge>=-g;d&=edge<=g
  out[y0:y1,x0:x1]|=c|d
 return out
O.mkdir()
out=[]
for i,f in enumerate(raw['windows']):
 images={k:image(v) for k,v in f['images'].items()}
 o,s=images['original'],images['seat']
 assert f['images']['original']==f['images']['restore'] and all(np.array_equal(o[:,:,3],v[:,:,3])for v in images.values())
 changed=np.any(o!=s,2)
 assert all(z.get('samples') is False for z in f['blends'])
 solved=f['clipGuard'];old_view=f['record']['original']['water']['uniforms']
 identity=np.eye(4).reshape(-1,order='F').tolist()
 transform={**old_view,'modelMatrix':identity}
 proof=projected(solved['words'],transform)
 clip_test=[float(q.max()) for q in [proof[:,3]+proof[:,0],proof[:,3]-proof[:,0],
                     proof[:,3]+proof[:,1],proof[:,3]-proof[:,1],proof[:,3]]]
 if i>0:
  assert solved['clipHidden'] and min(clip_test)<-.12 and not changed.any()
  assert np.array_equal(images['sealA'],images['seat']) and np.array_equal(images['sealB'],images['seat'])
  if i==2:assert all(f['images']['original']==z for z in f['images'].values())
  out.append({'travelM':f['travel'],'unchangedOriginalColor':True,'actualCameraClipUpperBounds':clip_test,
              'literalAllNativeFramesIdentical':i==2,'inapplicableBlendQueryBecauseNoProjectedShape':True})
  continue
 assert not solved['clipHidden']
 shape=f['record']['seat']['seal'];q=projected(f['wire']['seal'],shape['uniforms']);assert (q[:,3]>.08).all()
 assert f['wire']['seal']['sha256']==solved['words']['sha256']
 p=(q[:,:2]/q[:,3,None]*.5+.5)*[w,-h]+[0,h]
 support=region(p)
 assert np.all(changed<=support)
 ceiling=count(images['skyA'],images['skyB'],o)
 future=count(images['in-skyA'],images['in-skyB'],s)
 solid=count(images['sealA'],images['sealB'],s)
 assert not ((solid>0)&~support).any() and not (changed&~(solid>0)).any()
 assert np.array_equal(ceiling,future+solid),'the new opaque face did not come exclusively from original sky'
 assert not (changed&~ap).any()
 for k in ['curtain','water','terrain']:
  old=count(images[k+'A'],images[k+'B'],o);new=count(images['in-'+k+'A'],images['in-'+k+'B'],s)
  assert np.array_equal(old,new),k+' changed ownership'
 if i==0:
  count_old=int(ceiling.sum())
  assert count_old>128 and int(solid.sum())>=max(128,count_old*.50)
  assert changed.any()
  check=Image.new('RGB',(2*(r-l)+6,b-t),(39,51,54))
  for j,z in enumerate([o,s]):
   check.paste(Image.fromarray(z[t:b,l:r,:3].astype(np.uint8),'RGB'),(j*(r-l+6),0))
  check.save(O/'actual-shore-before-after-1x.png',optimize=True)
 else:
  assert not changed.any() and not solid.any()
 out.append({'travelM':f['travel'],'perPixelSkyConservationExact':True,'originalTerrainSeaCurtainExact':True,
             'oldSkySamples':int(ceiling.sum()),'newSkySamples':int(future.sum()),'newCurtainSamples':int(solid.sum()),
             'changedRGBPixels':int(changed.sum()),'normalizedExteriorChanges':int((changed&~support).sum()),
             'effectivelyHiddenLater':bool(i)})
print(json.dumps({'scope':'Private render-only sky closure. Original source, hardware alpha, coast sign and physics unchanged. No surveyed coastline or product admission.','windows':out},indent=2))
