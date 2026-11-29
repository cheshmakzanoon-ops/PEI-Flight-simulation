if not __debug__: raise RuntimeError('Run the checks without python -O.')
from pathlib import Path
import numpy as np,sys,json,hashlib
from scipy.spatial import cKDTree
from laspy import CopcReader
from laspy.copc import Bounds
d,fn=map(Path,sys.argv[1:3]);assert hashlib.sha256(fn.read_bytes()).hexdigest()=='6842dcb903220f83791a1221fb89bbf91505ef9ad9d589f3afff3785c17dd772'
a=np.array(json.loads((d/'landmark.json').read_text())['centerNative']);b=np.array([31.,31.])
with CopcReader.open(fn)as r:p=r.query(Bounds(a-b,a+b))
valid=~np.asarray(p.withheld,dtype=bool)&~np.asarray(p.synthetic,dtype=bool)&~np.isin(p.classification,[7,18]);xyz=np.c_[p.x,p.y,p.z];cls=np.array(p.classification);g=xyz[valid&(cls==2)];gd,ix=cKDTree(g[:,:2]).query(xyz[:,:2],k=4);w=1/np.maximum(gd,.02);eta=xyz[:,2]-(g[ix,2]*w).sum(1)/w.sum(1)
q=np.c_[xyz[:,:2]-a,xyz[:,2],cls,p.return_number,p.number_of_returns,eta,gd.max(1),p.gps_time];key=np.floor(xyz[:,:2]).astype('int64');author=(key[:,0]+2*key[:,1])%5<3
for label,ind in [('fit',author),('held',~author)]:
 np.savez_compressed(d/(label+'.npz'),rows=q[valid&ind],origin=a)
print('Author/held 1m first-return spatial cells written; common ground model, not an all-pulse split.')
