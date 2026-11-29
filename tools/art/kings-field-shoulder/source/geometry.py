"""Exact R187 input planes and immutable candidate triangles, independent geometry-only tests; no raw survey."""
import json,sys,math
from hashlib import sha256
from collections import defaultdict
from pathlib import Path
import numpy as np
from scipy.ndimage import label
from pyproj import Transformer
D=Path(__file__).resolve().parent
sha=lambda b:sha256(b).hexdigest()
def require(condition,why):
 if not bool(condition):raise ValueError(why)
def cross(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
def mm_bbox(i):return i.min(1),i.max(1)
def planar(v):
 q=v[..., [0,2]];a=q[...,0,:];u=q[...,1,:]-a;k=q[...,2,:]-a
 return a,u,k,cross(u,k)
def barycentric(tris,p):
 a,u,k,de=planar(tris)
 v=p-a
 t1=cross(v,k)/de
 t2=cross(u,v)/de
 return np.stack([1-t1-t2,t1,t2],axis=-1)
def pointSeg(P,A,B):
 uv=B-A;q=P-A
 t=np.clip((q*uv).sum(-1)/(uv*uv).sum(-1),0.,1.)
 return np.linalg.norm(q-uv*t[...,None],axis=-1)
def segment_distance(T,A,B):
 # Distance from each of the N closed triangles to the one finite closed segment; no angular/tile proxy.
 pair=np.min(pointSeg(T,A,B),axis=1)
 for x in (A,B):
  U=np.roll(T,-1,axis=1)
  pair=np.minimum(pair,np.min(pointSeg(x,T,U),axis=1))
  e=(U-T);w=cross(e,x-T);inside=(w>=0).all(1)|(w<=0).all(1)
  pair[inside]=0.
 u=B-A
 for x,y in zip(T.transpose(1,0,2),np.roll(T,-1,axis=1).transpose(1,0,2)):
  v=y-x
  de=cross(u,v);nz=np.abs(de)>1e-15;df=np.where(nz,de,1.)
  se=cross(x-A,v)/df;st=cross(x-A,u)/df
  pair[nz&(se>=0)&(se<=1)&(st>=0)&(st<=1)]=0.
 return pair
class Geometry:
 def __init__(self,folder,manifest_sha):
  b=(folder/'CANDIDATE-SHA256SUMS').read_bytes();require(sha(b)==manifest_sha,'exact final candidate seal')
  self.m=manifest_sha
  for line in b.decode().splitlines():
   stamp,name=line.split(maxsplit=1)
   # The offline bundle never redistributes surveyed source elevations. Output and code pins remain mandatory.
   if name=='author-dtm.json' and not (folder/name).exists():
    require(manifest_sha=='24d1fcb1c2835fb79378d66ab60a5e59c53f7a763514e182519983d3879fb500' and stamp=='ba1f8e5a87ee1719b5fbeb66591e2c5d1134fe95d46e089f81f5798b34dfaa02' and sha((folder/'author-custody.json').read_bytes())=='e440e39a0a1d2f33a82cdc704104eeb7a50f3cd4e1443c345cef2de81b24a770','precisely the one archived upstream source input')
    continue
   require('/' not in name and '..' not in name and sha((folder/name).read_bytes())==stamp,'exact closed allowlist '+name)
  a=(D/'stock.json').read_bytes();require(sha(a)=='f3ca3ccaab8157b3929271e1ca5d566566667e16ab612f28101e24b0a1d2ba8b','exact Three stock')
  S=self.s=json.loads(a);J=self.j=json.loads((folder/'mesh.json').read_text())
  self.geo=S['geo'];self.O=np.asarray(S['origin']);require(J['origin']==S['origin'],'fixed stock transform')
  self.previous={};self.addresses={};self.dy=.12
  self.cellIds=[tuple(s['cell']) for s in S['rows']]
  for s in S['rows']:
   local=np.asarray(s['xyz'])-self.O;p=dict(zip(s['addresses'],local))
   self.addresses.update(p)
   c=tuple(s['cell'])
   self.previous[c]=np.asarray([p[i]for i in s['originalFace']]).reshape(2,3,3)
  self.old=np.concatenate(list(self.previous.values()),axis=0)
  for f in ('faces','position','parents','rim-addresses','weight'):
   require(sha((folder/(f+'.bin')).read_bytes())==J['sha256'][f],'draw packet '+f)
  self.P=np.fromfile(folder/'position.bin','<f4').reshape(-1,3).astype(np.float64)
  self.I=np.fromfile(folder/'faces.bin','<u2').reshape(-1,3)
  self.Parents=np.fromfile(folder/'parents.bin','u1').reshape(-1,3)
  self.R=np.fromfile(folder/'rim-addresses.bin','<i4');self.W=np.fromfile(folder/'weight.bin','<f4')
  require(len(self.P)==J['localVertices'] and len(self.I)==len(self.Parents)==J['localTriangles'] and len(self.P)==len(self.R)==len(self.W) and self.I.max()<len(self.P) and np.isfinite(self.P).all() and np.isfinite(self.W).all() and ((self.W>=0)&(self.W<=1)).all(),'exact valid typed array sizes')
  require(set(tuple(c)for c in self.Parents[:,:2])==set(self.cellIds),'all and only nine fixed stock cells')
  self.C=self.P[self.I];self.Q=self.C[:,:,[0,2]]
  self.cells=np.asarray(self.cellIds,dtype=int)
  self.ix={i:np.nonzero((self.Parents[:,:2]==i).all(1))[0]for i in self.cellIds}
  self.pc={c:self.C[ix]for c,ix in self.ix.items()}
  self.xy=lambda p:np.asarray(p)[..., [0,2]]
  self.lonlat=Transformer.from_crs(3979,4326,always_xy=True)
  self.xyTransform=lambda e,n:self.world(*self.lonlat.transform(e,n))
 def world(self,lon,lat):
  G=self.geo
  return np.stack([(lon-G['origin']['lon'])*G['lonM']-self.O[0],(G['origin']['lat']-lat)*G['latM']-self.O[2]],axis=-1)
 def guard(self):
  self.edges=edges=defaultdict(list)
  for i,face in enumerate(self.I):
   for u,v in zip(face,np.roll(face,-1)):edges[tuple(sorted([int(u),int(v)]))].append([int(u),int(v),i])
  boundary=[(u,v)for (u,v),entries in edges.items()if len(entries)==1]
  newB=set(tuple(sorted([int(self.R[u]),int(self.R[v])]))for u,v in boundary)
  oldB=set(tuple(sorted(s['addresses']))for s in self.s['rim'])
  require(len(boundary)==len(newB)==len(oldB)==16 and newB==oldB,'sixteen actual stock unsplit edges, no new rims')
  require(all(len(v)==1 or(len(v)==2 and v[0][0]==v[1][1] and v[0][1]==v[1][0])for v in edges.values()),'manifold orientation')
  require(set(self.R[self.R>=0])==set(x for u,v in oldB for x in (u,v)) and np.sum(self.R>=0)==16,'exact original addresses')
  require(all(np.array_equal(self.P[i],self.addresses[k])for i,k in enumerate(self.R)if k>=0),'lossless original Float32 ring and origin')
  crossC=np.cross(self.C[:,1]-self.C[:,0],self.C[:,2]-self.C[:,0])
  require((crossC[:,1]>0).all(),'exact positive world Y orientation, no inverted/degenerate triangles')
  stockCandidate=np.asarray([self.previous[(i,j)][k]for i,j,k in self.Parents])
  rows=np.stack([barycentric(stockCandidate,self.Q[:,k])for k in range(3)],axis=1)
  excursions=np.max(np.maximum(0,-rows))
  require(excursions<3e-6,'each face same old parent half, only measured F32 arithmetic')
  oldYs=(rows*stockCandidate[:,None,:,1]).sum(2)
  displacement=self.C[:,:,1]-oldYs
  close=np.max(np.abs(displacement),axis=1)
  relerr=2e-6
  genuinelyChanged=close>relerr
  m=np.min(np.stack([segment_distance(self.Q,*self.xy(np.asarray(r['xyz'])-self.O))for r in self.s['rim']]),axis=0)
  near=m<2.0-5e-9
  OldN=np.cross(stockCandidate[:,1]-stockCandidate[:,0],stockCandidate[:,2]-stockCandidate[:,0])
  both=(crossC*OldN).sum(1)/(np.linalg.norm(crossC,axis=1)*np.linalg.norm(OldN,axis=1))
  measured={'rimExact':True,'oldOuterEdges':len(boundary),'deltaTriangles':len(self.I)-18,'maxParentHalfBarycentricExcursion':float(excursions),
   'minimumGenuinelyChangedTriangleReachFromActualRimM':float(np.min(m[genuinelyChanged])),'bandTestGeometricRoundingBoundMetres':relerr,
   'maxVertexDeviationAmongAllFacesThatIntersect2mStripMetres':float(close[near].max()),'changedFaceCountTouching2mStrip':int((genuinelyChanged&near).sum()),
   'worstWholeFaceNormalAngleAmongFacesIntersecting2mStripDegrees':float(np.degrees(np.arccos(np.clip(both[near],-1,1))).max()),
   'nativePixelCaveat':'An exact unsplit border does not validate unchanged near-edge rendering; retain native source old look, derivatives, and no external change.'}
  self.near=m
  self.collarOk=not bool(np.any(genuinelyChanged&near))
  return measured
 def intersect(self,ps,faces,weights=None):
  # Indexed barycentric vertical exact planes; deterministic subdivision not an IXY height map.
  ps=np.asarray(ps);z0=np.full(len(ps),np.nan);w0=np.full(len(ps),np.nan)
  for a in range(0,len(ps),128):
   Q=ps[a:a+128];rv=barycentric(faces[None,...],Q[:,None,:])
   accept=(rv>=-2e-10).all(2)
   eff=accept.any(1)
   inds=np.nonzero(eff)[0]
   ix=np.argmax(accept,axis=1)[inds]
   B=rv[inds,ix]
   z0[a+inds]=(B*faces[ix,:,1]).sum(1)
   if weights is not None:w0[a+inds]=(B*weights[ix]).sum(1)
  return z0,w0
 def calc(self,xy,cell=None):
  oot=np.full(len(xy),np.nan);nt=np.full(len(xy),np.nan);wat=np.full(len(xy),np.nan)
  for c in ([tuple(cell)] if cell is not None else self.cellIds):
   ia=self.previous[c]
   ta=self.xy(ia).reshape(-1,2);mn=ta.min(0);mx=ta.max(0)
   pick=np.nonzero(((xy>=mn-1e-9)&(xy<=mx+1e-9)).all(1))[0]
   if len(pick)==0:continue
   st,_=self.intersect(xy[pick],ia)
   nu,w=self.intersect(xy[pick],self.pc[c],self.W[self.I[self.ix[c]]])
   ok=np.isfinite(st)&np.isfinite(nu)
   oot[pick[ok]]=st[ok];nt[pick[ok]]=nu[ok];wat[pick[ok]]=w[ok]
  return oot,nt,wat
 def geographical_area(self,p):
  poly=np.asarray(p['partition']['bounds3979ExactCapture'])
  xx=np.arange(math.floor(poly[0,0]),math.ceil(poly[1,0]))
  yy=np.arange(math.floor(poly[0,1]),math.ceil(poly[1,1]))
  X,Y=np.meshgrid(xx+.5,yy+.5)
  q=self.xyTransform(X,Y).reshape((-1,2))
  old,new,s=self.calc(q)
  distance=np.min(np.stack([pointSeg(q,*self.xy(np.asarray(r['xyz'])-self.O))for r in self.s['rim']]),axis=0)
  valid=np.isfinite(new)&(distance>=12.)&(s>=1.-1e-7)
  reaches=((new-old)>.60)&valid
  L,n=label(reaches.reshape(X.shape))
  cs=np.bincount(L.ravel())[1:]
  return {'resolutionM':1,'coreNative3979Cells':int(valid.sum()),'sourceSupportedUpwardAbove.60M2':int(reaches.sum()),'positive4WayComponentCount':int(n),'largestCoherentSquareMetres':int(max(cs,default=0)),'lockedAreaThresholdM2':4000,'pass':bool(max(cs,default=0)>=4000)}
if __name__=='__main__':
 g=Geometry(Path(sys.argv[1]),sys.argv[2]);a=g.guard();p=json.loads((D/'prelock.json').read_text());print(json.dumps({'scope':'Geometry-only exact current stock and candidate source; no original held elevations accessed. Edge overlap tested on actual triangle/segment closed geometry.','manifestSHA256':g.m,'geometry':a,'continuousTwoMetreStripPass':g.collarOk,'geography':g.geographical_area(p)},indent=2))
