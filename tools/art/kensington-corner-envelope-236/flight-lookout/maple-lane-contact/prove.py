"""Independent affine intersections of exact emitted surfaces with old pavement.

All tessellation uses issued F32 position lanes. Compute twice, once in
absolute F64 sums and once after independently rounding BOTH world origins
and uploaded model products to F32. Neither is a sample or driver proof.
"""
import gzip,json,sys,numpy as np
from hashlib import sha256
from pathlib import Path
from itertools import pairwise
from osgeo import ogr
ogr.UseExceptions()
I=Path(sys.argv[1])
H=lambda x:sha256(x).hexdigest()
load=lambda p:json.loads(Path(p).read_bytes())
fit,assoc,m,p=map(load,['FIT.json','ASSOCIATION.json','MESH.json','PRELOCK.json'])
F128=fit['typedGroundMatrix'][12:15];R128=fit['typedRoadMatrix'][12:15]
def source(kind,name,dtype,w):
 b=(I/(kind+'-'+name+'.bin')).read_bytes()
 assert H(b)==assoc['signedReceiver'][kind][name]['sha256']
 return np.frombuffer(b,dtype).reshape(-1,w)
g=source('ground','position','<f4',3)
ge=source('ground','index','<u2',3)
Guv=source('ground','uv','<f4',2)
r=source('road','position','<f4',3).reshape(-1,3,3)
assert m['scope']['changedFaces']==[12642,12643,12644]
oldIDs=np.array(m['scope']['changedFaces'])
originalF=ge[oldIDs]
org=np.array(fit['origin']);O=np.column_stack([fit['along'],fit['across']])
P,V=[np.asarray(assoc[k]).reshape(4,4).T for k in ['project','view']]
PV=P@V
W,Ht=1200,760

def lane(k,dtype,w):
 t=m['bits'][k];b=(Path('payload')/(k+'.gz')).read_bytes()
 assert H(b)==t['sha'];v=gzip.decompress(b)
 assert H(v)==t['rawSha'] and len(v)==t['bytes']
 return np.frombuffer(v,dtype).reshape(-1,w)

out={}
for arm in ['neutral','raised']:
 G=lane(arm+'-position.f32le','<f4',3)
 UV=lane(arm+'-uv.f32le','<f4',2)
 E=lane(arm+'-indices.u16le','<u2',3)
 A=lane(arm+'-mapleRoadbedChart.f32le','<f4',4)
 keep=np.delete(ge,oldIDs,axis=0)
 assert np.array_equal(g.view('<u4'),G[:len(g)].view('<u4'))
 assert np.array_equal(Guv.view('<u4'),UV[:len(Guv)].view('<u4'))
 assert np.array_equal(keep,E[:len(keep)])
 assert np.count_nonzero(A[:len(g)])==0
 changed=E[len(keep):]
 XYZ=G[changed]
 N=np.asarray([x[arm]for x in m['parts']],'<f4')
 if arm=='raised':
  N=np.concatenate([N,np.asarray([x[arm]for x in m['innerSkirts']],'<f4')])
 assert np.array_equal(N.view('<u4'),XYZ.view('<u4'))
 # Locate original floor coefficient at exact emitted F32 XZ, not at
 # higher-precision author-chart control/triangle centroids.
 lifted=[];flatY=[];deltaUV=[];raisedGradient=[];oldM2=0;newM2=0
 for i,tri in enumerate(m['parts']):
  native=int(tri['face']);indices=ge[native]
  old=g[indices].astype('d')
  before=G[changed[i]].astype('d')
  basis=lambda q:np.column_stack([q[:,[0,2]],np.ones(len(q))])
  src=basis(old);tgt=basis(before)
  slope=np.linalg.solve(src,old[:,1]);span=np.linalg.solve(src,Guv[indices])
  a=tgt@slope
  err=before[:,1]-a
  lifted.extend(err);deltaUV.extend((UV[changed[i]]-tgt@span).flatten())
  if arm=='neutral' or tri['role']==0:
   flatY.extend(err)
  elif np.ptp(err)>.00001:
   af=np.linalg.solve(tgt,before[:,1]);raisedGradient.append(abs(af[:2]@O[:,1]))
  newM2+=abs(np.linalg.det(tgt))/2
 for i in oldIDs:oldM2+=abs(np.linalg.det(basis(g[ge[i]].astype('d'))))/2
 assert abs(newM2-oldM2)<.0001 and max(map(abs,flatY))<.000015 and max(map(abs,deltaUV))<1e-7
 if arm=='raised':assert .66<max(lifted)<.67 and max(raisedGradient)<.35
 out[arm]={'allOriginalVertexWordsUnchanged':True,'unaffectedOriginalOrderedTriangles':len(keep),
  'replacementTriangles':len(changed),'peakAbsoluteAffineParentYErrorOutsideModeledLiftM':max(map(abs,flatY)),
  'peakAbsoluteParentUVError':max(map(abs,deltaUV)),'planAreaAbsoluteDifferenceM2':abs(newM2-oldM2)}
 if arm=='raised':out[arm].update(liftMinMaxM=[min(lifted),max(lifted)],peakCrossGrade=max(raisedGradient))
 assert np.array_equal(lane('original-indices.u16le','<u2',3),ge)

