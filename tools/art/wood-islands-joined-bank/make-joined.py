"""First joined bank geometry feasibility; no app, texture, coast mask or contact change."""
import math,json,sys
from pathlib import Path
from hashlib import sha256
from scipy.spatial import Delaunay
from scipy.ndimage import distance_transform_edt,map_coordinates
from osgeo import gdal,osr
import numpy as np
from collections import Counter
gdal.UseExceptions();osr.UseExceptions()
a,b=map(Path,sys.argv[1:]);r=json.loads((b/'LOCK.json').read_text());sha=lambda x:sha256(x).hexdigest()
p,e=((a/(r[k]+'.typed')).read_bytes()for k in ['oldLandP','oldLandE'])
assert sha(p)==r['oldLandP'] and sha(e)==r['oldLandE']
old=np.frombuffer(p,dtype='<f4').reshape(113,113,3)
E=np.frombuffer(e,dtype='<u2').reshape(112,112,6)
ix0,iz0,ix1,iz1=r['oldXZGridCellRectangle']
xs,zs=old[0,:,0].astype(float),old[:,0,2].astype(float)
oldY=old[:,:,1].astype(float)
x0,x1,z0,z1=xs[ix0],xs[ix1],zs[iz0],zs[iz1]
def h0(x,z):
 i=np.clip(np.searchsorted(xs,x,side='right')-1,0,111);j=np.clip(np.searchsorted(zs,z,side='right')-1,0,111)
 u=(x-xs[i])/(xs[i+1]-xs[i]);v=(z-zs[j])/(zs[j+1]-zs[j])
 A,B,C,D=oldY[j,i],oldY[j,i+1],oldY[j+1,i],oldY[j+1,i+1]
 return np.where(u+v<=1,A+(B-A)*u+(C-A)*v,D+(C-D)*(1-u)+(B-D)*(1-v))
# Keep exactly the original coarse positions on every outside edge:
# no hanging vertex to make a visual crack.
border=[(ix,iz0) for ix in range(ix0,ix1)]+[(ix1,j) for j in range(iz0,iz1)]+[(ix,iz1) for ix in range(ix1,ix0,-1)]+[(ix0,j) for j in range(iz1,iz0,-1)]
Q=np.asarray([[xs[i],zs[j]]for i,j in border],dtype='<f4')
assert len(Q)==26 and len(set(map(tuple,Q)))==len(Q)
rb=np.asarray([old[j,i]for i,j in border],dtype='<f4')
assert np.array_equal(rb[:,[0,2]],Q)
nx,nz=math.ceil((x1-x0)/2),math.ceil((z1-z0)/2)
H=np.stack(np.meshgrid(np.linspace(x0,x1,nx+1)[1:-1],np.linspace(z0,z1,nz+1)[1:-1]),axis=-1).reshape(-1,2).astype('<f4')
xyz=np.r_[Q,H];assert len(xyz)<65536
ix0e,northe,ix1e,southe=r['sourceEPSG3979EnclosingWindow']
D=gdal.Open(str(b/'dtm.tif'));assert D.GetSpatialRef().GetAuthorityCode(None)=='3979' and D.GetGeoTransform()==(float(ix0e),1.,0.,float(northe),0.,-1.)
dt=D.ReadAsArray().astype('<f4');assert dt.shape==(northe-southe,ix1e-ix0e)
nodat=D.GetRasterBand(1).GetNoDataValue();valid=np.isfinite(dt)&(dt!=nodat)
U,V=[osr.SpatialReference() for _ in range(2)]
for s,k in [(U,4326),(V,3979)]:
 s.ImportFromEPSG(k);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
t=osr.CoordinateTransformation(U,V)
f=math.pi/180;e2=6.69437999014e-3;g=1-e2*math.sin(46.5*f)**2
sx=6378137*f*math.cos(46.5*f)/math.sqrt(g);sz=6378137*(1-e2)*f/g**1.5
world=xyz.astype(float)+[33511.66796875,59319.59765625]
uv=np.array(t.TransformPoints([(-63.2+x/sx,46.5-z/sz)for x,z in world]))[:,:2]
R=northe-.5-uv[:,1];C=uv[:,0]-ix0e-.5
assert np.all((R>=0)&(R<=dt.shape[0]-1)&(C>=0)&(C<=dt.shape[1]-1))
i,j=np.floor(C).astype(int),np.floor(R).astype(int)
good=np.logical_and.reduce([valid[j+h,i+k]for h in [0,1]for k in [0,1]])
avail=map_coordinates(distance_transform_edt(valid),[R,C],order=1,prefilter=False)
read=map_coordinates(np.where(valid,dt,0),[R,C],order=1,prefilter=False)+.12
x,z=xyz.T;base=h0(x,z)
def smooth(v):
 w=np.clip(v,0,1);return w*w*(3-2*w)
Dedge=np.minimum.reduce([x-x0,x1-x,z-z0,z1-z])
Tweight=smooth(Dedge/72.)*smooth(np.maximum(0,avail-1)/15.)*good
new=base+Tweight*(read-base)
assert np.all(Tweight[:len(border)]==0)
V32=np.c_[x,new,z].astype('<f4');V32[:len(border)]=rb
assert np.array_equal(V32[:len(border)].view('<u4'),rb.view('<u4'))
mesh=Delaunay(xyz.astype(float))
tri=mesh.simplices.copy()
def cross(a,b):return a[:,0]*b[:,1]-a[:,1]*b[:,0]
faces=xyz[tri];sign=cross(faces[:,1]-faces[:,0],faces[:,2]-faces[:,0]);assert np.all(sign!=0)
swap=sign>0;tri[swap,1],tri[swap,2]=tri[swap,2].copy(),tri[swap,1].copy()
d=Counter()
for a0,b0,c0 in tri:
 for v,w in [(a0,b0),(b0,c0),(c0,a0)]:d[(v,w)]+=1
assert max(d.values())==1
open_={(v,w)for v,w in d if (w,v) not in d}
assert open_=={(i,(i-1)%len(border))for i in range(len(border))},(len(open_),set(mesh.convex_hull.ravel()))
mask=np.ones((112,112),bool);mask[iz0:iz1,ix0:ix1]=False
outE=E[mask].tobytes()
assert 6*(112*112-42)*2==len(outE)
(b/'body-position.f32').write_bytes(V32.tobytes());(b/'body-elements.u16').write_bytes(tri.astype('<u2').tobytes());(b/'outside-original.u16').write_bytes(outE)
cores=Tweight>.9999
print(json.dumps({'scope':r['scope'],'datedRasterSHA256':sha(dt.tobytes()),'wholeParentCellsRemoved':int((~mask).sum()),
 'preservedStockIndexCountInOriginalOrder':len(outE)//2,'patchVertexCount':len(V32),'patchTriangleCount':len(tri),
 'exactDirectedOriginalWeldEdges':len(open_),'exactOriginalWeldFloat32Bits':True,'sourceValidNewVertices':int(good.sum()),
 'oldFallbackInvalid':int((~good).sum()),'unblendedMeasuredCoreVertices':int(cores.sum()),
 'maximumNewDeltaM':float(np.max(np.abs(new-base))),
 'patchP':sha(V32.tobytes()),'patchE':sha(tri.astype('<u2').tobytes()),'outsideE':sha(outE),
 'result':'Geometry only. Requires exact rendering custody, independent color/water/props physics proof and current shoreline policy.'},indent=2))
