if not __debug__: raise RuntimeError('Run the checks without python -O.')
import numpy as np,json,sys,math
from pathlib import Path
from scipy.spatial import cKDTree,ConvexHull
d=Path(sys.argv[1]);f=d/'generated';f.mkdir(parents=True,exist_ok=True);r=np.load(d/'fit.npz')['rows'];p=np.load(d/'candidate.npz')['points'];o=np.array(json.loads((d/'landmark.json').read_text())['centerNative'])
# 2020 native metres to game east/south offsets from the released museum using four signed CRS transforms.
from pyproj import Transformer
tr=Transformer.from_crs(2961,4326,always_xy=True);lom,lam=tr.transform(*o);rad=math.pi/180;phi=46.5*rad;earth=6378137.;t=1-6.69437999014e-3*math.sin(phi)**2;mx=earth*rad*math.cos(phi)/math.sqrt(t);my=earth*(1-6.69437999014e-3)*rad/t**1.5
def game(xy):
 lon,lat=tr.transform(*(xy+o).T);return np.stack([(lon-lom)*mx,(lam-lat)*my],1)
# Every foliage point is a real historic class1 echo strictly inside the frozen cluster's local support neighbourhood. Never consume held points to place a leaf.
ds,ix=cKDTree(p[:,:2]).query(r[:,:2]); h=r[:,6]
elig=(r[:,3]==1)&(r[:,7]<4)&(ds<.97)&(np.linalg.norm(r[:,:2],axis=1)>4.5)&(h>=2.65)&(h<=11.3)
rr=r[elig];xyz=np.c_[game(rr[:,:2]),rr[:,6]];gk=np.floor(xyz/[.72,.72,.72]).astype(int)
# one observed echo nearest local component median per voxel; no synthetic max extrapolation.
centers=[]
for k in sorted({tuple(key)for key in gk}):
 part=xyz[(gk==k).all(1)];m=np.median(part,0);sel=part[np.argmin(np.sum((part-m)**2,1))];centers.append(sel)
nodes=np.array(centers);dist=np.full(len(nodes),1e12);chosen=[]
for j in range(min(222,len(nodes))):
 i=int(np.argmax(nodes[:,2])) if j==0 else int(np.argmax(dist))
 chosen.append(i);dist=np.minimum(dist,np.sum((nodes-nodes[i])**2,axis=1));dist[chosen]=-1.
records=nodes[chosen];r0=game(np.array([[5.55,-3.45],[11.65,.50]]))
# Individual tuft bases drawn below a locally witnessed roof-of-foliage plane.
tree=cKDTree(xyz[:,:2]);caps=[]
for q in records:
 local=xyz[tree.query_ball_point(q[:2],1.5),2];caps.append(max(q[2],float(np.quantile(local,.94)))+.14)
records=np.c_[records,caps]
def enc(a):return json.dumps(np.rint(a*100).astype(int).tolist(),separators=(',',':'))
(f/'samples.generated.ts').write_text('/** Original 2020 CanElevation, site-relative cm: game east, south, height above local ground. Longest-spacing prefix preserves the envelope at lower LOD. No survey claim for stems. */\nexport const CROWN_ECHO_CM:'+ 'readonly (readonly [number,number,number,number])[]='+enc(records)+';\nexport const CROWN_SUPPORT_CM:readonly (readonly [number,number])[]='+enc(r0)+';\n')
print(len(rr),'author echoes,',len(nodes),'submetre occupied cells;',len(records),'spatial supports, longest-spacing prefix; H',records[:,2].min(),records[:,2].max(),'bases',r0)
