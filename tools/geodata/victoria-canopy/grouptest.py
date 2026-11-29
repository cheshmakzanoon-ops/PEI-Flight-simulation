if not __debug__: raise RuntimeError('Run the checks without python -O.')
from pathlib import Path
import json,sys,hashlib,numpy as np
from scipy.spatial import cKDTree
d=Path(sys.argv[1]);raw=(d/'groupseal.json').read_bytes();assert hashlib.sha256(raw).hexdigest()=='76d118770fc4649ca91b1a17f90076a28429d0dbcf9bea462aceccd71f789e9a';S=json.loads(raw);p=np.load(d/'held.npz')['rows'];o=np.array(S['nativeOrigin']);points=np.array(S['hull']);edges=np.roll(points,-1,axis=0)-points;x=p[:,:2];ds=[];inside=np.ones(len(p),bool)
for a,e in zip(points,edges):
 q=x-a;inside&=e[0]*q[:,1]-e[1]*q[:,0]>=-1e-8;t=np.clip((q@e)/(e@e),0,1);ds.append(np.linalg.norm(q-t[:,None]*e,axis=1))
dist=np.where(inside,0,np.min(ds,axis=0));r=np.linalg.norm(x,axis=1)
high=(p[:,4]==1)&(p[:,6]>=4)&(p[:,7]<4);eligible=(dist<=2.1)&(r>4.26);hood=p[high&eligible&(p[:,3]==1)];veto6=np.sum(eligible&(p[:,3]==6));near=p[high&(dist>2.1)&(dist<4)&(r>4.26)]
k=np.floor(hood[:,:2]+o).astype(int);keys=np.unique(k,axis=0);m={tuple(row[:2]):row[2]for row in S['values']};meas=np.array(S['measuredCells']);T=cKDTree(meas);stats=[];missing=[];mx=[]
for c in keys:
 q=hood[(k==c).all(1),6];h=float(np.max(q));
 if h<S['threshold']:continue
 dist0,ix=T.query(c,k=1);mx.append(float(dist0));pred=m.get(tuple(c));
 if pred is None:missing.append(c.tolist());stats.append(100.)
 else:stats.append(abs(h-pred))
ap=np.percentile(stats,[50,75,90,95,100]);sv=dict(n=len(hood),multi=int((hood[:,5]>1).sum()),nHeldCells=len(keys),nUpper=len(stats),veto=int(veto6),unattributedFringePts=len(near),fringeAnglesAndAGL=np.round(near[:,:7],4).tolist(),err=ap.tolist(),nWithin=sum(a<=1.5 for a in mx),missing=missing)
print({k:v for k,v in sv.items()if k!='fringeAnglesAndAGL'});print('fringe x,y,eta',np.round(near[:,[0,1,6]],1)[:15]);(d/'group-held.json').write_text(json.dumps(sv,indent=1)+'\n')

# Every held high in the wider query, not just a selected annulus: flood the graph from the candidate.
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
wide=p[high&(p[:,3]==1)&(r>4.26)];wid=np.flatnonzero(high&(p[:,3]==1)&(r>4.26))
ii=cKDTree(wide[:,:2]).query_pairs(2.1,output_type='ndarray');_,labels=connected_components(coo_matrix((np.ones(len(ii)),(ii[:,0],ii[:,1])),shape=(len(wide),len(wide))),directed=False)
seeds=set(labels[dist[wid]<=2.1]);reach=np.isin(labels,list(seeds));outer=float(np.max(dist[wid[reach]],initial=0));sv['largestHeldExtensionOutsideHullM']=outer
assert len(hood)>0 and int((hood[:,5]>1).sum())>=35 and not veto6 and not missing and outer<=4 and len(near)==0 and sum(a<=1.5 for a in mx)/len(mx)>=.85 and ap[2]<=1.6
(d/'group-held.json').write_text(json.dumps(sv,indent=1)+'\n')
print('largest held connected extension beyond frozen hull (metres)',outer)

from pyproj import Transformer
author=np.load(d/'candidate.npz')['points']
transform=Transformer.from_crs(2961,4326,always_xy=True)
for name,arr in [('fit',author),('held',hood)]:
 coords=np.array(transform.transform(*(arr[:,:2]+o).T)).T
 (d/(name+'-geos.json')).write_text(json.dumps(coords.tolist())+'\n')
