"""Recover native material lanes for the existing signed, physically lowered road."""
from pathlib import Path
import argparse,hashlib,json
from collections import Counter,defaultdict
import numpy as np
P=argparse.ArgumentParser()
for n in ('archived','input','output'):P.add_argument(n,type=Path)
q=P.parse_args()
def sha(v):return hashlib.sha256(v).hexdigest()
def pin(p,h):
 b=p.read_bytes();assert sha(b)==h,p;return b
def saved(name,data):
 b=np.asarray(data).tobytes();(q.output/name).write_bytes(b);return sha(b)
S=json.loads(pin(q.archived/'custody/SIGNED-OWNERS.json','c3e472874e6b51bcc8a0359e2fe741fe336b6b8f50dc86de316636521e1ab874'))['owners']['road']
C=json.loads(pin(q.archived/'adaptive/DETACHED-CONTEXT.json','d78f83a38babcf6c6f934fff695075b2221947faffd8ef5bbb3cb3b1a961c5c3'))
A=json.loads(pin(q.archived/'adaptive/ADAPTIVE-BLEND-ROAD.json','bfb602044f62f57b0bac4aaaadf645a5c8d4718b2b2188662073cde8699edf57'))
lanes={}
for k,o in S['lanes'].items():
 assert k in ('position','normal','roadSurface','color') and o['count']==9258
 v=pin(q.input/f'road-{k}.bin',o['sha256'])
 lanes[k]=np.frombuffer(v,'i1' if k=='roadSurface' else '<f4').reshape(-1,3,o['size']).astype('f8')
rot=np.asarray(C['rotation']);m=np.asarray(S['matrix']).reshape(4,4,order='F')
org=np.asarray(C['worldOriginInPrivateReplayOnly'])
offset=m[:3,3]-org
local=(lanes['position']+offset)@rot
face_ids=C['road']['sourceTriangleIds']
assert face_ids==list(range(638,646))
def xz(a):return a[..., [0,2]]
def weights(i,p):
 old=xz(local[i]);rhs=xz(p)-old[0]
 uv=np.linalg.solve(np.column_stack((old[1]-old[0],old[2]-old[0])),rhs.T).T
 return np.column_stack((1-uv.sum(axis=1),uv))
def area(t):
 a=xz(t[1]-t[0]);b=xz(t[2]-t[0]);return (a[0]*b[1]-a[1]*b[0])/2
def xyz(p):return np.asarray(p[:3],dtype='<f4').tobytes()
def chartxy(p):return np.asarray(p[[0,2]],dtype='<f4').tobytes()
inner=np.array(A['vertices']).reshape(-1,3,6)
masks=[]
for tri in inner:
 contained=[]
 for i in face_ids:
  w=weights(i,tri[:,:3])
  if w.min()>=-2e-9 and w.max()<=1+2e-9:contained.append(i)
 assert len(contained)==1,contained
 masks.append(contained[0])
def edges(body):
 E=defaultdict(list)
 for tri in body:
  for a,b in zip(tri,np.roll(tri,-1,axis=0)):
   E[tuple(sorted((chartxy(a),chartxy(b))))].append((a,b))
 return E
def clip(poly,station,keep_high):
 out=[]
 for x,y in zip(poly,np.roll(poly,-1,axis=0)):
  a,b=x[2]-station,y[2]-station
  if (a>=0 if keep_high else a<=0):out.append(x)
  if a*b<0:
   u=x+(y-x)*(a/(a-b));u[2]=station;out.append(u)
 return out
inner_edges=edges(inner); tails=[];tail_face=[];rim_counts=[]
for z,high,ids in [(-39.,False,(644,645)),(35.,True,(638,639))]:
 rim=[e[0] for e in inner_edges.values() if len(e)==1 and all(v[2]==z for v in e[0])]
 points=sorted({chartxy(v):v for e in rim for v in e}.values(),key=lambda x:x[0]); assert len(points)==len(rim)+1
 for i in ids:
  source=np.column_stack((local[i],lanes['color'][i]));poly=clip(source,z,high)
  paired=[]
  for j,v in enumerate(poly):
   w=poly[(j+1)%len(poly)]
   if v[2]==z:
    v0=min(points,key=lambda p:abs(p[0]-v[0]))
    assert np.max(np.abs(v-v0))<2e-7
   else:v0=v
   paired.append(v0)
   if v[2]==w[2]==z:
    add=[p for p in points if min(v[0],w[0])+2e-7<p[0]<max(v[0],w[0])-2e-7]
    paired.extend(add if v[0]<w[0] else add[::-1])
  root=next(j for j,p in enumerate(paired)if p[2]!=z);path=paired[root:]+paired[:root]
  for j in range(1,len(path)-1):
   tt=np.array([path[0],path[j],path[j+1]])
   if abs(area(tt))<1e-12: continue
   assert area(tt)<0
   tails.append(tt);tail_face.append(i)
 rim_counts.append(len(rim))
