if not __debug__: raise RuntimeError('Run the checks without python -O.')
import numpy as np,json,sys,hashlib
from scipy.spatial import cKDTree,ConvexHull
from pathlib import Path
f=Path(sys.argv[1]);p=np.load(f/'candidate.npz')['points'];o=np.array(json.loads((f/'landmark.json').read_text())['centerNative']);cellkey=np.floor(p[:,:2]+o).astype(int);cells=np.unique(cellkey,axis=0)
hull=ConvexHull(p[:,:2]);selected=p[hull.vertices,:2];# Full declared square grid spans more than the observed cluster, get unfiltered values at every possible future held-cell center.
ct=np.mgrid[-4:29,-19:20].reshape(2,-1).T+np.floor(o)+.5;loc=ct-o;tree=cKDTree(p[:,:2]);models=[]
for cc,xy in zip(ct,loc):
 ids=tree.query_ball_point(xy,1.55)
 if not ids:continue
 v=p[ids,6];d=np.linalg.norm(p[ids,:2]-xy,axis=1);w=1/(.35+d);ord=np.argsort(v);v=v[ord];weights=np.cumsum(w[ord]);v80=v[np.searchsorted(weights,.80*weights[-1])];models.append([int(cc[0]),int(cc[1]),round(float(v80),4)])
info={'center':np.median(p[:,:2],0).tolist(),'hull':selected.tolist(),'threshold':float(np.quantile(p[:,6],2/3)),'measuredCells':cells.tolist(),'points':len(p),'multi':int(np.sum(p[:,5]>1)),'values':models,'nativeOrigin':o.tolist()}
(f/'groupseal.json').write_text(json.dumps(info,sort_keys=True,separators=(',',':'))+'\n');print('frozen',info['points'],info['multi'],len(cells),len(models),round(info['threshold'],3),hashlib.sha256((f/'groupseal.json').read_bytes()).hexdigest())
