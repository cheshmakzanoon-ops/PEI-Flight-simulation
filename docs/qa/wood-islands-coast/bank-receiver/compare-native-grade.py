"""Intersect prospective dry DTM triangles and actual N112 submitted stock P/E, in metres."""
import json, sys, hashlib, struct, math
from pathlib import Path
from collections import Counter
import numpy as np
from osgeo import gdal,osr
gdal.UseExceptions();osr.UseExceptions()
p,raw,ws=map(Path,sys.argv[1:4]);mode=sys.argv[4] if len(sys.argv)==5 else "atlas-only";assert mode in ("atlas-only","strict-render-height");rule=json.loads((p/'GRADE-PRELOCK.json').read_bytes());sha=lambda b:hashlib.sha256(b).hexdigest()
D=(p/'dry-interior-candidate-cells.bin').read_bytes();assert D[:4]==b'WDD1'and sha(D)==rule['candidateAddressSHA']
ver,stride,n=struct.unpack('<HHI',D[4:12]);assert (ver,stride,n)==(1,6,1911)
cells=list(struct.iter_unpack('<HHH',D[12:]));assert len(cells)==n
rd=json.loads(raw.read_bytes());assert rd['status'].startswith('CAPTURED')
w=rd['windows'][0];orig=w['record']['original']['terrain'];assert orig['shaders']['35633']['sha256']=='82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48'
def buf(k,digest,dt):
 i=w['wire'][k];b=(raw.parent/i['file']).read_bytes();assert sha(b)==i['sha256']==digest and len(b)==i['bytes'];return np.frombuffer(b,dt)
pp=buf('terrain',rule['terrainP'],'<f4').reshape(-1,3);ix=buf('terrain-index',rule['terrainE'],'<u2');assert len(pp)==113**2 and len(ix)==112**2*6
m=np.array(orig['uniforms']['modelMatrix']).reshape(4,4,order='F');assert np.array_equal(m[:3,:3],np.eye(3))and m[1,3]==0 and np.array_equal(m[3],[0,0,0,1])
# Actual uniform & VBO words. The shader produces ordinary GPU float world positions.
verts=np.asarray(pp+m[:3,3],dtype='<f4').astype(float).reshape(113,113,3);X=verts[0,:,0];Z=verts[:,0,2]
assert np.all(verts[:,:,0]==X[None,:])and np.all(verts[:,:,2]==Z[:,None])and np.all(np.diff(X)>0)and np.all(np.diff(Z)>0)
expected=np.array([[a,a+113,a+1,a+113,a+114,a+1] for iz in range(112)for ix0 in range(112) for a in [iz*113+ix0]])
assert np.array_equal(ix.reshape(-1,6),expected)
mesh=verts.reshape(-1,3)
F=gdal.Open(str(ws/'dtm.tif'));arr=F.ReadAsArray().astype('<f4');assert sha(arr.tobytes())=='f8cfb7f221a2b5465cfd427d9c9f4643ca969eee60214c845e57551ef85a96b8'
if mode=='strict-render-height':
 # Additional practical exclusion against the simulator's current fixed sea;
 # not a natural wetness/tide decision. Use UNLIFTED dated observations.
 cells=[(r,c,k)for r,c,k in cells if float(arr[r:r+2,c:c+2].min())>-.055+.25]
 assert Counter(k for r,c,k in cells)=={200:599,201:265,202:167}
a,b=osr.SpatialReference(),osr.SpatialReference()
for sp,num in [(a,3979),(b,4326)]:sp.ImportFromEPSG(num);sp.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tr=osr.CoordinateTransformation(a,b)
rad=math.pi/180;s=1-6.69437999014e-3*math.sin(46.5*rad)**2
kx=6378137*rad*math.cos(46.5*rad)/math.sqrt(s);kz=6378137*(1-6.69437999014e-3)*rad/s**1.5
idxs=sorted({(r+dr,c+dc)for r,c,_ in cells for dr,dc in ((0,0),(0,1),(1,0),(1,1))})
def worldkey(r,c):
 lon,lat,_=tr.TransformPoint(2425820.5+c,287419.5-r)
 return np.array([(lon+63.2)*kx,np.float32(arr[r,c]+.12),(46.5-lat)*kz],dtype='<f4').astype(float)
actual={k:worldkey(*k)for k in idxs}
def oldAt(x,z):
 i,j=np.searchsorted(X,x)-1,np.searchsorted(Z,z)-1;assert 0<=i<112 and 0<=j<112
 u=(x-X[i])/(X[i+1]-X[i]);v=(z-Z[j])/(Z[j+1]-Z[j]);a,b=verts[j,i,1],verts[j,i+1,1];d,c=verts[j+1,i,1],verts[j+1,i+1,1]
 return a*(1-u-v)+b*u+d*v if u+v<=1 else b*(1-v)+d*(1-u)+c*(u+v-1)
