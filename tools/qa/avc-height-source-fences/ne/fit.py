"""Fixed historic source roof fit after earlier coarse appraisal; no network/rendering."""
from pathlib import Path
import argparse,json,hashlib
from itertools import product
import numpy as np
from scipy.ndimage import maximum_filter
from scipy.optimize import least_squares
from osgeo import ogr,osr
p=argparse.ArgumentParser()
for z in ['intake','stock','out']:p.add_argument('--'+z,type=Path,required=True)
a=p.parse_args()
sha=lambda x:hashlib.sha256(x).hexdigest()
B=a.intake.joinpath('receipt.json').read_bytes();q=json.loads(B)['windows']['93'];meta=json.loads(B)['originMetadata']
S=a.stock.read_bytes();owner=next(o for o in json.loads(S)['rows'] if o['tile']=='q1200031' and o['row']==93)
assert sha(B)=='d519a337d165cef541726f654338c2227f6e38bd81d94faed06a99e45f441140'
assert sha(S)=='0f60a750c5cdc703e00d472ddac2c667dc08178dbc3939abf5b384e99cf2777b'
assert meta['srs']=='NAD83(CSRS) / Canada Atlas Lambert' and meta['datum']=='CGVD2013'
assert meta['wholeRasterGT']==[2000000.,1.,0.,500000.,0.,-1.]
assert q['stock']['footprint']==owner['footprint'] and len(owner['footprint'])==60
oldCap={p[1] for t in owner['triangles'] if t['role']==1 for p in t['p']}
assert oldCap=={45.13702392578125};oldCap=oldCap.pop()
raw=a.intake.joinpath(q['pairedBytes']).read_bytes();assert sha(raw)==q['pairedSha256']=='255319810a6281c4010560a78ae70ee25c2a8de87961fad9072c35045c166dc8'
H,W=q['shape'];assert [H,W]==[184,207]
Z,G=np.frombuffer(raw,'<f4').reshape(2,H,W).astype(float)
ring=np.array(q['lens']);indices=list(range(38,45));R=ring[indices];O=R.mean(axis=0)
unit=lambda x:x/np.linalg.norm(x)
U=unit(unit(ring[40]-ring[39])+unit(ring[41]-ring[42]))
V=np.array([-U[1],U[0]])
if V@(ring[41]-ring[40])<0:V=-V
frame=np.array([U,V]);F=(R-O)@frame.T;Old=(ring-O)@frame.T
def poly(o):
 p=ogr.Geometry(ogr.wkbPolygon);r=ogr.Geometry(ogr.wkbLinearRing)
 for x,y in np.vstack((o,o[0])):r.AddPoint_2D(float(x),float(y))
 p.AddGeometry(r);assert p.IsValid();return p
oldPlan=poly(Old);wing=poly(F);rest=oldPlan.Difference(wing)
# OGR binary exact Local F64 differ slightly at endpoint; no tolerance used to mark any sampled Z.
assert oldPlan.Intersection(wing).GetArea()>=wing.GetArea()-1e-8
assert rest.GetGeometryName()=='POLYGON' and rest.IsValid() and abs(rest.GetArea()+wing.GetArea()-oldPlan.GetArea())<1e-8
E,N=np.meshgrid(q['firstCell'][0]+np.arange(W),q['firstCell'][1]-np.arange(H))
UV=(np.stack((E,N),axis=-1)-O)@frame.T
X,Y=UV[...,0],UV[...,1];dist=np.full(X.shape,np.inf);inside=np.zeros(X.shape,bool)
for (a0,b0),(a1,b1) in zip(F,np.roll(F,-1,axis=0)):
 dx,dz=a1-a0,b1-b0;L=np.hypot(dx,dz);assert L>0
 if dz:inside^=((b0>Y)!=(b1>Y))&(X<(Y-b0)*dx/dz+a0)
 t=np.clip(((X-a0)*dx+(Y-b0)*dz)/L**2,0,1)
 dist=np.minimum(dist,np.hypot(X-a0-t*dx,Y-b0-t*dz))
area=inside&(dist>1.50)
valid=area&np.isfinite(Z)&np.isfinite(G)&(Z-G>=2.65)&(Z-G<=27)
heldGrid=(np.floor(E/5).astype(int)+2*np.floor(N/5).astype(int))%4==0
hold=valid&heldGrid;train=valid&~maximum_filter(heldGrid.astype(np.uint8),size=3,mode='nearest').astype(bool)
q0=float(np.median(Z[train]))
hyp=lambda v:np.where(np.abs(v)<=.8,.5*v*v,.8*(np.abs(v)-.4))
def stat(pred,mask):
 p=np.broadcast_to(pred,Z.shape);z=p[mask]-Z[mask]
 return {'n':int(len(z)),'p50_90_95_98_max':np.quantile(abs(z),[.5,.9,.95,.98,1]).tolist(),
  'signedMedian':float(np.median(z))} if len(z) else {'n':0}
