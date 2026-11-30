"""Footprint-only independent /64 capacity design; cannot read or accept any Z."""
import json,sys
from itertools import combinations
from hashlib import sha256
from pathlib import Path
import numpy as np
from osgeo import ogr
ogr.UseExceptions()
def sha(a):return sha256(a).hexdigest()
P=Path('PRELOCK.json').read_bytes()
assert sha(P)=='906712d4cc893d99ab31b6f04aeb58d5361836543649db4c8387526b979e7abb'
p=json.loads(P);B=p['allRoofSpans']['64']
x,y,W,H=p['cropXYWH'];o=p['tiffNativeGrid'];ring=np.array(B['oldPlanNative3979'])
r=ogr.Geometry(ogr.wkbLinearRing)
for E,N in np.r_[ring,ring[:1]]:r.AddPoint_2D(E,N)
Pg=ogr.Geometry(ogr.wkbPolygon);Pg.AddGeometry(r);g=Pg.Buffer(-1.25,24)
X,Y=np.meshgrid(o[0]+x+np.arange(W)+.5,o[3]-y-np.arange(H)-.5)
lo,hi,j,k=g.GetEnvelope()
safe=[]
for row,col in np.argwhere((X>lo)&(X<hi)&(Y>j)&(Y<k)):
 E,N=X[row,col],Y[row,col];point=ogr.Geometry(ogr.wkbPoint);point.AddPoint_2D(E,N)
 if g.Contains(point):safe.append((int(row),int(col)))
assert len(safe)==64
lin=np.asarray(safe);YX=tuple(lin.T);native=np.c_[X[YX],Y[YX]]
blocks,blkMap=np.unique((native//2).astype(int),axis=0,return_inverse=True)
assert len(blocks)==22
asBits=lambda ids:sum(1<<int(j)for j in ids)
get=lambda x:np.flatnonzero(x)
rb=[asBits(get(blkMap==j)) for j in range(len(blocks))]
gaps=[asBits(get((np.max(abs(lin[:,None]-lin[blkMap==j]),axis=2)<=1).any(axis=1))) for j in range(len(blocks))]
full=(1<<len(safe))-1
side=[]
# Geometry-only cross-axis tilt and center candidates; one epoch designed
# before any elevation. Extents fixed independently of author/hold values.
axis=[(a,np.array([np.cos(np.deg2rad(a)),np.sin(np.deg2rad(a))]))for a in B['ownerAxisNormalDegrees']]
center=np.asarray(B['nativeCenter'])
metrics=p['metrics']['modeledInteriorOnly'];k=metrics['heldSideSeparationM']
for a,A in axis:
 s=(native-center)@A;t=(ring-center)@A
 for f in [.36,.43,.5,.57,.64]:
  m=t.min()+f*np.ptp(t);L=asBits(get(s<m-k));R=asBits(get(s>m+k))
  if min(L.bit_count(),R.bit_count())>=metrics['minHeldSide']+metrics['minTrainSide']:
   side.append((a,f,float(m),L,R))
seen=0
best=None
for cb in combinations(range(len(blocks)),6):
 H=T=0
 for j in cb:H|=rb[j];T|=gaps[j]
 h=H.bit_count()
 if h<metrics['minimumHeld']:continue
 T=full^T;t=T.bit_count()
 if t<metrics['minimumTrain']:continue
 seen+=1;support=[]
 for a,f,r,L,R in side:
  R2=R&H;L2=L&H
  if min((T&L).bit_count(),(T&R).bit_count())<metrics['minTrainSide']:continue
  if min(L2.bit_count(),R2.bit_count())<metrics['minHeldSide']:continue
  if min(sum(bool(L2&rb[j])for j in cb),sum(bool(R2&rb[j])for j in cb))<metrics['minimumPerSideHeldBlockCount']:continue
  support.append((a,f,r))
 # Choose the widest geometry-tested family (multiple axes, then stencil
 # choices), enough author and hold support, then lex exact block order.
 score=(len({a for a,*_ in support}),len(support),min(t,h*1.5),t+h,-abs(t/h-1.5))
 if best is None or score>best[0]:best=(score,cb,H,T,support)
assert best and best[0][0]>0
score,c,H,T,support=best
get_xy=lambda m:[v for k,v in enumerate(safe)if m>>k&1]
print(json.dumps({
 'case':64,'predecessorPrelockSHA256':sha(P),'strictCohortHoldsRemain':[64,206,59,5],
 'scope':'Distinct geometry-only /64 reserve. Same 1.25m plan reserve, 1m Chebyshev moat, same numerical/visual fit gates; no model for other three.',
 'safeCount':len(safe),'rawHeightsLoaded':False,'possibleCompleteBlocks':len(blocks),'eligibleGeometryPartitions':seen,
 'daysIndependent':False,'heldTileBlocks':[list(map(int,blocks[j]))for j in c], 'counts':[T.bit_count(),H.bit_count()],
 'axisCenterCandidatesBeforePhysicalCapacity':len(side), 'geometryCapacityScore':list(score),
 'availableModelsAfterBeforeHeightGeometry':[[a,f,r]for a,f,r in support],
 'train':get_xy(T),'held':get_xy(H),
 'selection':'Enumerate all 6×2m held-block sets. Require unchanged train/held counts and Chebyshev exclusion. Maximize number of different feasible fixed source axes, then full axis/center combinations, balanced count, total count, ratio and lexicographically first block set.',
 'withheldRule':'No association or permit outside /64. Before reading held DSM/DTM seal model once using sign-correct author-only cases; no alternate selection after.',
},indent=2))
