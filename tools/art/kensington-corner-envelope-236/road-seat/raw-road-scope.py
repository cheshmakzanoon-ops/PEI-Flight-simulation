"""Independently check same-camera changed display pixels against screen polygons."""
import argparse,json,hashlib,sys
from pathlib import Path
import numpy as np
from PIL import Image
h=lambda b:hashlib.sha256(b).hexdigest()
ROOT=Path(__file__).resolve().parent;W,H=1200,760
def mat(a):return np.array(a,dtype=np.float64).reshape(4,4,order='F')
I=np.eye(4)
planes=np.array([[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]],dtype=float)
def clip(a):
 q=list(a)
 for n in planes:
  if len(q)<3:return []
  r=[]
  for i,x in enumerate(q):
   y=q[(i+1)%len(q)];d=float(x@n);e=float(y@n)
   if d>=0:r.append(x)
   if d*e<0:r.append(x+(y-x)*d/(d-e))
  q=r
 return q
def raster(pol,mask):
 if len(pol)<3:return
 p=np.array(pol);s=p[:,:2]/p[:,3,None]*np.array([W/2,-H/2])+[W/2,H/2]
 if not np.isfinite(s).all():raise ValueError('nonfinite GPU homogeneous lane')
 x0,x1=max(0,int(np.ceil(s[:,0].min()))-1),min(W-1,int(np.floor(s[:,0].max())))
 y0,y1=max(0,int(np.ceil(s[:,1].min()))-1),min(H-1,int(np.floor(s[:,1].max())))
 if x0>x1 or y0>y1:return
 d=np.roll(s,-1,axis=0)-s
 cross=(s[:,0]*np.roll(s[:,1],-1)-s[:,1]*np.roll(s[:,0],-1)).sum()
 if abs(cross)<1e-10:return
 if cross<0:d=-d
 x,y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));hit=np.ones_like(x,dtype=bool)
 for (xx,yy),(a,b)in zip(s,d):
  # If even the best of the four closed square corners is outside a
  # polygon half plane, the square cannot take any physical sample.
  side=a*(y-yy)-b*(x-xx)+max(0,a)+max(0,-b)
  hit&=side>-1e-7
 mask[y0:y1+1,x0:x1+1]|=hit
def coverage(p,v,verts):
 a=np.column_stack((np.array(verts,dtype=np.float32)[:,:3],np.ones(len(verts))))
 M0,M1=mat(p),mat(v)
 paths=[(a@M1.T)@M0.T,a@(M0@M1).T,
  (a.astype(np.float32)@M1.astype(np.float32).T)@M0.astype(np.float32).T,
  a.astype(np.float32)@(M0.astype(np.float32)@M1.astype(np.float32)).T]
 hit=np.zeros((H,W),dtype=bool)
 for a in paths:
  for tri in a.reshape(-1,3,4).astype(float):
   raster(clip(tri),hit)
 return hit
def check_receipt(path):
 base=(ROOT/'DETACHED-CONTEXT.json').read_bytes();alt=(ROOT/'ROAD-SEAT.json').read_bytes()
 receipt=json.loads(path.read_bytes());orig=json.loads(base)['road']['vertices'];new=json.loads(alt)['vertices']
 assert receipt['complete']and receipt['geometrySHA256']==h(base)and receipt['roadSeatSHA256']==h(alt)and len(receipt['frames'])==6
 out=[]
 for i in range(0,len(receipt['frames']),2):
  l,r=receipt['frames'][i:i+2]
  assert (l['mode'],r['mode'])==('old','seated')and l['lens']==r['lens']and l['p']==r['p']and l['v']==r['v']
  imgs=[]
  for q in [l,r]:
   p=path.parent/q['file'];assert h(p.read_bytes())==q['sha256']
   z=np.asarray(Image.open(p).convert('RGBA'));assert z.shape==(H,W,4)and (z[:,:,3]==255).all();imgs.append(z)
  a,b=imgs;delta=np.max(np.abs(a[:,:,:3].astype(np.int16)-b[:,:,:3].astype(np.int16)),axis=2)
  m=coverage(l['p'],l['v'],orig)|coverage(l['p'],l['v'],new)
  extra=int((~m&(delta>0)).sum());strong=int((delta>=5).sum())
  out.append({'lens':l['lens'],'closedUnionPx':int(m.sum()),'changedRGB':int((delta>0).sum()),'strongAtLeastFive':strong,'exteriorRGB':extra,
              'matches':extra==0 and strong>0})
 return {'scope':'Paired detached road geometry evidence. Not original roadway texture, physics, property or release.','allExteriorZeroAndSignal':all(x['matches'] for x in out),'frames':out}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('receipt',type=Path);a=p.parse_args();print(json.dumps(check_receipt(a.receipt.resolve()),indent=2))
