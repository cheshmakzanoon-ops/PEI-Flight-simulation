"""Materialize exact author-only AVC roof triangles. No held/raw path argument."""
import argparse,io,json,hashlib,os
from pathlib import Path
import numpy as np
from scipy.spatial import Delaunay, cKDTree
from osgeo import ogr,osr
pa=argparse.ArgumentParser()
for k in ['training','partition-receipt','ground-control','out']:pa.add_argument('--'+k,type=Path,required=True)
args=pa.parse_args()
sha=lambda v:hashlib.sha256(v).hexdigest()
def pin(path,expected):
 s=path.read_bytes();assert sha(s)==expected,(str(path),sha(s));return s
b=pin(args.training,'8fbf0d3b6fb0e0a3f62584391230de3e5afd4df1809c522082ebe8ffed044202')
r=pin(args.partition_receipt,'b11bc4fc642d798bed285b6de73a10c1bf1cd96ce349a8cee735c291bdd8cdfe')
g=pin(args.ground_control,'e8342035a63d8f2b47b13bebe3e9ce4b283447304b5990d5f42a61e35560991a')
assert json.loads(g)['passed'] is True
p0=np.load(io.BytesIO(b),allow_pickle=False)
assert p0['scope'].tolist()==['93','train','UTM20N 2961; native LAS Z; vertical attribution not established here']
assert p0['columns'].tolist()==['easting','northing','observed_z','outline_abs_distance','inside_01']
d=p0['data'];assert len(d)==9165 and sha(d.astype('<f8').tobytes())=='8b04ea7d124a30ffecd70c4c2c33baedf9109105c467d067bd3377197bc4bfa8'
r0=json.loads(r)['sites']['93'];old=p0['ring'];assert np.array_equal(old,np.array(r0['outlineXY']))
choose=(d[:,4]==1)&(d[:,3]>1.5)
globalTrain=d[choose,:3];assert np.all(np.isfinite(globalTrain)) and len(globalTrain)==7914
origin=old.mean(axis=0)
train=globalTrain.copy();train[:,:2]-=origin
oldPoly=old-origin
def poly(x):
 p=ogr.Geometry(ogr.wkbPolygon);ring=ogr.Geometry(ogr.wkbLinearRing)
 for v in np.vstack((x,x[0])):ring.AddPoint_2D(float(v[0]),float(v[1]))
 p.AddGeometry(ring);assert p.IsValid(),x
 return p
signedRegion=poly(oldPoly);inner=signedRegion.Buffer(-1.51)
idx=np.unique(np.floor(globalTrain[:,:2]).astype('int'),axis=0,return_inverse=True)[1]
kept=[];rejected={'few':0,'mixed':0,'rim':0}
for i in range(idx.max()+1):
 ii=np.flatnonzero(idx==i);p=train[ii]
 if len(p)<4:rejected['few']+=1;continue
 v=np.quantile(p[:,2],[.1,.9])
 if v[1]-v[0]>.55:rejected['mixed']+=1;continue
 med=np.median(p,axis=0)
 power=abs(p[:,2]-med[2])+.04*np.linalg.norm(p[:,:2]-med[:2],axis=1)
 kept.append(ii[np.argmin(power)])
f=train[kept];assert len(f)>=650
V=f[:,:2];tri=Delaunay(V,qhull_options='Qbb Qc Qz Q12').simplices
Tree=cKDTree(train[:,:2])
keptFaces=[];num={'edge':0,'disk':0,'slope':0,'rim':0,'trainConflict':0};A3=[];audit=[]
for a,b1,c in tri:
 # Orient original EN triangle for deterministic metric area.
 cand=[int(a),int(b1),int(c)];v=f[cand];uv=v[:,:2]
 dt=np.subtract(uv[1:],uv[0]);det=np.linalg.det(dt)
 if det<0:cand=[cand[0],cand[2],cand[1]];v=f[cand];uv=v[:,:2];dt=np.subtract(uv[1:],uv[0]);det=-det
 L=np.linalg.norm(uv-np.roll(uv,1,axis=0),axis=1)
 if min(L)<.24 or max(L)>5.9 or det<.20:num['edge']+=1;continue
 if np.prod(L)/(2*det)>3.:num['disk']+=1;continue
 P=np.linalg.solve(dt,v[1:,2]-v[0,2])
 if np.linalg.norm(P)>.27:num['slope']+=1;continue
 if not inner.Contains(poly(uv)):num['rim']+=1;continue
 ctr=uv.mean(0);pr=Tree.query_ball_point(ctr,np.linalg.norm(uv-ctr,axis=1).max()+1e-10)
 q=train[pr]
 weights=(q[:,:2]-uv[0])@np.linalg.inv(dt)
 here=q[(weights>=-1e-10).all(axis=1)&(weights.sum(axis=1)<=1.0000000001)]
 if len(here):
  errors=abs(v[0,2]+(here[:,:2]-uv[0])@P-here[:,2])
  if max(errors)>.54:num['trainConflict']+=1;continue
  audit+=errors.tolist()
 keptFaces.append(cand);A3.append(det*.5)
