from hashlib import sha256
from pathlib import Path
from collections import defaultdict,Counter
import numpy as np
from scipy.spatial import cKDTree
import json
h=lambda b:sha256(b).hexdigest()
f=Path('ADAPTIVE-BLEND-ROAD.json').read_bytes()
d=json.loads(f)
raw=np.array(d['vertices']);q=np.array(raw,dtype=np.float32).reshape(-1,3,6)
bits=q[:,:,:3].view(np.uint32)
f32xyz=np.array(q[:,:,:3],dtype=np.float64)
for i in range(len(f32xyz)):
 s=f32xyz[i];v=np.cross(s[1]-s[0],s[2]-s[0]);assert v[1]>0
edges=defaultdict(list);xyz={}
for k in range(len(bits)):
 for i in range(3):
  j=(i+1)%3;a,b=tuple(int(x)for x in bits[k,i]),tuple(int(x)for x in bits[k,j])
  assert a!=b;edges[tuple(sorted((a,b)))].append((k,a,b))
  xyz[a]=f32xyz[k,i];xyz[b]=f32xyz[k,j]
rim=[]
for value in edges.values():
 if len(value)==2:
  (_,a,b),(_,x,y)=value;assert (a,b)==(y,x)
 elif len(value)==1:rim.append(value[0])
 else:raise ValueError('nonmanifold on actual Float32 road skin')
walk=Counter([x for _,a,b in rim for x in (a,b)])
assert set(walk.values())=={2}
for a,b in cKDTree(raw[:,[0,2]]).query_pairs(1e-8):
 assert np.array_equal(raw[a].astype(np.float32),raw[b].astype(np.float32)),'same road station and cross point gave different native words'
old=np.array(json.load(open('DETACHED-CONTEXT.json'))['road']['vertices']).reshape(-1,3,6)
def slope(v):
 a,x,y=v[:,:3]
 g=np.linalg.solve(np.stack(((x-a)[[0,2]],(y-a)[[0,2]])),np.array([x[1]-a[1],y[1]-a[1]]))
 return g
tol=1e-5; boundaries=[]
for k,a,b in rim:
 x,y=xyz[a],xyz[b]
 if x[2] not in (-39,35)or x[2]!=y[2]:continue
 g=slope(q[k].astype(float));r=old[d['parts'][k]['commonRoadFace']]
 s=slope(r)
 boundaries.append({'terminalZ':x[2],'normalPlaneGradientErrorMPerM':float(np.max(np.abs(g-s)))})
assert len(boundaries)>0 and set(j['terminalZ']for j in boundaries)=={-39,35}
print(json.dumps({'scope':'Physical typed road skirt-free mesh continuity only. Numerical gradients of actual fitted surface, not real grade.',
 'sourceSHA256':h(f),'emittedTriangles':len(q),'uniqueXYZ':len(xyz),'reversedSharedEdges':len(edges)-len(rim),'rimSegments':len(rim),
 'terminalRimSegments':len(boundaries),'maxTerminalBakedGradientJumpVsOriginalMPerM':max(x['normalPlaneGradientErrorMPerM']for x in boundaries),
 'boundaryRows':boundaries},indent=2))