def orient(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def area(x):return .5*abs(sum(orient(x[0],x[i],x[i+1])for i in range(1,len(x)-1)))
def clip(poly,t):
 if orient(*t)<0:t=t[[0,2,1]]
 for u,v in zip(t,np.roll(t,-1,axis=0)):
  vtx=[]
  if len(poly)<3:return []
  a=poly[-1];da=orient(u,v,a)
  for b in poly:
   db=orient(u,v,b)
   if (da<0)!=(db<0):vtx.append(a+(b-a)*(da/(da-db)))
   if db>=0:vtx.append(b)
   a,da=b,db
  poly=vtx
 return poly
def yi(tri,pts):
 # Rescale locally; avoid pseudo inverse/evaluation conditioning at 35/61km.
 tri=tri.copy();ref=tri[0,[0,2]];base=tri[0,1];s=tri[1:][:,[0,2]]-ref
 slope=np.linalg.solve(s,tri[1:,1]-base);return (np.asarray(pts)-ref)@slope+base
edges=Counter();ranges=[];per={q:[]for q in (200,201,202)};pieces=0;maxArea=0;minSpan=1e9
for r,c,owner in cells:
 keys=[(r,c),(r,c+1),(r+1,c+1),(r+1,c)];g=np.array([actual[k]for k in keys])
 for v,q in zip(keys,keys[1:]+keys[:1]):edges[tuple(sorted((v,q)))]+=1
 for face in [(0,3,1),(3,2,1)]:
  proposed=g[list(face)];foot=proposed[:,[0,2]];measuredArea=area(foot);covered=0;lo=math.inf;hi=-math.inf;minSpan=min(minSpan,measuredArea)
  l,t=foot.min(0);rr,bb=foot.max(0);il,ir=np.searchsorted(X,[l,rr])-1;jt,jb=np.searchsorted(Z,[t,bb])-1
  for j in range(jt,jb+1):
   for i in range(il,ir+1):
    for ti in range(2):
     inds=ix[(j*112+i)*6+ti*3:(j*112+i)*6+ti*3+3];old=mesh[inds.astype(int)];hit=clip(list(foot),old[:,[0,2]])
     if len(hit)<3:continue
     a0=area(hit)
     if a0<1e-12:continue
     dif=yi(proposed,hit)-yi(old,hit)
     covered+=a0;lo=min(lo,float(dif.min()));hi=max(hi,float(dif.max()));pieces+=1
  err=abs(covered-measuredArea);maxArea=max(maxArea,err);assert err<1.e-5 and math.isfinite(lo)and math.isfinite(hi)
  ranges.append((lo,hi));per[owner].append((lo,hi))
assert len(ranges)==2*len(cells)and all(n in (1,2)for n in edges.values())
boundaryEdges=[e for e,n in edges.items() if n==1];degree=Counter(x for edge in boundaryEdges for x in edge)
assert all(d in (2,4)for d in degree.values())
boundary={v for e in boundaryEdges for v in e};vd={k:v[1]-oldAt(v[0],v[2])for k,v in actual.items()}
def stat(z):
 z=np.asarray(z);return {'n':len(z),'quantilesMinP10MedianP90Max':np.quantile(z,[0,.1,.5,.9,1]).tolist(),'absoluteOver025M':int((abs(z)>.25).sum()),'absoluteOver1M':int((abs(z)>1).sum())}
def summarize(rows):
 b=np.asarray(rows);return {'triangles':len(b),'entirelyBelowOldByOver025M':int((b[:,1]<-.25).sum()),'entirelyAboveOldByOver025M':int((b[:,0]>.25).sum()),'intersectsOldAtZeroTolerance':int(((b[:,0]<=0)&(b[:,1]>=0)).sum()),'minimumAndMaximumDeltaAcrossAllIntersections':[float(b[:,0].min()),float(b[:,1].max())]}
print(json.dumps({'status':'Offline geometric comparison only. A camera/ownership/contact change is not accepted.','prelock':sha((p/'GRADE-PRELOCK.json').read_bytes()),'rawShaderPositionElementAuthority':sha(raw.read_bytes()),'dtm2020':sha(arr.tobytes()),'analysisDomain':mode,'sourceBinaryAllMapDryCells':n,'cells':len(cells),'exposedGridBoundaryPinsOfDegreeFour':[list(k)for k,n0 in degree.items()if n0==4],'sourceAreaTriangulated':summarize(ranges),'bySourceFace':{k:summarize(v)for k,v in per.items()},'oldNewSignedAtAllUniqueVertices':stat(list(vd.values())),'oldNewSignedAtExposedWeldVertices':stat([vd[k]for k in boundary]),'exposedEdges':sum(n==1 for n in edges.values()),'nonvacuousIntersectionCount':pieces,'maxCoverageAreaResidualM2':maxArea,'smallestCandidateTriangleAreaM2':minSpan,'interpretation':'Proposed historical DTM+0.12 minus original linked N112 geometry with its existing lift, sample-matched in XZ. Above/below is vertical surface containment (including all crossings in both source triangulations). It is not a count of visible oblique pixels, inferred material, or a new water/land decision.'},indent=2))
