#!/usr/bin/env python3
"""Upper bound for the signed local simulation ground used to decide safe retirement. Reads no held laser returns."""
from pathlib import Path
from hashlib import sha256
import gzip,json,math,sys
import numpy as np
geo,repo=map(Path,sys.argv[1:3])
s=json.loads((geo/'stock.json').read_bytes());j=json.loads((geo/'mesh.json').read_bytes());root=repo/'public/world';atlas=json.loads((root/'terrain.json').read_bytes());h=gzip.decompress((root/atlas['file']).read_bytes());assert sha256(h).hexdigest()==s['sgTerrainSha']==atlas['sha256']
f=np.frombuffer(h,'<i2').reshape(atlas['height'],atlas['width'])
def raw(file,dtype):
 b=(geo/(file+'.bin')).read_bytes();v=j['sha256'];want=v.get(file+'.bin',v.get(file));assert want==sha256(b).hexdigest(),(file,want);return np.frombuffer(b,dtype)
pts=raw('position','<f4').reshape(-1,3)+np.array(s['origin']);faces=raw('faces','<u2').reshape(-1,3);parent=raw('parents','u1').reshape(-1,3)
W,S,E,N=atlas['bounds'];m=s['geo'];o=m['origin'];w,h=atlas['width'],atlas['height'];step=np.array([(E-W)*m['lonM']/w,(N-S)*m['latM']/h]);grid0=np.array([(W-o['lon'])*m['lonM'],(o['lat']-N)*m['latM']])+step*.5
def clip(poly,fn):
 out=[]
 if len(poly):
  for a,b in zip(poly,poly[1:]+poly[:1]):
   fa,fb=fn(a),fn(b)
   if fa>=0:out.append(a)
   if (fa>=0)!=(fb>=0):out.append(a+(b-a)*(fa/(fa-fb)))
 return out
def extrema(poly,func):
 vals=[]
 for a,b in zip(poly,poly[1:]+poly[:1]):
  x,z,q=func(a),func(b),func((a+b)*.5);vals.extend([x,z]);A=2*(z-2*q+x);B=z-x-A
  if A<0:
   t=-B/(2*A)
   if 0<t<1:vals.append(A*t*t+B*t+x)
 return max(vals)
cts=[];highest=[]
for index,row in enumerate(s['rows']):
 xy=np.array(row['xyz'],float);xz=xy[:,[0,2]];value=xy[:,1];upper=-math.inf;stockUpper=-math.inf
 for fi in ([0,3,1],[3,2,1]):
  v=xz[fi];y=value[fi];u=np.linalg.solve(v[1:]-v[0],y[1:]-y[0])
  old=lambda z:y[0]+np.dot(z-v[0],u)
  lo=np.floor((v.min(0)-grid0)/step).astype(int);hi=np.floor((v.max(0)-grid0)/step).astype(int)
  for iy in range(lo[1],hi[1]+1):
   for ix in range(lo[0],hi[0]+1):
    org=grid0+step*[ix,iy];p=list(v)
    for k in range(2):
     p=clip(p,lambda z:z[k]-org[k]);p=clip(p,lambda z:org[k]+step[k]-z[k])
    if len(p)<3:continue
    aa,ab,ba,bb=f[iy:iy+2,ix:ix+2].ravel();assert min(aa,ab,ba,bb)>0
    def S(z):
     i,j=(z-org)/step
     return .12+(1-i)*(1-j)*aa+i*(1-j)*ab+(1-i)*j*ba+i*j*bb
    upper=max(upper,extrema(p,lambda z:S(z)-old(z)));stockUpper=max(stockUpper,extrema(p,S))
 which=(parent[:,0:2]==row['cell']).all(axis=1);assert which.any();n=float(pts[faces[which]].reshape(-1,3)[:,1].max())
 cts.append(n+max(0,upper));highest.append([n,stockUpper])
ceil=lambda v:math.ceil(v*1e6)/1e6
assert len(cts)==9 and max(cts)<19.258 and max(np.array(highest)[:,0])<18.473 and max(np.array(highest)[:,1])<18.121
print(json.dumps({'scope':'Continuous local height upper bounds in virtual game metres. On each old source triangle, clamp to every intersecting atlas bilinear cell; the residual maximum occurs on a polygon edge (affine or interior saddle). Solve each edge quadratic, then bound Ny + (1-weight)*(S-O) per parent. Values are conservatively rounded up. Not a real-world clearance or navigation result.','parentUpperMetres':[ceil(v)for v in cts],'physicalUpperMetres':ceil(max(cts)),'stockUpperMetres':ceil(max(np.array(highest)[:,1])),'drawnUpperMetres':ceil(max(np.array(highest)[:,0])),'gameDismissLimit':20},indent=2))
