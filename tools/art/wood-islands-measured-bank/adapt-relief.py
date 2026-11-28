"""Adaptive measured terrain packet; no stitching into the product or waterline claim."""
from pathlib import Path
from hashlib import sha256
from collections import defaultdict,Counter
import json,sys,numpy as np
old,new=map(Path,sys.argv[1:3]);N=310;M=165
P=np.fromfile(old/'dated-p.bin',dtype='<f4').reshape(M,N,3)
I=np.fromfile(old/'dated-e.bin',dtype='<u2').reshape(-1,6)
assert len(I)==47151
p=P.astype(float);h=p[:,:,1]
ok=np.zeros((M-1,N-1),bool);r,c=np.divmod(I[:,0],N);ok[r,c]=True
assert np.all(I[:,1]==I[:,0]+N) and np.all(I[:,2]==I[:,0]+1)
prefix=np.pad(np.cumsum(np.cumsum(ok,axis=0),axis=1),((1,0),(1,0)))
leaves=[]; tol=.095
def reduce(r0,r1,c0,c1):
 H,W=r1-r0,c1-c0
 s=int(prefix[r1,c1]-prefix[r1,c0]-prefix[r0,c1]+prefix[r0,c0])
 if s==0:return
 if s==H*W:
  yy,xx=np.indices((H+1,W+1),dtype=float);u=xx/W;v=yy/H
  a,b,c,d=h[r0,c0],h[r0,c1],h[r1,c0],h[r1,c1]
  f=np.where(u+v<=1,a+(b-a)*u+(c-a)*v,d+(c-d)*(1-u)+(b-d)*(1-v))
  delta=np.max(np.abs(h[r0:r1+1,c0:c1+1]-f))
  if delta<=tol or H==W==1:leaves.append((r0,r1,c0,c1));return
 rs=[r0,(r0+r1)//2,r1] if H>1 else [r0,r1]
 cs=[c0,(c0+c1)//2,c1] if W>1 else [c0,c1]
 assert len(rs)+len(cs)>4
 for a,b in zip(rs,rs[1:]):
  for c,d in zip(cs,cs[1:]):reduce(a,b,c,d)
reduce(0,M-1,0,N-1)
assert sum((r1-r0)*(c1-c0) for r0,r1,c0,c1 in leaves)==len(I)
verts=P.reshape(-1,3).tolist();tri=[];errors=[];facesPerLeaf=[]
vid=lambda r,c:r*N+c
def fan(ids):
 assert len(ids)>=3 and len(set(ids))==len(ids)
 if len(ids)==3:tri.append(ids);return
 # Actual original three supporting corners are enough to place a point
 # strictly inside a convex side. The mean of a convex polygon's vertices
 # also stays inside when multiple same-side stitch vertices are included.
 v=np.mean(np.asarray([verts[k]for k in ids],dtype=float),axis=0);j=len(verts);verts.append(v.tolist())
 tri.extend([[j,a,b] for a,b in zip(ids,ids[1:]+ids[:1])])
for r0,r1,c0,c1 in leaves:
 # Every authored rectangle edge retains every original rounded coordinate.
 # Coarse span-only endpoints were refused: they omitted a measured node
 # of the real projected XZ border under the exact physical lens.
 left=[vid(r,c0) for r in range(r0,r1+1)];right=[vid(r,c1)for r in range(r0,r1+1)]
 top=[vid(r0,c)for c in range(c0,c1+1)];bottom=[vid(r1,c)for c in range(c0,c1+1)]
 a,b,c,d=vid(r0,c0),vid(r1,c0),vid(r1,c1),vid(r0,c1)
 assert left[0]==top[0]==a and left[-1]==bottom[0]==b and right[0]==top[-1]==d and right[-1]==bottom[-1]==c
 f=len(tri)
 fan(left+list(reversed(top[1:])))
 fan(bottom+list(reversed(right[:-1])))
 facesPerLeaf.append((r0,r1,c0,c1,f,len(tri)))
Pout=np.asarray(verts,dtype='<f4');Iout=np.asarray(tri,dtype=np.uint32)
A=Pout[Iout].astype(float)
def xcross(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
plane=A[:,:,[0,2]]
den=xcross(plane[:,1]-plane[:,0],plane[:,2]-plane[:,0]);assert np.max(den)<0
# Check original positions against actual emitted Float32 triangle planes,
# including all leaf stitches. This is node evidence, not all intersections.
for r0,r1,c0,c1,f,g in facesPerLeaf:
 samples=p[r0:r1+1,c0:c1+1].reshape(-1,3)
 uv=samples[:,None,[0,2]]-plane[None,f:g,0,:]
 e0=plane[f:g,1]-plane[f:g,0];e1=plane[f:g,2]-plane[f:g,0]
 u=xcross(uv,e1)/den[f:g];v=xcross(e0,uv)/den[f:g]
 hit=(u>=-3e-3)&(v>=-3e-3)&(u+v<=1+3e-3)
 assert hit.any(1).all()
 heights=A[None,f:g,0,1]+u*(A[f:g,1,1]-A[f:g,0,1])+v*(A[f:g,2,1]-A[f:g,0,1])
 err=np.abs(heights-samples[:,None,1])
 errors.extend(np.min(np.where(hit,err,np.inf),axis=1).tolist())
counts=Counter()
for a,b,c in tri:
 for v,w in [(a,b),(b,c),(c,a)]:
  assert v!=w;counts[(v,w)]+=1
for (v,w),n in counts.items():assert n==1
# Adjacent measured rectangles share the opposite-directed geometry edge.
# Only perimeters of the original complete-cell union are allowed to be open.
expected=set()
for r,c in zip(*np.where(ok)):
 a,b,d,f=vid(r,c),vid(r+1,c),vid(r+1,c+1),vid(r,c+1)
 if r==0 or not ok[r-1,c]:expected.add((f,a))
 if r==M-2 or not ok[r+1,c]:expected.add((b,d))
 if c==0 or not ok[r,c-1]:expected.add((a,b))
 if c==N-2 or not ok[r,c+1]:expected.add((d,f))
actual={(v,w) for v,w in counts if (w,v) not in counts}
# Different boundary segment lengths must expand to the same source edges.
expanded=set()
for a,b in actual:
 assert a<M*N and b<M*N
 ar,ac=divmod(a,N);br,bc=divmod(b,N)
 step=(N if br>ar else -N) if ac==bc else (1 if bc>ac else -1)
 assert ac==bc or ar==br
 expanded.update((j,j+step)for j in range(a,b,step))
assert expected==expanded,(len(expected),len(expanded),len(expected^expanded))
uni=np.unique(Iout);assert len(uni)<65536
compact=Pout[uni];elem=np.searchsorted(uni,Iout).astype('<u2')
new.mkdir(exist_ok=True)
(new/'dated-p.bin').write_bytes(compact.tobytes());(new/'dated-e.bin').write_bytes(elem.tobytes())
R={'scope':'Detached adaptive dated ground. No shoreline classification, joined gameplay owner, image fidelity or continuous error claim.',
 'finestAcceptedCells':len(I),'coarseRectangles':len(leaves),'allDirectedSharedEdgesWellFormed':True,
 'exactExpandedDataBoundary':True,'worstGridNodeErrorM':max(errors),'p90GridNodeErrorM':float(np.quantile(errors,.9)),
 'oldTriangles':int(len(I)*2),'newTriangles':int(len(elem)),'wholeOldVertexCount':M*N,'newVertexCount':len(compact),
 'positionSHA256':sha256(compact.tobytes()).hexdigest(),'elementSHA256':sha256(elem.tobytes()).hexdigest()}
print(json.dumps(R,indent=2))
