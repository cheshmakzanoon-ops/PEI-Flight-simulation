"""Source-bound continuous old floor and independent Maple roadbed shape."""
from pathlib import Path
from hashlib import sha256
from osgeo import ogr
import numpy as np
import gzip,json,sys
ogr.UseExceptions()
I,S,C=map(Path,sys.argv[1:4])
H=lambda b:sha256(b).hexdigest()
def issue(p,h):
 b=p.read_bytes();assert H(b)==h,(p,H(b));return b
def load(p,h):return json.loads(issue(p,h))
s=json.loads(Path('PRELOCK.json').read_bytes());linked=json.loads(Path('ASSOCIATION.json').read_bytes())
floors=linked['signedReceiver']['ground'];roads=linked['signedReceiver']['road']
P=np.frombuffer(issue(I/'ground-position.bin',floors['position']['sha256']),'<f4').reshape(-1,3).astype('d')
UV=np.frombuffer(issue(I/'ground-uv.bin',floors['uv']['sha256']),'<f4').reshape(-1,2).astype('d')
E=np.frombuffer(issue(I/'ground-index.bin',floors['index']['sha256']),'<u2').reshape(-1,3)
R=np.frombuffer(issue(I/'road-position.bin',roads['position']['sha256']),'<f4').reshape(-1,3).astype('d')
X=np.array([-33511.66958390932,0,6568.609494547921]);M=np.array([-32500,0,7500])
P+=X;R+=M
metrics=np.array(linked['cot']);origin=metrics[0];L=float(np.linalg.norm(metrics[1]-origin))
u=(metrics[1]-origin)/L;v=u[[1,0]]*[1,-1];rot=np.column_stack([u,v])
chart=lambda q:(q-origin)@rot
wp=lambda q:origin+rot@q
def polygon(rings):
 b=ogr.Geometry(ogr.wkbPolygon)
 for a in rings:
  loop=ogr.Geometry(ogr.wkbLinearRing)
  for x,y in [*a,a[0]]:loop.AddPoint_2D(float(x),float(y))
  b.AddGeometry(loop)
 return b
def stroke(a):
 p=ogr.Geometry(ogr.wkbLineString)
 for x,y in a:p.AddPoint_2D(float(x),float(y))
 return p
def geoms(g):
 if g.IsEmpty():return []
 if g.GetGeometryName()=='POLYGON' and g.Area()>1e-9:
  assert g.IsValid()
  return [[[r.GetPoint(i)[c] for c in [0,1]] for i in range(r.GetPointCount()-1)]for r in (g.GetGeometryRef(j)for j in range(g.GetGeometryCount()))]
 if g.GetGeometryName() in ('MULTIPOLYGON','GEOMETRYCOLLECTION'):return [p for i in range(g.GetGeometryCount())for p in geoms(g.GetGeometryRef(i))]
 if g.GetDimension()<2 or g.Area()<=1e-9:return []
 raise ValueError(g.ExportToWkt())
def parts(g):
 if g.IsEmpty():return []
 if g.GetGeometryName()=='POLYGON':
  a=geoms(g);return [a] if a else []
 if g.GetGeometryName() in ('MULTIPOLYGON','GEOMETRYCOLLECTION'):
  return [p for i in range(g.GetGeometryCount())for p in parts(g.GetGeometryRef(i))]
 return []
def layout():
 a=R[1536:1566].reshape(5,6,3)
 assert np.array_equal(a[:-1,2],a[1:,0]) and np.array_equal(a[:-1,5],a[1:,1])
 out={}
 for side in [-1,1]:
  points=np.concatenate([a[:,0 if side>0 else 1],a[-1:,2 if side>0 else 5]],axis=0)
  q=chart(points[:,[0,2]])
  assert np.max(abs(q[:,0]-np.linspace(0,L,6)))<.00011 and np.max(abs(q[:,1]-side*2.8))<.00011
  out[side]=points.tolist()
 return a,out
originalRoad,rails=layout()
stations=sorted(set(s['stations']+[L*2/5,L*3/5,L*4/5,54,107]))
start,stop=s['intervalM'];assert stations[0]==start and stations[-1]==stop and L-stop>7.
h0=2.8-s['innerTuckUnderExistingRoadM']
regions={};cells=[]
extent={}
for side,code in [(-1,'widthNegativeM'),(1,'widthPositiveM')]:
 W=np.interp(stations,s['stations'],s[code])
 node=lambda i,f:[stations[i],side*(h0+f*(W[i]+s['innerTuckUnderExistingRoadM']))]
 region=polygon([[node(i,0)for i in range(len(stations))]+[node(i,1)for i in range(len(stations)-1,-1,-1)]])
 assert region.IsValid();regions[side]=region;extent[side]=list(zip(stations,W.tolist()))
 for i in range(len(stations)-1):
  U=s['crossFractions']
  for j in range(len(U)-1):
   g=polygon([[node(i,U[j]),node(i+1,U[j]),node(i+1,U[j+1]),node(i,U[j+1])]])
   assert g.IsValid()
   cells.append((side,g))
