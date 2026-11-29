"""Compile only cartographic and existing mesh truth. No new classifier or face emission."""
from pathlib import Path
import hashlib,json,math,sys
import numpy as np
from osgeo import ogr
R,vec=map(Path,sys.argv[1:3]);D=Path(__file__).parent
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();s=json.load(open(R/'pins.json'));assert sha(vec)=='b13b932509ccb4828eba54ed2753e3ad487d10c4ac9dd54f6ff188f0edfc1510';assert sha(R/'ground-P.bin')==s['terrain']['P'] and sha(R/'ground-E.bin')==s['terrain']['E'] and sha(R/'bank-P.bin')==s['bank']['P']
G=np.fromfile(R/'ground-P.bin','<f4').astype(float).reshape(-1,3)+s['terrain']['origin'];E=np.fromfile(R/'ground-E.bin','<u2').reshape(-1,3);B=np.fromfile(R/'bank-P.bin','<f4').reshape(-1,6,3).astype(float);rows=[22034,22035];assert E[rows].shape==(2,3) and len(set(E[rows].flatten()))==4
raw=json.load(open(vec));assert raw['features'][0]['properties']['PRUID']=='11';srad=math.pi/180;lat=46.5*srad;e2=6.69437999014e-3;dy=6378137*(1-e2)*srad/(1-e2*math.sin(lat)**2)**1.5;dx=76762.59317717305
def geo(raw):return (np.asarray(raw)[:,:2]-[-63.2,46.5])*[dx,-dy]
def pg(rings):
 po=ogr.Geometry(ogr.wkbPolygon)
 for rr in rings:
  r=ogr.Geometry(ogr.wkbLinearRing)
  for x,z in rr:r.AddPoint_2D(float(x),float(z))
  r.CloseRings();po.AddGeometry(r)
 assert po.IsValid();return po
def verts(g):return [g.GetGeometryRef(k).GetPoints()for k in range(g.GetGeometryCount())]
coords=np.stack([G[t][:,[0,2]]for t in E[rows]]);area=pg([coords[0]]).Union(pg([coords[1]]));xz=coords.reshape(-1,2);mi=xz.min(0);ma=xz.max(0)
a=B[1236,1,[0,2]];c=B[1221,0,[0,2]];v=c-a;v/=np.linalg.norm(v);n=np.array([-v[1],v[0]]);strip=pg([[a+n*2000,a-n*2000,c-n*2000,c+n*2000]]);envelope=area.Intersection(strip)
out=ogr.Geometry(ogr.wkbMultiPolygon);orig=ogr.Geometry(ogr.wkbMultiPolygon)
for p in raw['features'][0]['geometry']['coordinates']:
 rs=[geo(x)for x in p]
 if any(rs[0].min(0)>ma) or any(rs[0].max(0)<mi):continue
 geoP=pg(rs);u=geoP.Intersection(envelope)
 if not u.IsEmpty():out=out.Union(u);orig=orig.Union(geoP)
assert out.GetGeometryName()=='POLYGON' and out.GetGeometryCount()==1;ring=np.array(out.GetGeometryRef(0).GetPoints())[:-1,:2];ref=np.floor(mi).astype(int);loc=ring-ref;assert 3<=len(loc)<=64
q=out.Buffer(-.80,64);admitted=q.GetArea();assert not q.IsEmpty();req=min(q.Boundary().Distance(orig.Boundary()),q.Boundary().Distance(envelope.Boundary()));assert req>=.7999
def shoelace(p):return np.cross(p,np.roll(p,-1,axis=0)).sum()*.5
# Cast only small relative constants to Float32; full local polygon source fully disclosed. actual margin uses ≤.80 and excludes edge, not native half-open near-plane math.
fc=np.asarray(loc,'<f4').astype(float);cast=pg([fc+ref]);maxdrift=float(np.linalg.norm(fc-loc,axis=1).max());assert maxdrift<1e-4 and cast.GetGeometryCount()==1
pins={'prelock':sha(D/'PRELOCK.json'),'oldTerrain':s['terrain'],'oldBank':s['bank'],'vector':sha(vec),'worldOriginXZ':ref.tolist(),'indices':E[rows].astype(int).tolist(),'sourceWorldXZ':coords.tolist(),'sourceFaceY':G[E[rows]][:,:,1].tolist(),'indexStartCount':[3*rows[0],6],'primitiveCellXZ':[mi.tolist(),ma.tolist()],'signedPolygonRelativeXZ':fc.tolist(),'sourceAreaOutsideOfRasterVetoM2':out.GetArea(),'continuousInsetPolygonUpperBoundM2':admitted,'fullCellM2':area.GetArea(),'minimumOfVectorOrSiteClosureReserveM':req,'maxLocalF32VertexErrorM':maxdrift,'caps':'Only points strictly inside the polygon with Euclidean edge distance >0.80m, original interpolated land-shader coast in [-4,0), actual Y≥1.05m and original ocean-plane guard may be eligible. No convex fill, no data beyond these actual two triangles. No runtime.'}
assert (json.dumps(pins,indent=2)+'\n').encode()==(D/'SOURCE.json').read_bytes();print(len(fc),admitted,req,pins['sourceFaceY'])
