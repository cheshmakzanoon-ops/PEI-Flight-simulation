"""Wire a disposable joined-bank viewer. It never writes the playable checkout."""
from pathlib import Path
from hashlib import sha256
import math,gzip,json,sys,shutil,numpy as np
root,joined,study=map(Path,sys.argv[1:])
pub=study/'public'
p=pub/'shape.json';d=json.loads(p.read_text())
x0,x1,z0,z1=34595,35096,60989,61416
d['nativeScopePolygonXZ']=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
b=root/'public/world';c=json.loads((b/'cover.json').read_text())
raw=gzip.decompress((b/'cover.bin.gz').read_bytes())
assert sha256(raw).hexdigest()=='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9'
mask=np.frombuffer(raw,np.uint8).reshape(2720,4096,2)[:,:,1]
R=math.pi/180;e=6.69437999014e-3;a=6378137;u=1-e*math.sin(46.5*R)**2
x=a*R*math.cos(46.5*R)/math.sqrt(u);z=a*(1-e)*R/u**1.5
l,s,e,n=c['bounds'];xl=(l+63.2)*x;zt=(46.5-n)*z;dx=(e-l)*x/4096;dz=(n-s)*z/2720
i0,i1=math.floor((x0-xl)/dx)-2,math.ceil((x1-xl)/dx)+3
j0,j1=math.floor((z0-zt)/dz)-2,math.ceil((z1-zt)/dz)+3
(pub/'signed-subregion.bin').write_bytes(mask[j0:j1,i0:i1].tobytes())
d['signedSubset']={'size':[i1-i0,j1-j0],'origin':[xl+i0*dx,zt+j0*dz],'extent':[(i1-i0)*dx,(j1-j0)*dz]}
p.write_text(json.dumps(d,indent=2))
for a,b in [('body-position.f32','dry-body-p.bin'),('body-elements.u16','dry-body-e.bin'),('outside-original.u16','stock-outside-e.bin')]:
 shutil.copyfile(joined/a,pub/b)