support=regions[-1].Union(regions[1]);assert support.IsValid()
box=support.GetEnvelope()
G=P[E];GX=chart(G[:,:,[0,2]]);spans=[];facets={}
coverConfig=load(C/'public/world/cover.json','4834b7598fe4c34fc9a1ac1f3a13229d4fe483a19361b2e90250adbf874c68ab')
cov=np.frombuffer(gzip.decompress(issue(C/'public/world/cover.bin.gz',coverConfig['compressedSha256'])),np.uint8).reshape(coverConfig['height'],coverConfig['width'],2)
maxOldLift=0.;minLift=1e8;maskArea=0.
for j,q in enumerate(GX):
 if q[:,0].max()<box[0] or q[:,0].min()>box[1] or q[:,1].max()<box[2] or q[:,1].min()>box[3]:continue
 a=polygon([q.tolist()]);part=a.Intersection(support)
 if part.Area()<1e-8:continue
 assert part.IsValid()
 data=np.linalg.solve(np.column_stack([q,np.ones(3)]),np.column_stack([G[j,:,1],UV[E[j]]]))
 chosen=[]
 for side,cut in cells:
  z=a.Intersection(cut)
  for f in parts(z):chosen.append({'sign':side,'rings':f})
 out=parts(a.Difference(support))
 assert abs(sum(polygon(x['rings']).Area()for x in chosen)+sum(polygon(x).Area()for x in out)-a.Area())<1e-7
 coords=np.array([v for b in chosen for t in b['rings'] for v in t])
 uv=np.column_stack([coords,np.ones(len(coords))])@data
 pq=uv[:,1:]*[coverConfig['width'],coverConfig['height']]-.5
 mi=np.floor(pq.min(0)).astype(int);ma=np.floor(pq.max(0)).astype(int)+1
 g=cov[mi[1]:ma[1]+1,mi[0]:ma[0]+1,1];assert g.size and np.all(g==255)
 oldTop=np.interp(coords[:,0],np.linspace(0,L,6),[t[1] for t in rails[1]])
 grant=oldTop-uv[:,0]
 minLift=min(minLift,float(grant.min()));maxOldLift=max(maxOldLift,float(grant.max()))
 maskArea+=part.Area()
 corners=[[int(E[j,k]),P[E[j,k]].tolist(),UV[E[j,k]].tolist(),GX[j,k].tolist()]for k in range(3)]
 facets[j]={'oldVertices':corners,'affineYuv':data.tolist(),'coverBilinearIndices':[mi.tolist(),ma.tolist()],
  'wholeNativeTriangleAreaM2':a.Area(),'pureSupportAreaM2':part.Area(),'skin':chosen,'retained':out}
assert abs(maskArea-support.Area())<1e-7 and 0.12<minLift<maxOldLift< s['liftUpperM']+.03
assert list(facets)==sorted(facets)
# Precise map clearance over the wider rounded 7m certificate. Full
# designed support therefore stays clear; historical source only.
co=load(S/'LOCAL-OLD-COOWNERS.json','2eda5e5ff70768895c827e3ec5747b1f3f5537e51d07733533058e50e3a6001e')
walk=load(S/'BROADWAY-LEFT-ORDERED-TRACE.json','e0ee9472c290d424ae995bfda64f2d73084e971f80cbbd2161ec814ec27a51a1')
mask=stroke([[float(start),0],[float(stop),0]]).Buffer(s['worldFootprintMaxM'],32)
qline=lambda a:stroke(chart(np.array(a)).tolist())
def hulls(a):
 f=polygon([chart(np.array(x)).tolist()for x in a])
 return f if f.IsValid() else f.ConvexHull()
checks={
 'otherAEB':min((mask.Distance(hulls([x['ring']])),x['tile']+'/'+str(x['i']))for x in co['buildings']),
 'otherNRN':min((mask.Distance(qline(x['points']).Buffer(6.4,16)),str(x['n']))for x in co['roads']if x['n']!=3754),
 'oldMappedWalk':min((mask.Distance(qline(x['points']).Buffer(x['width'],16)),x['tile'])for x in co['walk']),
 'oldMappedTrail':min((mask.Distance(qline(x['points']).Buffer(x['width'],16)),x['tile'])for x in co['trail']),
 'oldMappedParking':min((mask.Distance(hulls(g)),x['tile'])for x in co['parking']for g in x['rings']),
 'explicitBroadwayWalk':(mask.Distance(qline(walk['orderedTraceExactProjectedXYClipped']).Buffer(1.05,16)),'separate old official ODbL plan only')}
assert all(k[0]>3.75 for k in checks.values())
out={'scope':s['scope'],'prelock':H(Path('PRELOCK.json').read_bytes()),'association':H(Path('ASSOCIATION.json').read_bytes()),'origin':origin.tolist(),
 'along':u.tolist(),'across':v.tolist(),'chordLength':L,'typedGroundMatrix':[1,0,0,0,0,1,0,0,0,0,1,0,*X.tolist(),1],
 'typedRoadMatrix':[1,0,0,0,0,1,0,0,0,0,1,0,*M.tolist(),1],'originalFloorFP':{name:x['sha256'] for name,x in floors.items()},
 'roadTopFromLiteralTypedStations':[t[1]for t in rails[1]],'railP':rails,'widthAt':extent,'originalClippedFaceCount':len(facets),
 'parts':facets,'scopeM2':maskArea,'rawTargetMinusOriginalFloorAtAllClippedVerticesM':[minLift,maxOldLift],
 'allFourBilinearContributorsDryG255':True,'surfacesUnchangedOutsideScope':True,'protectedSourcePlanBufferClearanceM':checks}
print(json.dumps(out,indent=2))