stock=stat(oldCap,hold);nh=int(hold.sum());nt=int(train.sum())
eligibleCoverage=valid.sum()>=1900 and valid.sum()>=.96*area.sum() and nh>=420 and nt>=850
seed=train&(Z>=q0+2.50)&(Z<=q0+7)
fit=None;sliceStats=None;ok=False
if eligibleCoverage and seed.sum()>=65:
 x,y,z=X[train],Y[train],Z[train];M=wing.Buffer(-2.5)
 u0,v0=np.quantile(np.column_stack([X[seed],Y[seed]]),.03,axis=0)
 u1,v1=np.quantile(np.column_stack([X[seed],Y[seed]]),.97,axis=0)
 boundaries=[np.round(v*2)*.5+np.arange(-2.,2.01,.5) for v in [u0,v0,u1,v1]]
 candidates=[]
 for l,b,r,t in product(*boundaries):
  A=(r-l)*(t-b)
  if not(5<=r-l and 5<=t-b and A<=.13*wing.GetArea()):continue
  m=(x>=l)&(x<=r)&(y>=b)&(y<=t)
  if m.sum()<65 or (~m).sum()<600:continue
  u=w=np.median(z[m]);v=np.median(z[~m])
  if not(3.3<=u-v<=6.4):continue
  loss=float(np.mean(hyp(np.where(m,u,v)-z)))
  corners=np.array([[l,b],[r,b],[r,t],[l,t]])
  if not M.Contains(poly(corners)):continue
  candidates.append((loss,(l,b,r,t),v,u,m,corners))
 # Lex order resolving lower equal-censored outcomes. Strictly fixed shortlist training only.
 if candidates:
  # Genuine broad drainage plane is lower-tier optional. Score exactly the 32
  # best median tests from training to avoid giant model search or held-driven changes.
  candidates.sort(key=lambda k:(k[0],k[1]))
  best=None
  for loss,cuts,q1,upper,m,corners in candidates[:32]:
   dx=x[~m];dy=y[~m];zz=z[~m]
   f=least_squares(lambda h:h[0]+h[1]*dx+h[2]*dy-zz,[q1,0,0],bounds=([25,-.016,-.016],[36,.016,.016]),loss='soft_l1',f_scale=.6)
   bottom=np.array([q1,0,0])
   medcost=np.mean(hyp(q1-zz))
   if f.success and np.hypot(*f.x[1:])<=.016 and medcost-np.mean(hyp(f.x[0]+f.x[1]*dx+f.x[2]*dy-zz))>=.015:
    bottom=f.x
   trial=float(np.mean(hyp(np.where(m,upper,bottom[0]+bottom[1]*x+bottom[2]*y)-z)))
   if best is None or (trial,cuts)<(best[0],best[1]):best=(trial,cuts,bottom,upper,corners)
  loss,(l,b,r,t),coef,upper,corners=best
  mask=(X>=l)&(X<=r)&(Y>=b)&(Y<=t)
  lo=coef[0]+coef[1]*X+coef[2]*Y;pred=np.where(mask,upper,lo)
  sides=[]
  for A,Q,c,(s,t) in [(X,Y,l,(b,t)),(X,Y,r,(b,t)),(Y,X,b,(l,r)),(Y,X,t,(l,r))]:
   near=(Q>=s)&(Q<=t)&(abs(A-c)<=2.75)
   sides.append([int((near&train&mask&(abs(Z-upper)<=.80)).sum()),int((near&train&~mask&(abs(Z-lo)<=.95)).sum())])
  sl=[stat(pred,mask&hold),stat(pred,~mask&hold)]
  score=stat(pred,hold)
  physicalLower=coef[0]+F@coef[1:];physicalRaised=upper-(coef[0]+corners@coef[1:])
  fit={'lowPlaneLocal':[float(v) for v in coef],'upperCap':float(upper),'upperRect':corners.tolist(),
       'boundaryMatchingTrainInOut':sides,'held':score,'heldByTier':sl,'trainCost':loss,
       'lowOuterExtent':[float(physicalLower.min()),float(physicalLower.max())],
       'raisedAboveLowExtent':[float(physicalRaised.min()),float(physicalRaised.max())]}
  q50,q90,q95=score['p50_90_95_98_max'][:3]
  ok=bool(eligibleCoverage and all(min(n)>=8 for n in sides) and q90<=1.24 and q95<=1.78 and abs(score['signedMedian'])<=.32
    and sl[0]['n']>=32 and sl[1]['n']>=350 and sl[0]['p50_90_95_98_max'][1]<=1 and sl[1]['p50_90_95_98_max'][1]<=1.22
    and stock['p50_90_95_98_max'][1]-q90>=9 and physicalLower.max()<=oldCap-12
    and physicalRaised.min()>=3.30 and physicalRaised.max()<=6.40)
ret={'scope':'Historical same-acquisition separately scoped AVC NE only; no implementation or present elevations claimed.',
 'id':'q1200031/93','rawSha':sha(raw),'enrolledReceipt':sha(B),'exactStockInput':sha(S),'fixedWing':indices,'fixedChord':[38,44],
 'planM2':wing.GetArea(),'sourceCoverage':bool(eligibleCoverage),'counts':{'allOriginalCenters':int(area.sum()),'valid':int(valid.sum()),'train':nt,'held':nh,'seed':int(seed.sum())},
 'oldCap':oldCap,'oldHeld':stock,'selectedTrainingFit':fit,'nativeAxisOrigin':O.tolist(),'nativeBasis':frame.tolist(),'planLocal':F.tolist(),
 'eligibleForDetachedWing':ok}
with a.out.open('x') as f:json.dump(ret,f,indent=2);f.write('\n')
print(json.dumps({k:ret[k] for k in ['planM2','sourceCoverage','counts','oldCap','oldHeld','selectedTrainingFit','eligibleForDetachedWing']},indent=2))
