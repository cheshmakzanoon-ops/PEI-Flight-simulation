"""Offline AVC southwest wing fixed model comparison. No app/network IO."""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
from scipy.ndimage import maximum_filter
from osgeo import ogr
p=argparse.ArgumentParser()
for k in ('survey','stock','out'):p.add_argument('--'+k,type=Path,required=True)
a=p.parse_args()
sha=lambda x:hashlib.sha256(x).hexdigest()
r0=a.survey.joinpath('receipt.json').read_bytes();x0=a.stock.read_bytes()
assert sha(r0)=='d519a337d165cef541726f654338c2227f6e38bd81d94faed06a99e45f441140'
assert sha(x0)=='0f60a750c5cdc703e00d472ddac2c667dc08178dbc3939abf5b384e99cf2777b'
R=json.loads(r0);q=R['windows']['93'];M=R['originMetadata'];S=json.loads(x0)
assert M['datum']=='CGVD2013' and M['srs']=='NAD83(CSRS) / Canada Atlas Lambert'
assert M['wholeRasterGT']==[2000000.,1.,0.,500000.,0.,-1.]
assert M['hashes']['wire']==S['stock']['q1200031']['wire']
owner=next(q for q in S['rows'] if q['tile']=='q1200031' and q['row']==93)
assert owner['footprint']==q['stock']['footprint'] and len(owner['footprint'])==60
assert owner['first']==7647 and owner['stop']==8181
base={p[1] for t in owner['triangles'] if t['role']==1 for p in t['p']}
assert base=={45.13702392578125};base=base.pop()
b=a.survey.joinpath(q['pairedBytes']).read_bytes()
assert sha(b)==q['pairedSha256']=='255319810a6281c4010560a78ae70ee25c2a8de87961fad9072c35045c166dc8'
H,W=q['shape'];assert (H,W)==(184,207)
Z,G=np.frombuffer(b,'<f4').reshape(2,H,W).astype(float)
seq=[59,0,1,2,3,4,5,6]
full=np.array(q['lens'],float);R=full[seq]
O=(full[6]+full[59])*.5
U=full[59]-full[6];U/=np.linalg.norm(U)
N=np.array([U[1],-U[0]])
if N@(R.mean(0)-O)<0:N=-N
frame=np.array([U,N]);F=(R-O)@frame.T
def shape(x):
 g=ogr.Geometry(ogr.wkbPolygon);c=ogr.Geometry(ogr.wkbLinearRing)
 for u,v in np.vstack((x,x[0])):c.AddPoint_2D(float(u),float(v))
 g.AddGeometry(c);assert g.IsValid()
 return g
wing=shape(F);whole=shape((full-O)@frame.T)
assert abs(whole.Intersection(wing).GetArea()-wing.GetArea())<1e-7
E,N0=np.meshgrid(q['firstCell'][0]+np.arange(W),q['firstCell'][1]-np.arange(H))
X=np.stack((E,N0),axis=-1);plan=(X-O)@frame.T
A,B=plan[...,0],plan[...,1]
def fence(x,y,poly):
 inside=np.zeros_like(x,dtype=bool);dist=np.full_like(x,np.inf,dtype=float)
 for (a,b),(c,d) in zip(poly,np.roll(poly,-1,axis=0)):
  dx,dz=c-a,d-b;L=np.hypot(dx,dz);assert L>0
  if dz:inside^=((b>y)!=(d>y))&(x<(y-b)*dx/dz+a)
  t=np.clip(((x-a)*dx+(y-b)*dz)/L**2,0,1)
  dist=np.minimum(dist,np.hypot(x-a-t*dx,y-b-t*dz))
 return inside,dist
inside,dist=fence(A,B,F)
room=inside&(dist>1.5);raised=(Z-G)
trust=room&np.isfinite(Z)&np.isfinite(G)&(raised>=2.65)&(raised<=24)
holdGrid=(np.floor(E/4).astype(int)+2*np.floor(N0/4).astype(int))%4==1
train=trust&~maximum_filter(holdGrid.astype(np.uint8),size=3,mode='nearest').astype(bool)
hold=trust&holdGrid
errabs=lambda pred,s:np.abs(pred[s]-Z[s])
nT,nH=train.sum(),hold.sum()
fits=[]
def record(P,kind,extra):
 p=np.broadcast_to(P,Z.shape)
 def stats(mask):
  m=errabs(p,mask)
  if len(m)==0:return None
  return {'n':int(len(m)),'abs50_90_95_98_max':np.quantile(m,[.5,.90,.95,.98,1]).tolist(),
   'signedMedian':float(np.median(p[mask]-Z[mask]))}
 e=errabs(p,train)
 outcome={'kind':kind,'train':stats(train),'hold':stats(hold),
  'trainingHuberCost':float(np.mean(np.where(e<=.75,.5*e*e,.75*(e-.375)))),'fit':extra}
 fits.append(outcome);return outcome
