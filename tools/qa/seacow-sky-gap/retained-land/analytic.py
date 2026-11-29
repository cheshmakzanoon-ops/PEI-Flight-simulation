"""Independently check complete pixel squares in the exact originally submitted two terrain planes and fixed vector support. No screen pad or fitted silhouette."""
import sys,json,numpy as np
from pathlib import Path
from PIL import Image
from osgeo import ogr
D,Q,X=map(Path,sys.argv[1:4]);sc=json.load(open(X/'SOURCE.json'));r=json.load(open(D/'receipt.json'));s=json.load(open(Q/'ray/pins.json'));P=np.fromfile(Q/'ray/ground-P.bin','<f4').reshape(-1,3).astype(float);E=np.fromfile(Q/'ray/ground-E.bin','<u2').reshape(-1,3)
def pg(pts):
 ring=ogr.Geometry(ogr.wkbLinearRing)
 for a,b in pts:ring.AddPoint_2D(float(a),float(b))
 ring.CloseRings();g=ogr.Geometry(ogr.wkbPolygon);g.AddGeometry(ring);return g
def p3(xz,tri):
 a,b,c=tri;u,v=np.linalg.solve(np.asarray([b[[0,2]]-a[[0,2]],c[[0,2]]-a[[0,2]]]).T,xz-a[[0,2]]);return a+u*(b-a)+v*(c-a)
# Numerical reserve is in geographic source metres, not screen coordinates; accepted arc relation exact up to local F32 vertex <.000001m.
cart=np.array(sc['signedPolygonRelativeXZ'])+sc['worldOriginXZ'];old=pg(cart).Buffer(-.75,96);res=[]
for i,f in enumerate(r['frames']):
 m=f['matrices'];M=np.array(m['M']).reshape(4,4,order='F');p4=np.c_[P,np.ones(len(P))]@M.T;ap=ogr.Geometry(ogr.wkbMultiPolygon);pv=np.array(m['P']).reshape(4,4,order='F')@np.array(m['V']).reshape(4,4,order='F')
 for k in [22034,22035]:
  tri=p4[E[k],:3];g=pg(tri[:,[0,2]]).Intersection(old);rr=np.array(g.GetGeometryRef(0).GetPoints())[:-1,:2];xyz=np.array([p3(p,tri)for p in rr]);clip=np.c_[xyz,np.ones(len(xyz))]@pv.T;assert np.all(clip[:,3]>0)and np.all(abs(clip[:,2])<clip[:,3]);ss=clip[:,:2]/clip[:,3,None]*[540,-320]+[540,320];ap=ap.Union(pg(ss))
 pos=[]
 a=np.array(Image.open(D/f'{i}-real.png'));b=np.array(Image.open(D/f'{i}-fit.png'));yd,xd=np.nonzero(np.any(a[:,:,:3]!=b[:,:,:3],axis=2));cells=0
 for x,y in zip(xd,yd):
  pixel=pg([[x,y],[x+1,y],[x+1,y+1],[x,y+1]]);inter=ap.Intersection(pixel); ar=inter.GetArea();cells+=ar>1e-9
  if ar<=1e-9:pos.append([int(x),int(y)])
 res.append({'time':f['pose']['t'],'actualXYSquaresChanging':len(xd),'outsideGeographicallyReservedOriginalPair':pos,'positiveOverlapCells':int(cells),'zeroScreenPad':True})
print(json.dumps(res,indent=2))
