"""Detect nonadjacent strict edge/triangle self intersections in each metal solid."""
from pathlib import Path
from collections import Counter,defaultdict
import base64,hashlib,json,sys
import numpy as np
p=Path(sys.argv[1]);q=json.loads(p.read_bytes());F=q['packed']['subject'];raw=base64.b64decode(F['attrs']['position'],validate=True);assert hashlib.sha256(raw).hexdigest()==F['sha256']['position']
start,end=q['changedIntervals'][0];X=np.frombuffer(raw,'<f4').reshape(-1,3)[start:end].reshape(-1,3,3).astype(float)
parents=[];lookup={}
def root(i):
 while parents[i]!=i:i=parents[i]
 return i
def vid(v):
 v=tuple(v)
 if v not in lookup:lookup[v]=len(parents);parents.append(len(parents))
 return lookup[v]
idx=[]
for t in X:
 v=[vid(x)for x in t];r=root(v[0])
 for u in v[1:]:parents[root(u)]=r
 idx.append(v)
parts=defaultdict(list);ident=np.array(idx)
for i,t in enumerate(ident):parts[root(t[0])].append(i)
lo=X.min(1);hi=X.max(1);results=[]
eps=2e-6
def crosses(a,b):
 # Batch both directions; only strict intersections from triangle A edge
 # interiors to B interiors. This diagnostic doesn't prove coplanar safety.
 O=X[b,0];E1=X[b,1]-O;E2=X[b,2]-O
 out=np.zeros(len(a),bool)
 first=np.full((len(a),3),np.nan)
 for s,t in [(0,1),(1,2),(2,0)]:
  p=X[a,s];D=X[a,t]-p
  H=np.cross(D,E2);det=np.einsum('ij,ij->i',E1,H)
  usable=np.abs(det)>1e-20;d=np.where(usable,det,1.)
  M=p-O;u=np.einsum('ij,ij->i',M,H)/d;z=np.cross(M,E1)
  v=np.einsum('ij,ij->i',D,z)/d;t=np.einsum('ij,ij->i',E2,z)/d
  yes=usable&(u>eps)&(v>eps)&(u+v<1-eps)&(t>eps)&(t<1-eps)
  first[yes]=p[yes]+t[yes,None]*D[yes];out|=yes
 return out,first
for members in parts.values():
 L=np.asarray(members);sweep=None
 for axis in range(3):
  indices=L[np.argsort(lo[L,axis],kind='stable')]
  cutoff=np.searchsorted(lo[indices,axis],hi[indices,axis],side='right')
  bound=int(np.maximum(cutoff-np.arange(len(L))-1,0).sum())
  if sweep is None or bound<sweep[0]:sweep=(bound,indices,cutoff)
 _,I,C=sweep;aa=[];bb=[]
 for ii,left in enumerate(I):
  r=I[ii+1:int(C[ii])]
  ok=((lo[left]<=hi[r]).all(1)&(lo[r]<=hi[left]).all(1)&
       ~((ident[left,:,None]==ident[r,None,:]).any((1,2))))
  r=r[ok];aa.extend([left]*len(r));bb.extend(r.tolist())
 a,b=np.asarray(aa,int),np.asarray(bb,int)
 t,f=crosses(a,b);u,g=crosses(b,a);y=t|u
 examples=[]
 for ix in np.where(y)[0][:4]:
  examples.append({'ironTrianglePair':[int(a[ix]),int(b[ix])],'strictInnerIntersectionXYZ':(f[ix] if t[ix] else g[ix]).tolist()})
 if y.any():results.append({'componentFirstTriangle':members[0],'faces':len(members),'pairsWithStrictCrossing':int(y.sum()),'examples':examples})
print(json.dumps({'scope':'Strict self crossings INSIDE each physically closed authored subcomponent; deliberate intersections between separate forge parts excluded. Coplanar and near-boundary overlaps are not assessed by this conservative diagnostic.',
                  'input':hashlib.sha256(p.read_bytes()).hexdigest(),'failingSolidCount':len(results),'nProperNonAdjacentIntersectionPairs':sum(r['pairsWithStrictCrossing']for r in results),'details':results},indent=2))
if len(sys.argv)>2 and sys.argv[2]=='--require-pass' and results:sys.exit(2)
