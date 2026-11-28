"""Make a disposable view packet from dated bare earth and literal ordinary positions."""
from pathlib import Path
from osgeo import osr,gdal
from hashlib import sha256
import numpy as np
import sys,json,math,gzip,shutil
a,d,c,out=map(Path,sys.argv[1:]);q=out/'public'
gdal.UseExceptions();osr.UseExceptions()
p=gdal.Open(str(d/'dtm.tif'));assert p.GetGeoTransform()==(2425820.,1.,0.,287420.,0.,-1.) and p.GetSpatialRef().GetAuthorityCode(None)=='3979'
HH=p.ReadAsArray().astype('<f4');H,W=HH.shape
assert (H,W)==(165,310) and sha256(HH.tobytes()).hexdigest()=='f8cfb7f221a2b5465cfd427d9c9f4643ca969eee60214c845e57551ef85a96b8'
A,B=[osr.SpatialReference() for i in range(2)]
for s,k in [(A,3979),(B,4326)]:s.ImportFromEPSG(k);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
t=osr.CoordinateTransformation(A,B)
j,i=np.indices(HH.shape);en=np.stack([2425820.5+i,287419.5-j],-1)
ll=np.array(t.TransformPoints(en.reshape(-1,2)))[:,:2].reshape((H,W,2))
R=math.pi/180;E=6.69437999014e-3;r=6378137;v=1-E*math.sin(46.5*R)**2
sx=r*R*math.cos(46.5*R)/math.sqrt(v);sz=r*(1-E)*R/v**1.5
xz=np.stack([(ll[:,:,0]+63.2)*sx,(46.5-ll[:,:,1])*sz],axis=-1)
valid=np.isfinite(HH)&(HH!=p.GetRasterBand(1).GetNoDataValue())&np.isfinite(xz).all(2)
y=np.where(valid,HH+.12,0)
new=np.stack([xz[:,:,0],y,xz[:,:,1]],axis=2).astype('<f4')
idx=np.arange(H*W).reshape(H,W);ok=valid[:-1,:-1]&valid[1:,:-1]&valid[1:,1:]&valid[:-1,1:]
a0,b0,c0,d0=[r[ok] for r in [idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:]]]
elem=np.stack([a0,b0,d0,b0,c0,d0],axis=1).astype('<u2')
assert len(new.reshape(-1,3))<65536 and len(elem)>40000
(q/'dated-p.bin').write_bytes(new.tobytes());(q/'dated-e.bin').write_bytes(elem.tobytes())
def saved(pin,n):
 b=(a/(pin+'.typed')).read_bytes();assert sha256(b).hexdigest()==pin
 (q/n).write_bytes(b)
saved('b0113e1548bdd5248538754b71e1888ae673d99d5f15a5e90697b063d85e902b','old-p.bin')
saved('33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa','old-e.bin')
pin='3e848215861b27b541d5dadec127a88ab66b1d420a7e785041902dbe76cf8107';bp=(a/(pin+'.typed')).read_bytes();assert sha256(bp).hexdigest()==pin
(q/'old-wall.bin').write_bytes(bp)
w=json.load((a/'receipt.json').open())['windows'][0]['record']['original']['water']['uniforms']
m=json.load((c/'public/world/cover.json').open());raw=gzip.decompress((c/'public/world/cover.bin.gz').read_bytes())
assert sha256(raw).hexdigest()=='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9'
co=np.frombuffer(raw,np.uint8).reshape(2720,4096,2)[:,:,1]
west,south,east,north=m['bounds']; tleft=(west+63.2)*sx; ztop=(46.5-north)*sz
dx=(east-west)*sx/4096;dz=(north-south)*sz/2720
x0,z0=xz.min((0,1));x1,z1=xz.max((0,1))
lo=max(0,math.floor((x0-tleft)/dx)-2);hi=min(4096,math.ceil((x1-tleft)/dx)+3)
lt=max(0,math.floor((z0-ztop)/dz)-2);lb=min(2720,math.ceil((z1-ztop)/dz)+3)
(q/'signed-subregion.bin').write_bytes(co[lt:lb,lo:hi].tobytes())
q0=xz[0,0];q1=xz[0,-1];q2=xz[-1,-1];q3=xz[-1,0]
poly=np.array([q0,q1,q2,q3])
(q/'shape.json').write_text(json.dumps({'scope':'Fixed dated upper bank shape, no real waterline or original full scene color claim.',
 'oldCamera':w,'terrainVertices':H*W,'terrainTriangles':int(len(elem)*2),'nativeScopePolygonXZ':poly.tolist(),
 'signedSubset':{'size':[hi-lo,lb-lt],'origin':[tleft+lo*dx,ztop+lt*dz],'extent':[(hi-lo)*dx,(lb-lt)*dz]},
 'seaY':-.055,'sourceValid':int(valid.sum()),'sourceHeightRange':[float(y[valid].min()),float(y[valid].max())]},indent=2)+'\n')
