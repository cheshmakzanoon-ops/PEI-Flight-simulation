"""Directed manifold check on exact appended iron Float32 triangles."""
import base64,json,sys,hashlib
from collections import Counter,defaultdict
from pathlib import Path
import numpy as np
p=Path(sys.argv[1]);q=json.loads(p.read_bytes())
form=q['packed']['subject'];g=base64.b64decode(form['attrs']['position'],validate=True)
assert hashlib.sha256(g).hexdigest()==form['sha256']['position']
begin,end=q['changedIntervals'][0];assert begin%3==end%3==0
tri=np.frombuffer(g,'<f4').reshape(-1,3)[begin:end].reshape(-1,3,3).astype(float)
ids={};verts=[];parent=[]
def find(i):
 while parent[i]!=i: i=parent[i]
 return i
def join(i,j):
 a,b=find(i),find(j)
 if a!=b:parent[a]=b
def vid(v):
 u=tuple(map(float,v))
 if u not in ids:ids[u]=len(ids); verts.append(v);parent.append(ids[u])
 return ids[u]
idx=[]
for f in tri:
 a,b,c=map(vid,f);assert len({a,b,c})==3
 join(a,b);join(a,c);idx.append((a,b,c))
ult=Counter();ori=Counter();tri_edges=defaultdict(list);components=defaultdict(list)
for i,t in enumerate(idx):
 components[find(t[0])].append(i)
 for a,b in zip(t,t[1:]+t[:1]):
  e=tuple(sorted((a,b)));ult[e]+=1;ori[e]+=1 if a<b else -1;tri_edges[e].append(i)
assert all(n==2 for n in ult.values())
bad=Counter();examples=[];groups=[]
for (a,b),d in ori.items():
 if d:
  bad[find(a)]+=1
  if len(examples)<5:examples.append({'pair': [verts[a].tolist(),verts[b].tolist()],'appendedTriangleIDs':tri_edges[(a,b)],'wholeDrawTriangleIDs':[begin//3+i for i in tri_edges[(a,b)]]})
for k,L in components.items():
 t=tri[L];B=(t.min((0,1)),t.max((0,1)))
 centre=(B[0]+B[1])*.5;translated=t-centre
 vol=np.einsum('ij,ij->i',translated[:,0,:],np.cross(translated[:,1,:],translated[:,2,:])).sum()/6
 groups.append({'firstTriangle':L[0],'triangles':len(L),'badDirectedEdges':bad[k],'AABB':[v.tolist()for v in B],
   'orientedVolumeDiagnosticM3':float(vol),'volumeIsMeaningfulOnlyIfWindingPasses':bad[k]==0})
summary={'status':'PASS' if not bad else 'HOLD ORIENTATION','exactPacketHash':hashlib.sha256(p.read_bytes()).hexdigest(),'exactUploadedPlanPositionHash':form['sha256']['position'],'newTriangleCount':len(tri),'undirectedTwiceEdges':len(ult),'sameDirectedPairs':sum(bad.values()),'components':len(components),'componentsWithDirectedFailure':len(bad),'examples':examples,'fullComponents':groups}
print(json.dumps(summary,indent=2))
if len(sys.argv)>2 and sys.argv[2]=='--require-pass' and bad:sys.exit(2)
