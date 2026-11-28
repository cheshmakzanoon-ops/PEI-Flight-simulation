"""Exact planar intersection extrema; diagnostic stock road/parking top vs replicated N112, never a grade fit."""
from pathlib import Path
import hashlib,json,sys
import numpy as np
from osgeo import ogr
receipt,spans,terrain,raw=map(Path,sys.argv[1:5]);W=json.loads(receipt.read_bytes());S=json.loads(spans.read_bytes());T=json.loads(terrain.read_bytes());sha=lambda v:hashlib.sha256(v).hexdigest();assert S['receiptSHA']==sha(receipt.read_bytes()) and T['n']==112

def words(k,fmt):
 b=(raw/(k+'.typed')).read_bytes();assert sha(b)==k;return np.frombuffer(b,dtype=fmt)
p=words(T['p'],'<f4').reshape(-1,3).astype(np.float64);c=np.array(T['centre']);E=words(T['e'],'<u2').reshape(-1,3);ts=p[E];gx=p[:113,0];gz=p[::113,2];assert np.all(np.diff(gx)>0) and np.all(np.diff(gz)>0)
def shape(xz):
 r=ogr.Geometry(ogr.wkbLinearRing)
 for x,z in xz:r.AddPoint_2D(float(x),float(z))
 r.CloseRings();g=ogr.Geometry(ogr.wkbPolygon);g.AddGeometry(r);return g

def plane(tri):
 a,b,c=tri;d=[]
 for v in (b,c):d.append([v[0]-a[0],v[2]-a[2]])
 return a,np.linalg.solve(d,[b[1]-a[1],c[1]-a[1]])

def yy(f,x):a,coef=f;return a[1]+(x-a[[0,2]])@coef

def measure(group,gl,roadNum):
 geom=words(gl['atts']['position']['sha256'],'<f4').reshape(-1,3).astype(np.float64);gm=np.array(gl['modelWords']).reshape(4,4,order='F');assert np.array_equal(gm[:3,:3],np.eye(3));geom+=gm[:3,3]-c;M=geom[group['firstVertex']:group['beyondVertex']].reshape(-1,3,3);lo=np.inf;hi=-np.inf;acc=0.;A=0.;ref=0.;npair=0
 for tri in M:
  xz=tri[:,[0,2]];g=shape(xz);area=g.Area()
  if area<1e-8:continue
  ref+=area;op=plane(tri);l=xz.min(0);h=xz.max(0);assert l[0]>gx[0] and h[0]<gx[-1] and l[1]>gz[0] and h[1]<gz[-1]
  for j in range(max(0,np.searchsorted(gz,l[1])-1),min(112,np.searchsorted(gz,h[1])+1)):
   for i in range(max(0,np.searchsorted(gx,l[0])-1),min(112,np.searchsorted(gx,h[0])+1)):
    for k in (2*(j*112+i),2*(j*112+i)+1):
     t=ts[k];tilepoly=shape(t[:,[0,2]]);q=g.Intersection(tilepoly)
     if q.IsEmpty() or q.GetGeometryName()!='POLYGON' or q.Area()<1e-8:continue
     pt=q.Centroid();v=np.array([pt.GetX(),pt.GetY()]);A+=q.Area();npair+=1;tp=plane(t);acc+=q.Area()*(yy(op,v)-yy(tp,v));ring=q.GetGeometryRef(0)
     for xy in ring.GetPoints():
      v=np.array(xy[:2]);gap=yy(op,v)-yy(tp,v);lo=min(lo,gap);hi=max(hi,gap)
 assert ref and abs(A/ref-1)<1e-6,(A,ref)
 return {'id':group['id'],'originalRosterPiece':group['sourceRosterOrdinal'],'triangles':len(M),'projectedTriangleAreaM2IncludingOverlaps':ref,'positiveIntersections':npair,'representedFraction':A/ref,'minSeparationM':lo,'maxSeparationM':hi,'projectedAreaWeightedSeparationM':acc/A}
outs=[];prev={}
for w,sw in zip(W['windows'],S['windows']):
 result={}
 for name in ['parking','road']:
  gl=w['seen'][name];src=sw['draws'][name];assert src['positionSHA256']==gl['atts']['position']['sha256'];ids=('way/1573499843','relation/20414875') if name=='parking' else ('2822','2841');s=[]
  for g in src['matches']:
   if g['id'] not in ids:continue
   key=(g['id'],g['sourceRosterOrdinal'],src['positionSHA256']);
   if key not in prev:prev[key]=measure(g,gl,0)
   s.append(prev[key]);
  result[name]=s
 outs.append(result)
print(json.dumps({'scope':'Comparison of complete original stock road/parking top triangles against exact prior old N112 regular ground mesh in its true world frame. Intersect every positive-area planar cell facet, including native edge intersections, before measuring extrema. Weighted means are summed over submitted projected triangle area inclusive of overlapping strips, not parcel area. No photographs, contact, frontmost pixels, road design, underlying utility, or survey grade are inferred. Native old surface hashes checked for both windows; terrain from its separately known prior source/fixture, not intercepted this flight.','terrain':T,'sameBothWindows':outs[0]==outs[1],'windows':outs},indent=2))
