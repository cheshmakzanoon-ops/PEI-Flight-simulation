"""Replay compact public A/Bs and changed-pixel centre → actual hull sunlight.
No raw WebGL witness is inferred here. Supply the original packed position packet on stdin.
"""
import base64, hashlib, json, sys
from pathlib import Path
import numpy as np
from PIL import Image

W,H=1200,760
SEA=float(np.float32(-.055))
here=Path(__file__).resolve().parent
ref=json.loads((here/'capture.json').read_text())
optics=json.loads((here/'native-score.json').read_text())
packet=json.load(sys.stdin)
sha=lambda a:hashlib.sha256(a).hexdigest()
raw=base64.b64decode(packet['packedBodyPositions'],validate=True)
assert sha(raw)==packet['sha256']=='8190bc961d05f22152e3c441ac14d73136d0c66075f141eca72f9fcc8565354d'
prefix=raw[:3696*12]
assert sha(prefix)==ref['sourceHullPositionPrefixSHA256']
v=np.frombuffer(prefix,dtype='<f4').reshape(-1,3).astype(np.float64)
sun=np.asarray(ref['sunXYZ'],float)
assert len(v)==3696 and sun[1]>.7
def m(vals):return np.asarray(vals,dtype=np.float64).reshape(4,4,order='F')
for i,(row,s) in enumerate(zip(ref['positiveViews'],optics['windows'][:2])):
 p=here/row['file']
 assert sha(p.read_bytes())==row['webpSHA256']
 im=np.asarray(Image.open(p).convert('RGB'))
 l,t,r,b=row['cropLTRB'];w=r-l;h=b-t;g=row['centralGutterPx']
 assert len(im)==h and im.shape==(h,w*2+g,3)
 before,after=im[:,:w,:],im[:,w+g:,:]
 assert sha(before.tobytes())==row['oldCropRGBSHA256'] and sha(after.tobytes())==row['activeCropRGBSHA256']
 delta=after.astype(np.int16)-before.astype(np.int16)
 diff=np.max(np.abs(delta),2);y,x=np.where(diff>0);x=x+l;y=y+t
 assert len(x)==row['testedChangedActualPixelCentres']==s['totalRGBChanged'] and len(x)>2000
 assert row['changedBBox']==[int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
 assert int(diff.max())==row['maxRGBCodes']
 # Invert the recorded native standard camera, not a refitted camera. All
 # rays first intersect the original y=−.055 sea plane before testing sunlight.
 view=m(row['viewMatrix']);vp=m(row['projectionMatrix'])@view
 near=np.linalg.inv(vp)@np.vstack([2*(x+.5)/W-1,1-2*(y+.5)/H,-np.ones(len(x)),np.ones(len(x))])
 near[:3]/=near[3]
 eye=np.linalg.inv(view)[:3,3];dirs=near[:3].T-eye
 k=(SEA-eye[1])/dirs[:,1];assert np.all(k>0)
 water=eye+dirs*k[:,None]
 assert np.max(np.abs(water[:,1]-SEA))<1e-7
 assert np.array_equal(m(packet['modelMatrix']),m(row['ferryMatrix']))
 tri=(m(row['ferryMatrix'])@np.c_[v,np.ones(len(v))].T).T[:,:3].reshape(-1,3,3)
 a=tri[:,0];u=tri[:,1]-a;vv=tri[:,2]-a
 hvec=np.cross(sun,vv);det=np.einsum('ij,ij->i',u,hvec);ok=np.abs(det)>1e-11
 a,u,vv,hvec,inv=a[ok],u[ok],vv[ok],hvec[ok],1./det[ok]
 hits=0
 for start in range(0,len(water),64):
  d=water[start:start+64,None,:]-a[None,:,:]
  v1=np.einsum('nij,ij->ni',d,hvec)*inv
  cross=np.cross(d,u);v2=np.einsum('nij,j->ni',cross,sun)*inv
  tau=np.einsum('nij,ij->ni',cross,vv)*inv
  valid=(v1>=0)&(v2>=0)&(v1+v2<=1)&(tau>0)
  hits+=np.any(valid,1).sum()
 assert hits==len(water)==row['hitsOriginalHull3DWorldSunRay']
 print(f"Flight {i+1}: {hits}/{len(water)} changed pixel centres ray-hit original opaque steel from sea toward sun.")
assert ref['lateNegative']['all20ImageBytesMatchOriginal'] and ref['lateNegative']['activeGain']==1
assert optics['windows'][2]['literalShipMaxClipW']<0 and optics['windows'][2]['fullProjectedHullCastMaxClipW']<0
print('Archived late control: gain was active, no positive-W hull or cast. Full late identity is recorded, not reconstructed from crops.')
