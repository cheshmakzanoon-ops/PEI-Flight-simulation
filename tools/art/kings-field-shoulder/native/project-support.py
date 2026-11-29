"""Independent projected receiver QA; exact old and new faces, clipped polygons, no padded boxes.
Input: exact V2 folder, and run.json with frames [{V,P,width,height,time,old,new,oldA,oldB,newA,newB,...}]; file paths relative to fixture.
"""
from pathlib import Path
import sys,json
import numpy as np
from PIL import Image
from geometry import Geometry,require,sha
def polyclip(poly,signed):
 result=[]
 for a,b in zip(poly,poly[1:]+poly[:1]):
  fa,fb=signed(a),signed(b)
  if fa>=0.:result.append(a)
  if (fa>=0.) != (fb>=0.):result.append(a+(b-a)*(fa/(fa-fb)))
 return result
def area(Q):
 if len(Q)<3:return 0.
 x=np.asarray(Q);x=x-x[0]
 return abs(np.sum(x[:,0]*np.roll(x[:,1],-1)-x[:,1]*np.roll(x[:,0],-1)))/2.
def project(v,V,P,sz):
 M=np.reshape(P,(4,4),order='F')@np.reshape(V,(4,4),order='F')
 H=np.concatenate([v,np.ones((*v.shape[:2],1))],axis=-1)
 C=H@M.T;out=[]
 for q in C:
  P=list(q)
  for axis in range(3):
   for d in (-1,1):
    P=polyclip(P,lambda x:x[3]+d*x[axis])
  if P:
   X=np.asarray(P)
   p=(X[:,:2]/X[:,3,None]*[.5,-.5]+.5)*sz
   if area(p)>1e-10:out.append(p)
 return out
def support(polys,queries):
 # Full pixel squares; closed analytic polygon intersection tests without any padding.
 xy=queries[:,[1,0]].astype(float);ok=np.zeros(len(xy),dtype=bool)
 for p in polys:
  if ok.all():break
  mn=p.min(0);mx=p.max(0)
  ind=np.nonzero(~ok&(xy+1>mn).all(1)&(xy<mx).all(1))[0]
  if not len(ind):continue
  for i in ind:
   x,y=xy[i];poly=list(p)
   for F in [lambda v:v[0]-x,lambda v:x+1-v[0],lambda v:v[1]-y,lambda v:y+1-v[1]]:
    poly=polyclip(poly,F)
   if area(poly)>1e-10:ok[i]=True
 return ok
def read(path):
 return np.asarray(Image.open(path).convert('RGBA'))
def evaluate(f,base,g):
 size=[f['width'],f['height']]
 raw={k:read(base/f[k])for k in ['old','new','oldA','oldB','newA','newB','ordinary','restore']}
 a,b=raw['old'],raw['new']
 require([a.shape[1],a.shape[0]]==size==[1080,640] and all(r.shape==a.shape for r in raw.values()),'same actual prelocked viewport')
 require(np.array_equal(raw['ordinary'],a) and np.array_equal(raw['restore'],a),'ordinary and real exact stock restore both match')
 delta=np.max(np.abs(a[:,:,:3].astype(np.int16)-b[:,:,:3]),axis=-1)
 marks=(raw['oldA'][:,:,:3]!=raw['oldB'][:,:,:3]).any(2)|(raw['newA'][:,:,:3]!=raw['newB'][:,:,:3]).any(2)
 alpha=int(np.count_nonzero(a[:,:,3]!=b[:,:,3]));union=(delta>0)|marks;p=np.argwhere(union)
 outsideNative=int(np.count_nonzero((delta>0)&~marks))
 s=support(project(g.old+g.O,f['V'],f['P'],size),p)
 if not s.all():s[~s]=support(project(g.C+g.O,f['V'],f['P'],size),p[~s])
 visual={'time':f['time'],'changedRGB':int(np.count_nonzero(delta)),'strongRGB':int(np.count_nonzero(delta>2)),'affectedBoundsPx':None,
  'alphaDeltaPixels':alpha,'nativeMarkerPixels':int(np.count_nonzero(marks)),'RGBOutOfDirectMarker':outsideNative,
  'outOfIndependentNoPaddingWorldProjectionAll':int(np.count_nonzero((delta[p[:,0],p[:,1]]>0)&~s)),
  'outOfIndependentNoPaddingProjectionMarker':int(np.count_nonzero(marks[p[:,0],p[:,1]]&~s)),
  'rgbaA':sha(a.tobytes()),'rgbaB':sha(b.tobytes())}
 if np.any(delta):
  rows=np.argwhere(delta>0);visual['affectedBoundsPx']=[rows.min(0)[::-1].tolist(),rows.max(0)[::-1].tolist()]
 return visual
if __name__=='__main__':
 folder=Path(sys.argv[1]);fixture=Path(sys.argv[2]);j=json.loads(fixture.read_bytes())
 g=Geometry(folder,'24d1fcb1c2835fb79378d66ab60a5e59c53f7a763514e182519983d3879fb500')
 result=[evaluate(f,fixture.parent,g)for f in j['frames']]
 assert len(result)==2 and all(abs(row['time']-want)<=.2 for row,want in zip(result,[4,7]))
 print(json.dumps({'scope':'Same-frame native raw pixel comparison and independent exact world face projections, no padding. Additional Stage camera/queue/physics criteria not inferred from projection alone.','geometrySeal':g.m,'fixtureSHA256':sha(fixture.read_bytes()),'frames':result},indent=2))
