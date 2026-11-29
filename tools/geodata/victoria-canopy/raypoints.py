if not __debug__: raise RuntimeError('Run the checks without python -O.')
from pathlib import Path
from scipy.spatial import cKDTree
from pyproj import Transformer
import math,json,numpy as np,sys
p=Path(sys.argv[1]);j=json.loads((p/'groupseal.json').read_text());org=np.array(j['nativeOrigin'])
phase=sys.argv[2]
if phase=='fit':
 q=np.load(p/'candidate.npz')['points']
else:
 assert phase=='held';rows=np.load(p/'held.npz')['rows'];r=rows[:,:2];hull=np.array(j['hull']);inside=np.ones(len(r),'?');ds=[]
 for a,e in zip(hull,np.roll(hull,-1,axis=0)-hull):
  d=r-a;inside&=e[0]*d[:,1]-e[1]*d[:,0]>=-1.e-8;t=np.clip((d@e)/(e@e),0,1);ds.append(np.linalg.norm(d-t[:,None]*e,axis=1))
 ds=np.where(inside,0,np.min(ds,axis=0))
 q=rows[(ds<=2.1)&(np.linalg.norm(r,axis=1)>4.26)&(rows[:,4]==1)&(rows[:,3]==1)&(rows[:,6]>=4)&(rows[:,7]<4)]
key=np.floor(q[:,:2]+org).astype(int);uc=np.unique(key,axis=0);out=[];tr=Transformer.from_crs(2961,4326,always_xy=True);l0,b0=tr.transform(*org)
rad=np.pi/180;t=1-6.69437999014e-3*math.sin(46.5*rad)**2;mX=6378137*rad*math.cos(46.5*rad)/math.sqrt(t);mZ=6378137*(1-6.69437999014e-3)*rad/t**1.5
for k in uc:
 a=q[(key==k).all(1)];i=int(np.argmax(a[:,6]));r=a[i];h=r[6]
 if h<j['threshold']:continue
 lon,lat=tr.transform(*(r[:2]+org));x=(lon-l0)*mX;z=(b0-lat)*mZ;out.append([x,z,h])
(p/(phase+'-rays.json')).write_text(json.dumps(out)+'\n')