face=np.array(sorted(keptFaces),dtype=int)
assert len(face)>0
nodes=np.unique(face)
parent=np.arange(len(f))
def root(i):
 while parent[i]!=i:
  parent[i]=parent[parent[i]];i=parent[i]
 return int(i)
for X in face:
 u=root(X[0])
 for k in X[1:]:parent[root(k)]=u
groups={}
for X in face:
 x=f[X];G=root(X[0]);value=abs(np.linalg.det(x[1:,:2]-x[0,:2]))*.5
 groups[G]=groups.get(G,0.)+value
groups=sorted(groups.values(),reverse=True)
geomPass=len(nodes)>=650 and len(face)>=720 and sum(A3)>=1050 and groups[0]>=650
report={'scope':'Author-only detached source relief. No walls/grading, app, products or held confirmation; sparse genuine supported faces and deliberate uncertainty holes.',
 'exactData':{'train':sha(b),'partition':sha(r),'ground':sha(g)},
 'sourceWing':[38,39,40,41,42,43,44],'literalRoom':old.tolist(),'originalRoomAreaM2':signedRegion.GetArea(),
 'medoids':len(f),'rejectedCells':rejected,'rejectedFaces':num,'keptTriangles':len(face),'admittedMeasuredVertices':len(nodes),
 'totalFaceAreaM2':sum(A3),'componentsByNodeAreaM2':groups,'trainingIntersectionsAbsMax':max(audit) if audit else None,
 'authorGeomThresholdsPassed':bool(geomPass)}
Path(args.out).mkdir(exist_ok=False)
if geomPass:
 rel=np.asarray(f[nodes],dtype=float);EN=rel[:,:2]+origin
 # EPSG:2961 -> WGS84 exact local game transform; all roof elevations unchanged
 # except final Float32 storage. Inverse is for detached geometric custody only.
 sr=osr.SpatialReference();sr.ImportFromEPSG(2961);sr.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 wg=osr.SpatialReference();wg.ImportFromEPSG(4326);wg.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 tx=osr.CoordinateTransformation(sr,wg);rt=osr.CoordinateTransformation(wg,sr)
 xy=np.array(tx.TransformPoints(EN))[:,:2]
 O=np.array([-63.2,46.5]);s=.00669437999014;F=np.pi/180.;k=1-s*np.sin(46.5*F)**2
 M=np.array([6378137*F*np.cos(46.5*F)/np.sqrt(k),-6378137*F*(1-s)/k**1.5])
 world=(xy-O)*M
 q0=np.array([5320.069901440739,27496.027549774728])
 world=world-q0
 position=np.column_stack((world[:,0],rel[:,2],world[:,1])).astype('<f4')
 u=position[:,[0,2]].astype(float)
 ll=(u+q0)/M+O
 en2=np.array(rt.TransformPoints(ll))[:,:2]
 maxRoundTrip=float(np.linalg.norm(en2-EN,axis=1).max())
 assert maxRoundTrip<=.0002,maxRoundTrip
 E=np.searchsorted(nodes,face)
 # East/north becomes X-positive,Z-negative. In XZ, negative area is up.
 typ=u[E]
 areaSign=np.linalg.det(typ[:,1:]-typ[:,0,None])
 assert np.max(areaSign)<0
 after=poly(old-origin).Buffer(-1.50)
 for idx in E:assert after.Contains(poly(en2[idx]-origin))
 exactScene=[{'source_XY_Z':[*x,y],'authorInnerReturnOrdinal':int(kept[j])}
      for j,x,y in zip(nodes,EN,rel[:,2])]
 soup={'abi':'detached-avc-support-v1','datum':'CGVD2013','originXZ':q0.tolist(),'vertices':position.ravel().tolist(),
  'indices':E.astype('<u2').ravel().tolist(),'source':exactScene,'shapeAuthorityOnly':True}
 (args.out/'RELIEF.json').write_text(json.dumps(soup,separators=(',',':'))+'\n')
 report['heightExtentsM']=[float(rel[:,2].min()),float(rel[:,2].max())]
 report['maxStableGameFloatRoundTripM']=maxRoundTrip
 report['typed']={'P':sha(position.tobytes()),'E':sha(E.astype('<u2').tobytes())}
 report['detachedPayload']=sha((args.out/'RELIEF.json').read_bytes())
(args.out/'RECEIPT.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