def ring(poly):
 b=ogr.Geometry(ogr.wkbLinearRing)
 for x,y in [*poly,poly[0]]:b.AddPoint_2D(float(x),float(y))
 g=ogr.Geometry(ogr.wkbPolygon);g.AddGeometry(b)
 assert g.IsValid()
 return g
def line(poly):
 l=ogr.Geometry(ogr.wkbLineString)
 for x,y in poly:l.AddPoint_2D(float(x),float(y))
 return l
def points(a):
 if a.IsEmpty():return []
 if a.GetGeometryName()=='POLYGON':return points(a.GetGeometryRef(0))
 if a.GetGeometryName().startswith('MULTI')or a.GetGeometryName()=='GEOMETRYCOLLECTION':return [v for i in range(a.GetGeometryCount())for v in points(a.GetGeometryRef(i))]
 return [a.GetPoint(i)[:2]for i in range(a.GetPointCount())]
def world(q,x,v):
 if v=='typedWorldFloat64':return np.asarray(q,'d')+np.asarray(x,'d')
 return (np.asarray(q,'<f4')+np.asarray(x,'<f4')).astype('d')
chart=lambda q:(q[..., [0,2]]-org)@O
base=lambda q:np.column_stack([q,np.ones(len(q))])
support=[x for x in m['parts']if x['role']!=0]
S=np.asarray([x['raised']for x in support],'<f4')
N=np.asarray([x['neutral']for x in support],'<f4')
K=np.asarray([x['raised']for x in m['innerSkirts']],'<f4')
assert len(K)==68
for mode in ['typedWorldFloat64','bothModelWorldFloat32']:
 old=world(r[512:522],R128,mode);ro=chart(old)
 fac=[(ring(q.tolist()),np.linalg.solve(base(q),z[:,1])) for q,z in zip(ro,old)]
 plane=world(S,F128,mode);pl=chart(plane);vertical=world(K,F128,mode);vs=chart(vertical)
 overlap=ogr.Geometry(ogr.wkbMultiPolygon)
 for edge,_ in fac:overlap.AddGeometry(edge)
 road=overlap.UnionCascaded();assert road.IsValid()
 exterior=0;minBelow=1e3;maxBelow=0.;n=0;overlaid=0.
 for tri,z in zip(pl,plane):
  pg=ring(tri.tolist())
  planeCoef=np.linalg.solve(base(tri),z[:,1])
  for piece,coef in fac:
   joint=pg.Intersection(piece)
   if joint.Area()<1e-12:continue
   t=base(points(joint))
   values=t@(coef-planeCoef)
   minBelow=min(minBelow,float(values.min()));maxBelow=max(maxBelow,float(values.max()))
   n+=1;overlaid+=joint.Area()
 assert n>=80 and overlaid>5.65 and minBelow>.0114
 for tri,z in zip(vs,vertical):
  axis=np.unique(tri,axis=0);assert len(axis)==2
  ln=line(axis.tolist());visible=ln.Difference(road)
  exterior+=visible.Length()
  assert visible.Length()<1e-9
  # Convex upper edge envelope, not a comparison at sampled centers.
  yy=[max(z[(tri==q).all(axis=1),1])for q in axis]
  orient=(axis[1]-axis[0]);ln2=orient@orient
  for poly,c in fac:
   overlap=ln.Intersection(poly)
   if overlap.IsEmpty() or overlap.Length()<=1e-12:continue
   t=np.array(points(overlap))
   k=(t-axis[0])@orient/ln2
   minBelow=min(minBelow,float((base(t)@c-(yy[0]+(yy[1]-yy[0])*k)).min()))
 assert minBelow>.0114 and exterior==0
 out[mode]={'intersectingOriginalRoadFaces':list(range(512,522)),'positiveProjectedIntersectionPairs':n,
 'planOverlapM2':overlaid,'closedVerticalReturns':len(K),'verticalWorldMetresOutsideOldRoad':exterior,'minimumAllContinuousOverlappingTrianglesBelowOldRoadM':minBelow}

