"""Detach only observed old N112 and NRN polygons in the corner model's frame."""
import gzip,hashlib,json,sys
from pathlib import Path
import numpy as np
old=Path(sys.argv[1]);sha=lambda b:hashlib.sha256(b).hexdigest()
rec=(old/'receipt.json').read_bytes();assert sha(rec)=='495ca5363c45701ce672e5ceff5892652add8b8bed8021a1ada46938004b5436'
receipt=json.loads(rec);cut=receipt['nativeCuts']['190']
def load(n,k):
 owner=next(x for x in cut['nativeOwners']if x['owner']==n)
 link=next(x for x in owner['binds']if x['key']==k)
 record=next(x for x in cut['assets']if x['file']==link['file'])
 b=(old/record['output']).read_bytes()
 if record.get('archiveEncoding')=='gzip':
  assert sha(b)==record['archiveSHA256'];b=gzip.decompress(b)
 assert sha(b)==record['sha256'] and len(b)==link['bytes']
 return b,record['sha256']
def stock(n):
 data,hash=load(n,'position')
 cpu=next(x for x in cut['cpuCoowners']if x['owner']==n)
 model=np.array(cpu['M'],dtype=np.float64).reshape(4,4,order='F')
 a=np.frombuffer(data,dtype='<f4').reshape(-1,3).astype(np.float64)
 assert a.shape[0]==cpu['P']['count'] and np.isfinite(a).all()
 p=np.column_stack((a,np.ones(len(a))))@model.T
 return p[:,:3],hash
base,baseHash=stock('aeb:q032122')
a,b=15333,15417; n=a+5*6;orig=base[n+5].copy();orig[1]=base[a:a+60:6,1].min()
edge=base[n]-base[n+5];edge[1]=0;length=np.linalg.norm(edge);u=edge/length
assert abs(length-13.249)<.005
v=np.array([-u[2],0,u[0]]);rot=np.stack((u,[0,1,0],v),axis=1)
assert np.max(np.abs(rot.T@rot-np.eye(3)))<2e-15 and np.linalg.det(rot)>.99999999
coords=(base[a:b]-orig)@rot
assert np.max(np.abs(coords@rot.T+orig-base[a:b]))<1e-10
box=[[-32,44],[-39,35]]
def cutout(x,axis,value,gt):
 a=[]
 for i,p in enumerate(x):
  q=x[(i+1)%len(x)];lp=p[axis]-value;lq=q[axis]-value
  inside=lp>=0 if gt else lp<=0
  outside=lq<0 if gt else lq>0
  if inside:a.append(p)
  if inside==outside:
   t=lp/(lp-lq)
   if 0<t<1:a.append(p+(q-p)*t)
 return a
def polygon(a):
 q=list(a)
 for k,axis in enumerate((0,2)):
  for i in (0,1):
   if len(q)<3:return []
   q=cutout(q,axis,box[k][i],i==0)
 return q
def clip(pts,tris,attrs=None):
 p=(pts-orig)@rot
 n=0;out=[];active=[];maxPlane=0.
 for i,indices in enumerate(tris):
  q=p[indices]
  if np.any(q[:,[0,2]].max(0)<np.array(box)[:,0])or np.any(q[:,[0,2]].min(0)>np.array(box)[:,1]):continue
  col=np.column_stack((q,attrs[indices])) if attrs is not None else q
  cropped=polygon(col)
  if len(cropped)<3:continue
  N=np.cross(q[1]-q[0],q[2]-q[0]);Z=np.linalg.norm(N)
  if Z<1e-9:continue
  n0=len(out)
  for j in range(1,len(cropped)-1):
   a,b,c=cropped[0],cropped[j],cropped[j+1]
   if np.linalg.norm(np.cross(b[:3]-a[:3],c[:3]-a[:3]))<=1e-9:continue
   out.extend([a.tolist(),b.tolist(),c.tolist()])
   maxPlane=max(maxPlane,*[abs(np.dot(t[:3]-q[0],N))/Z for t in (a,b,c)])
  if len(out)!=n0:active.append(i)
 assert out and len(out)%3==0 and maxPlane<1e-8
 return {'sourceTriangleIds':active,'emittedTriangles':len(out)//3,'maxSourcePlaneDistanceM':maxPlane,'vertices':out}
ground,groundP=stock('ground:10-12');g,gE=load('ground:10-12','index')
indices=np.frombuffer(g,dtype='<u2').reshape(-1,3);assert len(indices)==25088
road,roadP=stock('road:-7,1');c,roadC=load('road:-7,1','color')
colour=np.frombuffer(c,dtype='<f4').reshape(-1,3);assert np.isfinite(colour).all() and len(colour)==len(road)==9258
G=clip(ground,indices);R=clip(road,np.arange(len(road)).reshape(-1,3),colour)
assert 12196 in G['sourceTriangleIds']
assert 0<R['emittedTriangles']<900 and 0<G['emittedTriangles']<200
meta={'scope':'Signed in-game ground and road geometry rebased into the detached q032122/236 art frame, no new grades, no street texture, camera or placement released',
 'sourceReceiptSHA256':sha(rec),'source':{'aebPosition':baseHash,'groundPosition':groundP,'groundIndex':gE,'roadPosition':roadP,'roadColor':roadC},
 'sourceWindows':[190],'hardwareScale':4,'detachedBoxXZ':box,'worldOriginInPrivateReplayOnly':orig.tolist(),
 'rotation':rot.tolist(),'ground':G,'road':R}
Path('DETACHED-CONTEXT.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')
print(json.dumps({'geometryOnly':True,'ground':G['emittedTriangles'],'road':R['emittedTriangles'],'sha256':sha(Path('DETACHED-CONTEXT.json').read_bytes())}))
