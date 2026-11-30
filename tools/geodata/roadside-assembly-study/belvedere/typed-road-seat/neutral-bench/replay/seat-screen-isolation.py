"""Independent union of all pixel boxes touched by signed bench road faces."""
from hashlib import sha256
from pathlib import Path
import argparse,json
import numpy as np

F64=lambda v:np.asarray(v,dtype=float).reshape((4,4),order='F')
planes=np.array([[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]],dtype='d')
def clipping(t):
 p=np.asarray(t,float)
 for a in planes:
  levels=p@a
  if np.all(levels>=0):continue
  if np.all(levels<0):return None
  q=[]
  for i,b in enumerate(p):
   dl,dr=levels[i-1],levels[i];src=p[i-1]
   if (dl>=0)!=(dr>=0):q.append(src+(dl/(dl-dr))*(b-src))
   if dr>=0:q.append(b)
  if len(q)<3:return None
  p=np.asarray(q)
 if np.any(p[:,3]<=0):raise ValueError('invalid projected position')
 return p

def touched(out, points):
 H,W=out.shape
 x0=max(0,int(np.floor(points[:,0].min())));x1=min(W,int(np.ceil(points[:,0].max())))
 y0=max(0,int(np.floor(points[:,1].min())));y1=min(H,int(np.ceil(points[:,1].max())))
 if x1<=x0 or y1<=y0:return
 a=np.roll(points,-1,axis=0)-points
 centers=np.mgrid[y0+.5:y1,x0+.5:x1][::-1]
 alive=np.ones(centers[0].shape,bool)
 for line in a:
  n=[-line[1],line[0]]
  b=points@n
  half=.5*(abs(n[0])+abs(n[1]))
  s=n[0]*centers[0]+n[1]*centers[1]
  alive&=(s+half>=min(b))&(s-half<=max(b))
 out[y0:y1,x0:x1]|=alive
def explicit32(x,m):
 d=x.astype('<f4')[...,None,:]*m.astype('<f4')
 return ((d[...,0]+d[...,1])+d[...,2])+d[...,3]
def sheet(mask,points,P,V,M):
 H,W=mask.shape
 h=np.concatenate([points,np.ones((*points.shape[:2],1))],axis=-1)
 variants=[((h@M.T)@V.T)@P.T,explicit32(explicit32(h,V@M),P),
           explicit32(explicit32(explicit32(h,M),V),P),explicit32(h,P@V@M)]
 for v in variants:
  for t in v:
   o=clipping(t)
   if o is None:continue
   xy=.5*o[:,:2]/o[:,3:]
   p=np.c_[(.5+xy[:,0])*W,(.5-xy[:,1])*H]
   touched(mask,p)

def load(d):
 pin=json.loads((d/'virtual-source/OCCUPANCY-INPUTS.json').read_bytes())
 m=json.loads((d/'seat-geometry/DETACHED-ROAD-796.json').read_bytes())
 raw=(d/'virtual-source/road-position.bin').read_bytes()
 assert sha256(raw).hexdigest()=='63a4d97c0b4fe9de43d833b85849c7674cbf19aa8ec27e3e1fc817171cf0f93a'
 p=(d/'seat-geometry/position.bin').read_bytes()
 assert sha256(p).hexdigest()=='1c3d1d257a8c65c73fa2433039766f9fa60cce9bd6c35f987703a2e6932bf1e7'
 assert pin['oldRoadMatrix']==m['oldModel'] and m['oldRemoved']==[12750,12798]
 old=np.frombuffer(raw,'<f4').reshape((37260,3))[12750:12798].reshape((16,3,3))
 new=np.frombuffer(p,'<f4').reshape((50,3,3))
 return old,new,F64(pin['oldRoadMatrix'])
def one(camera,d,files,dims,top=False):
 W,H=dims;P,V=F64(camera['P']),F64(camera['V'])
 assert np.isfinite(P).all() and np.isfinite(V).all()
 a,b,M=load(d)
 old_mask=np.zeros((H,W),bool);new_mask=np.zeros_like(old_mask)
 sheet(old_mask,a,P,V,M);sheet(new_mask,b,P,V,M)
 mask=old_mask|new_mask;old_only=old_mask&~new_mask;new_only=new_mask&~old_mask
 r={'roadSignedPotentialAreaPixelBoxes':int(mask.sum()),
    'potentialExclusiveOldNew':[int(old_only.sum()),int(new_only.sum())]}
 if files:
  before,fit,repeat,restore=[p.read_bytes()for p in files]
  assert len(before)==len(fit)==len(repeat)==len(restore)==W*H*4
  assert before==restore and fit==repeat
  p,q=[np.frombuffer(v,'u1').reshape(H,W,4)[::1 if top else -1] for v in (before,fit)]
  assert (p[...,3]==255).all()and (q[...,3]==255).all()
  diff=np.abs(p[...,:3].astype('<i2')-q[...,:3].astype('<i2')).max(-1)
  counts=[int((diff>=k).sum())for k in (1,4,10)]
  changed=(diff>0)
  r.update(rawSHA=[sha256(v).hexdigest()for v in (before,fit,repeat,restore)],
           differentRGBAtLeastDelta1_4_10=counts,exteriorRGBChanges=int((changed&~mask).sum()),
           strongIsolationOldNewRGBDelta4=[int(((diff>=4)&z).sum())for z in (old_only,new_only)],
           exactOpaqueAlpha=True,repeatRestoreExact=True)
 return r

if __name__=='__main__':
 p=argparse.ArgumentParser(__doc__);p.add_argument('source',type=Path);p.add_argument('camera',type=Path)
 p.add_argument('--raw',type=Path,nargs=4,metavar=('OLD','FIT','REPEAT','RESTORE'));p.add_argument('--raster',default='1200x760')
 p.add_argument('--top-down',action='store_true',help='readback already ordered top-left to bottom-right');a=p.parse_args(); root=json.loads(a.camera.read_bytes());dims=tuple(map(int,a.raster.split('x')))
 if 'schedule'in root:
  assert a.raw is None
  vals=[{'fpsModel':q['hz'],'cameraD':v['actualModeledTravel'],**one(v,a.source,None,dims)} for q in root['schedule'] for v in q['views']]
 else:vals=[one(root,a.source,a.raw,dims,a.top_down)]
 print(json.dumps({'scope':'Same-camera low-load geometry-only benchmark. Potential support union over four projection rounding models, no padded exterior. No ordinary game/flight materials, real tree/camera exposure or default improvement claim.', 'rows':vals},indent=2))