assert all(area(t)<0 for t in inner)
body=np.concatenate((inner,np.asarray(tails)))
owners=masks+tail_face
for i in face_ids:
 b=sum(-area(t) for t,k in zip(body,owners) if k==i)
 assert abs(b+area(local[i]))<2e-6,(i,b,area(local[i]))
E=edges(body)
assert all(1<=len(e)<=2 for e in E.values())
seams=[[],[]];newp=[];oldp=[];colors=[];normals=[];surfaces=[];maxdiff=0.;old_typed_exact=0
for tri,i in zip(body,owners):
 w=weights(i,tri[:,:3]);assert w.min()>=-2e-9 and w.max()<=1+2e-9
 old=w@local[i]; new=tri[:,:3].copy()
 # Put unchanged coordinates on the native model, with exact original vertices
 # canonically copied instead of re-summing the local art transforms.
 X=(new@rot.T-offset).astype('<f4');Y=(old@rot.T-offset).astype('<f4')
 X[:,[0,2]]=Y[:,[0,2]]
 for k,p in enumerate(new):
  original=np.flatnonzero(np.max(np.abs(xz(local[i])-xz(p)),axis=1)<2e-10)
  if original.size:
   j=original.item();Y[k]=lanes['position'][i][j]
   X[k,[0,2]]=Y[k,[0,2]]
   if p[2]<=-39 or p[2]>=35: X[k]=Y[k];old_typed_exact+=1
 colors.append(w@lanes['color'][i]);normals.append(w@lanes['normal'][i])
 surface=np.clip(lanes['roadSurface'][i]/127.,-1.,1.)
 assert np.all(surface[:,1]==64./127.) and np.all(np.isin(surface[:,0],[-1.,1.]))
 surfaces.append(w@surface);newp.append(X);oldp.append(Y);maxdiff=max(maxdiff,np.max(Y[:,1]-X[:,1]))
Y,X=map(lambda z:np.asarray(z,dtype='<f4'),[oldp,newp])
assert np.array_equal(X[...,1]<=Y[...,1]+2e-6,np.ones(X.shape[:2],dtype=bool))
assert np.array_equal(X[...,[0,2]],Y[...,[0,2]])
assert maxdiff>.45 and old_typed_exact>=4
assert np.max(np.abs(np.asarray(colors)-body[:,:,3:]))<1e-7
for lane in ('neutral','seated'):
 PX=Y if lane=='neutral' else X
 unique=defaultdict(set)
 for u,x in zip(body,PX):
  for i in range(3):unique[chartxy(u[i])].add(xyz(x[i]))
 assert all(len(v)==1 for v in unique.values()),sum(len(v)!=1 for v in unique.values())
if not q.output.exists():q.output.mkdir()
assert not any(q.output.iterdir())
hashes={k:saved(k,v) for k,v in {
 'road-retained-u16.bin':np.r_[0:638*3,646*3:9258].astype('<u2'),
 'recut-neutral-position.bin':Y,'physical-position.bin':X,
 'recut-color.bin':np.asarray(colors,dtype='<f4'),'recut-normal.bin':np.asarray(normals,dtype='<f4'),
 'recut-snorm-f32.bin':np.asarray(surfaces,dtype='<f4')}.items()}
receipt={'scope':'Exact original tile lanes; standalone typed geometry fit, no game or physical raster claim.',
 'roadMatrix':S['matrix'],'sourceSHA256':{k:v['sha256'] for k,v in S['lanes'].items()},
 'roadFaceIDs':face_ids,'originalDrawVertices':9258,'retainedDrawVertices':9234,'retainedStockABI':'Float32 P/N/C, normalized Int8 roadSurface unchanged',
 'replacementTriangles':len(body),'replacementVertices':len(body)*3,'insideTriangles':len(inner),'fullStockTailTriangles':len(tails),
 'nearCoreZ':A['innerFullSeatZ'],'oldUnmodifiedZ':A['outerOriginalZ'],'nativeMaterialEntries':'Exact original barycentric color and normal plus normalized roadSurface values encoded Float32, inherited stock program not yet bound',
 'triangleAttribution':dict(Counter(owners)),'matchedAlignedRimEdges':rim_counts,'oldEndVertexCopies':old_typed_exact,
 'maxLoweringF32M':float(maxdiff),'hashes':hashes}
(q.output/'ROAD-ABI.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt))
