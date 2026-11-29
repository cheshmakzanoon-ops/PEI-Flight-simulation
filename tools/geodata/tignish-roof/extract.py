"""Signed single-source packet partitioner; never prints raw heights of held cells."""
import sys,hashlib,json
from pathlib import Path
import numpy as np
import laspy
f,k=map(Path,sys.argv[1:3]);lock=json.loads((f/'LOCK.json').read_text());roster=json.loads((f/'roster.json').read_text())['rows'];fn=k/'tignish-native-lidar.copc.laz'
case=None
if (f/'case.json').is_file():
 from case_files import Collection
 case=Collection.read(f/'case.json',lock);fn=case.local_source(k)
assert hashlib.sha256(fn.read_bytes()).hexdigest()==lock['nativeCOPCSHA256']
blocks=[]
with laspy.open(fn) as las:
 assert las.header.point_count==(case.source_count if case else 10647230)
 if case:
  assert np.allclose([las.header.mins[:2],las.header.maxs[:2]],case.native_bounds,atol=1e-6,rtol=0)
  assert 'AUTHORITY["EPSG","2961"]' in next(v.string for v in las.header.vlrs if v.__class__.__name__=='WktCoordinateSystemVlr')
 for d in las.chunk_iterator(300000):
  g=(np.asarray(d.classification)==6)&(np.asarray(d.return_number)==1)&~np.asarray(d.synthetic,dtype=bool)&~np.asarray(d.withheld,dtype=bool)
  blocks.append(np.stack([np.asarray(t)[g]for t in(d.x,d.y,d.z,d.gps_time)],1))
data=np.concatenate(blocks);assert np.isfinite(data).all()
for cols in [slice(0,2),3]:
 _,inv,counts=np.unique(data[:,cols],return_inverse=True,return_counts=True,axis=0);mask=counts[inv.flatten()]==1
 if isinstance(cols,slice):good=mask
 else:good&=mask
data=data[good];X,Y,Z,_=data.T
def mask_dist(p,xy):
 x,y=xy.T;ins=np.zeros(len(x),bool);dist=np.full(len(x),np.inf)
 for (a,b),(c,d) in zip(p,np.roll(p,-1,axis=0)):
  dx=c-a;dy=d-b
  if dy!=0:ins^=((b>y)!=(d>y))&(x<a+(y-b)*dx/dy)
  l=dx*dx+dy*dy
  t=np.clip(((x-a)*dx+(y-b)*dy)/l,0,1) if l else 0
  dist=np.minimum(dist,np.hypot(x-a-t*dx,y-b-t*dy))
 return ins,dist
for side in ('author','sealed-check'):(f/side).mkdir(exist_ok=False)
head={}
for a in roster:
 rid=a['row'];p=np.array(a['nativePlan']);o=np.asarray(a['origin']);u=np.array(a['axis']);lo,hi=a['lo'],a['hi'];mi=p.min(0);ma=p.max(0);bbox=(X>=mi[0])&(X<=ma[0])&(Y>=mi[1])&(Y<=ma[1]);points=data[bbox,:3]
 if len(points):
  ins,dist=mask_dist(p,points[:,:2]);points=points[ins&(dist>=.4)]
 key=np.floor(points[:,:2]).astype('i4')
 uid,inv,cnt=np.unique(key,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel()
 inside,edge=mask_dist(p,uid+.5)
 choices=np.flatnonzero(inside&(edge>=1.16)&(cnt>=3));cells={0:[],1:[],2:[]};reviewPoints={1:[],2:[]};ids={0:[],1:[],2:[]}
 # Coordinates within a complete eligible metre box: project its four corners, never split a box.
 half=.5*np.abs(u).sum()
 bands=[(lo+(hi-lo)*z,lo+(hi-lo)*w) for z,w in [(0.17,.32),(.64,.79)]]
 for i in choices:
  x=(uid[i]+.5-o)@u; amin,amax=x-half,x+half
  cat=0;land=0
  if all(amax<s-1.25 or amin>e+1.25 for s,e in bands):cat=0;land=0 if amax<bands[0][0] else 1 if amax<bands[1][0] else 2
  elif amin>=bands[0][0] and amax<=bands[0][1]:cat=1
  elif amin>=bands[1][0] and amax<=bands[1][1]:cat=2
  else:continue
  b=points[inv==i];cells[cat].append([*b[:,:2].mean(0),np.median(b[:,2]),*uid[i],len(b),land])
  if cat:reviewPoints[cat].extend(b.tolist())
 for side in (0,1,2):
  d='author' if side==0 else 'sealed-check'
  suffix='' if not side else '-'+str(side);kw=dict(cells=np.asarray(cells[side],dtype='<f8').reshape(-1,7))
  if side:kw['points']=np.asarray(reviewPoints[side],dtype='<f8').reshape(-1,3)
  np.savez_compressed(f/d/(str(rid)+suffix+'.npz'),**kw)
 head[rid]=[len(cells[z]) for z in (0,1,2)]
(f/'spatial-counts.json').write_text(json.dumps(head,sort_keys=True,indent=1)+'\n')
print('signed input points / eligible nonduplicate building firsts / kept cells / training-capable roofs:',sum(len(b) for b in blocks),len(data),np.sum(list(head.values()),axis=0),sum(a[0]>=32 for a in head.values()),flush=True)
