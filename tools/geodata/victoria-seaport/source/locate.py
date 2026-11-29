from pathlib import Path
import sys,json,hashlib
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import label
from laspy import CopcReader
from laspy.copc import Bounds
p=Path(sys.argv[1]);src=p/'684000.copc.laz'
if hashlib.sha256(src.read_bytes()).hexdigest()!='6842dcb903220f83791a1221fb89bbf91505ef9ad9d589f3afff3785c17dd772':raise ValueError('different CanElevation source bytes')
o=np.array([462296.7738572542,5117952.200481983]);xyz=[];cls=[];gps=[];nr=[]
with CopcReader.open(p/'684000.copc.laz')as r:
 t=r.query(Bounds(o-19,o+19));valid=~np.asarray(t.withheld,dtype=bool)&~np.asarray(t.synthetic,dtype=bool)&~np.isin(t.classification,[7,18]);first=valid&(t.return_number==1);all=np.c_[t.x,t.y,t.z];g=all[valid&(t.classification==2)];x=all[first];c=np.asarray(t.classification)[first];num=np.asarray(t.number_of_returns)[first];time=np.asarray(t.gps_time)[first]
gd=cKDTree(g[:,:2]);ds,ix=gd.query(x[:,:2],k=4);w=1/np.maximum(ds,.05);eta=x[:,2]-np.sum(g[ix,2]*w,1)/w.sum(1)
groups=np.array([hashlib.blake2s(i.tobytes(),digest_size=2,key=b'victoria-2020-range').digest()[0]%2 for i in time]);np.savez_compressed(p/'split.npz',author=np.c_[x,c,num,eta][groups==0],held=np.c_[x,c,num,eta][groups==1],ground=g,origin=o)
a=np.c_[x,c,num,eta][groups==0];dist=np.linalg.norm(a[:,:2]-o,axis=1);print('WGS/source center',o,'ground median',np.median(g[:,2]),'within 12m')
for k in np.unique(a[:,3]):
 m=(a[:,3]==k)&(dist<12); print(int(k),sum(m),np.percentile(a[m,5],[5,50,90,98,100]).round(2).tolist() if m.any() else None)
for z in (2.5,4,6,7.5,9):
 high=a[(a[:,5]>z)&(dist<17)];xy=np.floor(high[:,:2]-o+20).astype(int);mask=np.zeros((41,41),'?');mask[xy[:,0],xy[:,1]]=1;cir,n=label(mask,np.ones((3,3)));print('HEIGHT',z)
 for cid in range(1,n+1):
  rows=high[cir[xy[:,0],xy[:,1]]==cid];xs=rows[:,:2]-o
  if len(rows)>=3:print('count',len(rows),'center',np.median(xs,0).round(2),'range',np.round(np.r_[xs.min(0),xs.max(0)],2),'max',rows[:,5].max().round(2),'class6',int(np.sum(rows[:,3]==6)),'single',int(np.sum(rows[:,4]==1)))