def xy(q):
 d=(PV@np.column_stack([q,np.ones(len(q))]).T).T
 assert (d[:,3]>60).all()
 return (d[:,:2]/d[:,3,None]*[1,-1]+1)*[W/2,Ht/2]
vpt=ring([[0,0],[W,0],[W,Ht],[0,Ht]])
xz=world(S,F128,'typedWorldFloat64');old=world(N,F128,'typedWorldFloat64')
rings=ogr.Geometry(ogr.wkbMultiPolygon)
for q in xz:
 tri=xy(q);pg=ring(tri.tolist())
 r=pg.Intersection(vpt)
 if r.Area()>1e-10:rings.AddGeometry(r)
u=rings.UnionCascaded();assert u.IsValid() and 1000<u.Area()<75000
foot=[]
def yAt(s,a):
 t=np.array([s,a]);d=[]
 for zz,rr in zip(chart(xz),xz):
  weights=np.linalg.solve(base(zz).T,[s,a,1.])
  if weights.min()>=-1e-5:d.append(float(weights@rr[:,1]))
 assert d and max(d)-min(d)<.001
 return min(d)
for side in [-1,1]:
 knots=np.asarray(fit['widthAt'][str(side)])
 for s in [55,65,75,85,95,105]:
  width=np.interp(s,knots[:,0],knots[:,1])
  a=np.array([side*2.8,side*(2.8+width-.001)])
  w=np.array([org+O@[s,x]for x in a])
  h=np.array([yAt(s,x)for x in a]);pr=xy(np.column_stack([w[:,0],h,w[:,1]]))
  if np.all((pr>=[0,0]) & (pr<=[W,Ht])):foot.append([side,s,width,float(np.linalg.norm(pr[1]-pr[0]))])
assert foot and min(x[3]for x in foot)>3
lo=xy(old.reshape(-1,3));hi=xy(xz.reshape(-1,3));shift=np.linalg.norm(lo-hi,axis=1)
out['fixedArchivedPortForecast']={'scope':'same historical lens and eye, only approximate F64 viewport, no canopy/shade/scene depth, no approved native pixels',
 'apronUnionPxSquared':u.Area(),'roadsideWidthObservationsSideStationMPx':foot,
 'widthPxMinMaxOnFrame':[min(x[3]for x in foot),max(x[3]for x in foot)],
 'maxProjectedLiftDisplacementPx':float(shift.max())}
print(json.dumps(out,indent=2))
