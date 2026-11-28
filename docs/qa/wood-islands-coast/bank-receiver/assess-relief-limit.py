"""Necessary local movement envelope only; never fits or writes a scene."""
from pathlib import Path
from hashlib import sha256
from osgeo import gdal,osr
from scipy.ndimage import distance_transform_cdt
import math,json,struct,sys
import numpy as np
gdal.UseExceptions();osr.UseExceptions()
here=Path(__file__).resolve().parent
raw,study=map(Path,sys.argv[1:])
pre=json.loads((here/'FEASIBILITY-PRELOCK.json').read_bytes())
buf=(here/'dry-interior-candidate-cells.bin').read_bytes()
assert sha256(buf).hexdigest()=='731d1ce643dca739e8ed104e83e439f468a5c5885f8a5a0daebd8eb8db9c0920'
assert buf[:4]==b'WDD1' and struct.unpack_from('<HHI',buf,4)==(1,6,1911)
cells=np.frombuffer(buf[12:],dtype='<u2').reshape(1911,3).astype(int)
assert len(set(map(tuple,cells[:,:2])))==1911 and set(cells[:,2])=={200,201,202}
d=gdal.Open(str(study/'dtm.tif'));assert d.GetGeoTransform()==(2425820.,1.,0.,287420.,0.,-1.)
assert d.GetSpatialRef().GetAuthorityCode(None)=='3979'
d=d.ReadAsArray().astype('<f4')
assert d.shape==(165,310) and sha256(d.tobytes()).hexdigest()=='f8cfb7f221a2b5465cfd427d9c9f4643ca969eee60214c845e57551ef85a96b8'
p='b0113e1548bdd5248538754b71e1888ae673d99d5f15a5e90697b063d85e902b'
e='33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa'
pp,ee=((raw/(z+'.typed')).read_bytes() for z in (p,e))
assert sha256(pp).hexdigest()==p and sha256(ee).hexdigest()==e
P=np.frombuffer(pp,dtype='<f4').reshape(113,113,3).astype(float);Y=P[:,:,1]
ids=np.arange(113*113).reshape(113,113)
a,b,c,f=[g.ravel() for g in (ids[:-1,:-1],ids[1:,:-1],ids[1:,1:],ids[:-1,1:])]
assert np.array_equal(np.frombuffer(ee,'<u2'),np.stack([a,b,f,b,c,f],axis=1).flatten())
x0=P[0,:,0]+33511.66796875;z0=P[:,0,2]+59319.59765625
assert np.all(np.diff(x0)>0) and np.all(np.diff(z0)>0)
def bas(x,z):
 i=np.clip(np.searchsorted(x0,x,side='right')-1,0,111);j=np.clip(np.searchsorted(z0,z,side='right')-1,0,111)
 u=(x-x0[i])/(x0[i+1]-x0[i]);v=(z-z0[j])/(z0[j+1]-z0[j])
 assert np.all((u>=0)&(v>=0)&(u<=1)&(v<=1))
 a,b,c,d=Y[j,i],Y[j,i+1],Y[j+1,i],Y[j+1,i+1]
 return np.where(u+v<=1,a+(b-a)*u+(c-a)*v,d+(c-d)*(1-u)+(b-d)*(1-v))-.12
U,V=[osr.SpatialReference() for _ in range(2)]
for s,k in [(U,3979),(V,4326)]:
 s.ImportFromEPSG(k);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
to=osr.CoordinateTransformation(U,V)
j,i=np.indices(d.shape);en=np.stack([2425820.5+i,287419.5-j],-1)
ll=np.array(to.TransformPoints(en.reshape(-1,2)))[:,:2].reshape((*d.shape,2))
a=6378137;e=6.69437999014e-3;r=math.pi/180;t=1-e*math.sin(46.5*r)**2
kx=a*r*math.cos(46.5*r)/math.sqrt(t);kz=a*(1-e)*r/t**1.5
xz=np.stack([(ll[:,:,0]+63.2)*kx,(46.5-ll[:,:,1])*kz],axis=-1).astype('<f4').astype(float)
E=max(np.max(np.linalg.norm(np.diff(xz,axis=0),axis=2)),np.max(np.linalg.norm(np.diff(xz,axis=1),axis=2)))
assert .85<E<1.15
results={}
for k in [200,201,202]:
 cell=np.zeros((164,309),bool);pool=np.zeros(d.shape,bool)
 for i,j,owner in cells:
  if owner==k and d[i:i+2,j:j+2].min()>=.195:
   cell[i,j]=True;pool[i:i+2,j:j+2]=True
 m=np.zeros(d.shape,bool);m[1:-1,1:-1]=cell[:-1,:-1]&cell[:-1,1:]&cell[1:,:-1]&cell[1:,1:]
 assert np.any(pool) and np.all(m<=pool)
 steps=distance_transform_cdt(m,metric='taxicab');maxstep=int(steps.max())
 err=bas(*xz[pool].T)-d[pool];q=lambda x:float(np.quantile(np.abs(x),.9))
 results[str(k)]={'cells':int(cell.sum()),'sourceNodes':int(pool.sum()),'movableInteriorNodes':int(m.sum()),'fixedPerimeterNodes':int(pool.sum()-m.sum()),
  'longestPossibleStepsToImmutable':maxstep,'stockP90AbsM':q(err),'caps':[{'slope':cap,'maxMovementM':float(cap*E*maxstep),
  'bestIndependentP90AbsM':q(np.maximum(0,np.abs(err)-cap*E*steps[pool]))}for cap in [.08,.12]]}
print(json.dumps({'scope':pre['test'],'maxRoundedGridEdgeM':float(E),'byQuad':results},indent=2))
