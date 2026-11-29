if not __debug__: raise RuntimeError('Run the checks without python -O.')
from pathlib import Path
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
import numpy as np,json,sys
d=Path(sys.argv[1]);a=np.load(d/'fit.npz')['rows'];org=np.load(d/'fit.npz')['origin'];x=a[:,0];y=a[:,1];dist=np.hypot(x,y)
hi=(a[:,4]==1)&(a[:,3]==1)&(a[:,6]>=4)&(a[:,7]<4)&(dist>4.26);p=a[hi];edge=cKDTree(p[:,:2]).query_pairs(2.1,output_type='ndarray')
n,lab=connected_components(csr_matrix((np.ones(len(edge)),(edge[:,0],edge[:,1])),shape=(len(p),len(p))),directed=False)
candidates=[]
for i in range(n):
 z=p[lab==i];xy=z[:,:2];cen=np.median(xy,axis=0);cum=np.linalg.norm(xy,axis=1)
 if len(z)<10:continue
 print(i,len(z),'median',np.round(cen,2),'ranges',np.round(np.r_[xy.min(0),xy.max(0)],2),'AGL',np.round(np.percentile(z[:,6],[10,50,90,99,100]),1),'overflow20',sum(cum>20),'multi',sum(z[:,5]>1),'extreme highsingle',np.percentile(z[z[:,5]==1,6],95)if np.any(z[:,5]==1)else None)
 # longest run of near-level arrivals in any metre-thick band
 h=np.sort(z[:,6]);j=np.searchsorted(h,h+1,side='right');sc=np.max(j-np.arange(len(h)))/len(h);print('max 1m band',round(sc,3))
 if 3.8<cen[0]<15 and abs(cen[1])<15:
  candidates.append((z,sc))
assert len(candidates)==1, 'ambiguous or missing east-side component'
z,sc=candidates[0]; assert len(z)>250 and sc<.65 and len(set(z[z[:,5]>1,8]))>=35 and np.ptp(z[:,6])>4
np.savez_compressed(d/'candidate.npz',points=z)
