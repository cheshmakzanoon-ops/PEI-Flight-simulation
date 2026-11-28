"""Reconstruct the exact four EPSG:3979 metre-cell corners; clip against verified stock upload triangles, never fit."""
from pathlib import Path
import collections,hashlib,json,math,sys
import numpy as np
from osgeo import ogr,osr
cap,spans,fixtures,frames=map(Path,sys.argv[1:5]);R=json.loads(cap.read_bytes());S=json.loads(spans.read_bytes());C=json.loads(fixtures.read_bytes());F=json.loads(frames.read_bytes())['controls'];sha=lambda b:hashlib.sha256(b).hexdigest()
assert len(F)==len(C['rows'])==66 and S['receiptSHA']==sha(cap.read_bytes())
A=osr.SpatialReference();A.ImportFromEPSG(3979);B=osr.SpatialReference();B.ImportFromEPSG(4326)
for crs in [A,B]:crs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tr=osr.CoordinateTransformation(A,B);a=6378137.;e=6.69437999014e-3;t=math.pi/180;ph=46.5*t;f=1-e*math.sin(ph)**2;dx=a*t*math.cos(ph)/math.sqrt(f);dz=a*(1-e)*t/f**1.5
def project(x,y):lon,lat,z=tr.TransformPoint(x,y);return np.array([(lon+63.2)*dx,(46.5-lat)*dz])
def poly(p):
 r=ogr.Geometry(ogr.wkbLinearRing)
 for x,y in p:r.AddPoint_2D(float(x),float(y))
 r.CloseRings();g=ogr.Geometry(ogr.wkbPolygon);g.AddGeometry(r);return g
cells=[]
for i,(side,x,y,stock,dtm,cc,ff) in enumerate(C['rows']):
 center=project(x,y); assert np.max(np.abs(center-np.array(F[i]['xz'])))<1e-7
 p=np.stack([project(x+u,y+v) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]]);q=poly(p);assert .97<q.Area()<1.03
 cells.append((i,side,q,p.min(0),p.max(0),cc,ff))
def draw(w,sp):
 out={}
 for kind,priorName in [('road','roads'),('parking','parking')]:
  o=w['seen'][kind];h=o['atts']['position'];z=(cap.parent/h['file']).read_bytes();assert sha(z)==h['sha256']==sp['draws'][kind]['positionSHA256'];m=np.array(o['modelWords']).reshape(4,4,order='F');assert np.array_equal(m[:3,:3],np.eye(3))
  geom=np.frombuffer(z,dtype='<f4').reshape(-1,3).astype(np.float64);tri=(geom[:,[0,2]]+m[[0,2],3]).reshape(-1,3,2);lo=tri.min(1);hi=tri.max(1);indices=sp['draws'][kind]['matches'];counts=collections.Counter();parts=collections.Counter();mismatch=[];by={}
  for i,side,q,l,h,cc,ff in cells:
   clips=collections.defaultdict(list)
   for j in np.flatnonzero(((hi>=l)&(lo<=h)).all(1)):
    shape=poly(tri[j]);
    if shape.Area()<1e-10 or not shape.Intersects(q):continue
    it=shape.Intersection(q)
    if it.IsEmpty():continue
    ids=[z for z in indices if z['firstVertex']<=j*3 and j*3+3<=z['beyondVertex']]
    assert len(ids)<=1
    s=(ids[0]['id'],ids[0]['sourceRosterOrdinal']) if ids else ('outsideTaggedSources',-1)
    clips[s].append(it)
   frac={}
   for (k,n),g in clips.items():
    cur=g[0]
    for v in g[1:]:cur=cur.Union(v)
    frac[f'{k}@{n}']=float(cur.Area()/q.Area());assert -.000001<=frac[f'{k}@{n}']<=1.000001
    parts[(side,k,n)]+=1
   if clips:counts[side]+=1
   if (priorName in ff)!=bool(clips):mismatch.append(i)
   if clips or priorName in ff:by[i]={'actualAreaFractionBySourcePiece':frac,'legacyProtectedCellFlag':priorName in ff}
  out[kind]={'conservativeTouched':dict(counts),'bySourcePiece':[{'side':s,'id':k,'piece':n,'touched':v} for (s,k,n),v in sorted(parts.items())],'stockVsPriorBinaryRosterDisagreementRows':mismatch,'rows':by}
 return out
X=[draw(w,s) for w,s in zip(R['windows'],S['windows'])];print(json.dumps({'scope':'Actual full original road/parking primitive intersections with exact four transformed metre-cell corners, whole upload and independent source-row identity. Includes any boundary touch. Fraction is geometric area, not alpha, light, grade fit or occlusion/first hit. Native world height is not inferred from DTM. Legacy flags might be more conservative.','receiptSHA':sha(cap.read_bytes()),'spansSHA':sha(spans.read_bytes()),'fixtureSHA':sha(fixtures.read_bytes()),'samePhysicalPlanAcrossWindows':X[0]==X[1],'windows':X},indent=2))
