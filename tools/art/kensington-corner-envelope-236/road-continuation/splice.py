"""Mate the fitted virtual road to literal original outside triangles.
This offline geometry proof changes no map, material, surveying or physics."""
from pathlib import Path
from collections import defaultdict,Counter
from hashlib import sha256
import argparse,json
import numpy as np
p=argparse.ArgumentParser();p.add_argument('adaptive',type=Path);p.add_argument('custody',type=Path);p.add_argument('output',type=Path)
a=p.parse_args()
def read(path,want):
 b=path.read_bytes();assert sha256(b).hexdigest()==want,path.name
 return b
A=json.loads(read(a.adaptive/'ADAPTIVE-BLEND-ROAD.json','df4791f5f6e81156fabc20b836e0c4c7e480fd65ab90765c58ecb8cb6e062210'))
C=json.loads(read(a.adaptive/'DETACHED-CONTEXT.json','d78f83a38babcf6c6f934fff695075b2221947faffd8ef5bbb3cb3b1a961c5c3'))
O=json.loads(read(a.custody/'SIGNED-OWNERS.json','c3e472874e6b51bcc8a0359e2fe741fe336b6b8f50dc86de316636521e1ab874'))
r=O['owners']['road'];G=np.array(r['matrix']).reshape(4,4,order='F')
org=np.array(C['worldOriginInPrivateReplayOnly']);rot=np.array(C['rotation'])
pos=np.frombuffer(read(a.custody/'inputs/road-position.bin',C['source']['roadPosition']),'<f4').astype('f8').reshape(-1,3)
color=np.frombuffer(read(a.custody/'inputs/road-color.bin',C['source']['roadColor']),'<f4').astype('f8').reshape(-1,3)
old_triangles=np.column_stack(((pos+G[:3,3]-org)@rot,color)).reshape(-1,3,6)
inner=np.array(A['vertices']).reshape(-1,3,6)
xyz=lambda x:np.array(x[:3],dtype='<f4').tobytes()
def edge_registry(mesh):
 reg=defaultdict(list)
 for tri in mesh:
  for i,p in enumerate(tri):
   q=tri[(i+1)%3]
   reg[tuple(sorted((xyz(p),xyz(q))))].append((p,q))
 return reg
def clip(poly,station,keep_greater):
 out=[]
 for i,p in enumerate(poly):
  q=poly[(i+1)%len(poly)]
  x,y=p[2]-station,q[2]-station
  if x>=0 if keep_greater else x<=0:out.append(p)
  if x*y<0:
   t=x/(x-y);v=p+t*(q-p);v[2]=station;out.append(v)
 return out
def area(t):return abs(np.cross((t[1]-t[0])[:3],(t[2]-t[0])[:3])[1])/2
def gradient(t):
 return np.linalg.solve(np.column_stack((t[:,0],t[:,2],np.ones(3))),t[:,1])
reg=edge_registry(inner)
tails=[];proof=[]
for z,extr,outside,ids in [(-39.,-44.,False,[644,645]),(35.,47.,True,[638,639])]:
 rails=[v[0] for v in reg.values()if len(v)==1 and all(x[2]==z for x in v[0])]
 termini={xyz(q):q for p,g in rails for q in [p,g]}
 seq=sorted(termini.values(),key=lambda w:w[0])
 assert len(seq)==len(rails)+1 and len(rails)==(2 if z<0 else 3)
 new=[];worst=0;referenceA=0;blocks=[]
 for i in ids:
  old=old_triangles[i]
  f=clip(clip(list(old),z,outside),extr,not outside)
  assert len(f)>=3
  g=gradient(old);ar=sum(area(np.array([f[0],f[j],f[j+1]]))for j in range(1,len(f)-1));referenceA+=ar
  poly=[]
  wanted=[j for j,q in enumerate(f)if q[2]==z]
  assert len(wanted)==2
  for j,x in enumerate(f):
   y=f[(j+1)%len(f)]
   p=x
   if x[2]==z:
    p=min(seq,key=lambda k:abs(k[0]-x[0]));assert abs(p[0]-x[0])<2e-7 and abs(p[1]-x[1])<2e-7
    assert np.max(np.abs(p[3:]-x[3:]))<1e-7
   poly.append(p)
   if x[2]==z and y[2]==z:
    inter=[q for q in seq if min(x[0],y[0])+2e-7<q[0]<max(x[0],y[0])-2e-7]
    poly.extend(inter if x[0]<y[0] else list(reversed(inter)))
  root=next(j for j,q in enumerate(poly)if q[2]!=z)
  path=poly[root:]+poly[:root]
  for j in range(1,len(path)-1):
   tri=np.array([path[0],path[j],path[j+1]])
   if area(tri)<1e-12:continue
   m=np.max(np.abs(np.column_stack((tri[:,0],tri[:,2],np.ones(3)))@g-tri[:,1]))
   assert m<2e-8;worst=max(worst,m)
   new.append(tri);blocks.append(i)
 ext=edge_registry(new)
 expected={tuple(sorted((xyz(p),xyz(q)))) for p,q in rails}
 actual={key for key,a in ext.items()if len(a)==1 and all(x[2]==z for x in a[0])}
 assert not actual^expected
 for p,q in rails:
  s,t=ext[tuple(sorted((xyz(p),xyz(q))))][0]
  assert xyz(s)==xyz(q) and xyz(t)==xyz(p)
  assert np.array_equal(s[3:].astype('f4'),q[3:].astype('f4'))
  assert np.array_equal(t[3:].astype('f4'),p[3:].astype('f4'))
 assert abs(referenceA-sum(map(area,new)))<1e-10
 tails.extend(new)
 proof.append({'terminalZ':z,'outsideEndZ':extr,'authenticOldTriangleIds':ids,'literalOutsideSlices':len(new),
  'sharedOppositeFloat32RimEdges':len(actual),'oldPlaneMaxVertexErrorM':worst,'outsideFootprintAreaM2':referenceA,
  'sliceSourceIds':blocks})
combined=np.concatenate((inner,np.array(tails)))
assert len(edge_registry(combined))<len(reg)+len(edge_registry(tails))
out={'scope':'Offline continuation of exact existing virtual surface; original texture, grade policy and current game unchanged.',
 'adaptiveSHA256':'df4791f5f6e81156fabc20b836e0c4c7e480fd65ab90765c58ecb8cb6e062210',
 'typedXYZRGBSHA256':sha256(combined.astype('<f4').tobytes()).hexdigest(),
 'insideTriangles':len(inner),'outsideTriangles':len(tails),'seams':proof,
 'outsideOnlyVertices':np.array(tails).reshape(-1,6).tolist()}
a.output.write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v for k,v in out.items()if k!='outsideOnlyVertices'}))