baseline=record(base,'unchanged plain stock',{})
low=float(np.median(Z[train]))
start=record(low,'flat historical median',{'lowerSceneM':low})
h0=train&(Z>=low+1.35)&(Z<=low+4.4)
best=None;chosen=start;two=None
if h0.sum()>=40:
 f=np.column_stack((A[h0],B[h0]))
 p0,p1=(np.round(np.quantile(f,[.05,.95],axis=0)*2)/2).tolist()
 w1=shape(F).Buffer(-1.7)
 from itertools import product
 ranges=[x+np.arange(-1.5,1.51,.5) for x in [p0[0],p0[1],p1[0],p1[1]]]
 at=A[train];bt=B[train];zh=Z[train]
 for r in product(*ranges):
  l,d,h,t=r
  if h-l<4 or t-d<4:continue
  box=((at>=l)&(at<=h)&(bt>=d)&(bt<=t))
  if box.sum()<40 or (~box).sum()<130:continue
  high=float(np.median(zh[box]));lo=float(np.median(zh[~box]))
  if not 1.35<=high-lo<=4.4:continue
  e=np.abs(np.where(box,high,lo)-zh)
  v=float(np.mean(np.where(e<=.75,.5*e*e,.75*(e-.375))))
  if best is not None and v>=best[0]:continue
  corners=np.array([[l,d],[h,d],[h,t],[l,t]])
  if not w1.Contains(shape(corners)):continue
  best=(v,r,lo,high,corners)
 if best is not None:
  v,r,lo,high,rect=best;l,d,h,t=r
  mask=(A>=l)&(A<=h)&(B>=d)&(B<=t)
  pred=np.where(mask,high,lo)
  sides=[]
  for H0,S0,G0,K0 in [(A,B,l,(d,t)),(A,B,h,(d,t)),(B,A,d,(l,h)),(B,A,t,(l,h))]:
   around=(S0>=K0[0])&(S0<=K0[1])&(abs(H0-G0)<=2)
   hi=(train&mask&around&(np.abs(Z-high)<=.62)).sum()
   low2=(train&~mask&around&(np.abs(Z-lo)<=.62)).sum()
   sides.append([int(hi),int(low2)])
  two=record(pred,'single inner flat raised rectangle',{'lowerSceneM':lo,'upperSceneM':high,'localRect':rect.tolist(),
   'boundaryTrainingInOut':sides})
  def sub(which,level):
   z=np.abs(Z[which&hold]-level)
   return {'n':int(len(z)),'p90':float(np.quantile(z,.9)) if len(z) else None}
  two['heldSlices']=[sub(mask,high),sub(~mask,lo)]
  if start['trainingHuberCost']-two['trainingHuberCost']>=.12:chosen=two
acts=chosen['hold']['abs50_90_95_98_max']
sourceCoverage=nT>=240 and nH>=90 and int(trust.sum())>=380 and trust.sum()>=.97*room.sum()
shapeOK=chosen is not two or all(z['n']>=k and z['p90']<=.82 for z,k in zip(two['heldSlices'],[30,65])) and all(min(p)>=6 for p in two['fit']['boundaryTrainingInOut'])
ok=bool(sourceCoverage and shapeOK and acts[1]<=.92 and acts[2]<=1.75 and
 abs(chosen['hold']['signedMedian'])<=.23 and baseline['hold']['abs50_90_95_98_max'][1]-acts[1]>=5)
d={'scope':'Detached same-acquisition fixed wing support, non-image prospective; decline runtime/current roof precision.',
 'tile':'q1200031','ordinal':93,'raw':sha(b),'receipt':sha(r0),'stockSource':sha(x0),'wingOriginalIndices':seq,'wingNativeOrigin':O.tolist(),
 'wingBasis':frame.tolist(),'oldSignedWingProjectedPlanM2':wing.GetArea(),'oldStockCapSceneM':base,
 'cells':{'geometric':int(room.sum()),'valid':int(trust.sum()),'training':int(nT),'held':int(nH),'nearHeldTrainRemoved':int((trust&~holdGrid&~train).sum()),
           'trainingHighSeed':int(h0.sum())},
 'allModels':fits,'selected':chosen['kind'],'eligibleForDetachedShape':ok,'checks':{'coverage':bool(sourceCoverage),'individualGeometrySupport':bool(shapeOK)}}
with a.out.open('x') as f:json.dump(d,f,indent=2);f.write('\n')
print(json.dumps({k:d[k] for k in ['oldSignedWingProjectedPlanM2','cells','allModels','selected','eligibleForDetachedShape','checks']},indent=2))
