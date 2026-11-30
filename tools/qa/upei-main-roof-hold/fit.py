"""Prospectively gated geometry evaluation of signed SDU /100 only. Local input."""
from pathlib import Path
import argparse,hashlib,json,math
import numpy as np
from scipy.optimize import least_squares
from osgeo import ogr
a=argparse.ArgumentParser()
for k in ['enrolled','stock','out']:a.add_argument('--'+k,type=Path,required=True)
a=a.parse_args()
H=lambda b:hashlib.sha256(b).hexdigest()
M=1.5
receipt=a.enrolled.joinpath('receipt.json').read_bytes()
S=a.stock.read_bytes()
assert H(receipt)=='d519a337d165cef541726f654338c2227f6e38bd81d94faed06a99e45f441140'
assert H(S)=='0f60a750c5cdc703e00d472ddac2c667dc08178dbc3939abf5b384e99cf2777b'
r=json.loads(receipt);m=r['originMetadata'];q=r['windows']['100'];g=json.loads(S)
stock=next(x for x in g['rows'] if x['tile']=='q1200031' and x['row']==100)
assert m['datum']=='CGVD2013' and m['srs']=='NAD83(CSRS) / Canada Atlas Lambert'
assert m['wholeRasterGT']==[2000000.,1.,0.,500000.,0.,-1.]
assert m['hashes']['wire']==g['stock']['q1200031']['wire']
assert q['stock']['footprint']==stock['footprint'] and len(stock['footprint'])==12
cap={p[1] for t in stock['triangles'] if t['role']==1 for p in t['p']};assert len(cap)==1
cap=cap.pop();assert cap==44.86000061035156
b=a.enrolled.joinpath(q['pairedBytes']).read_bytes();assert H(b)==q['pairedSha256']=='4d3c15fb4db0b6ea89449546947d1e1d7a563553c4216fbc65f01b9a2f8721ac'
R=np.array(q['lens'],float)
O=R.mean(axis=0)
unit=lambda x:x/np.linalg.norm(x)
V=unit(unit(R[0]-R[1])+unit(R[11]-R[10]));U=np.array([V[1],-V[0]])
if U.dot(R[11]-R[0])<0:U=-U
A=np.array([U,V]);P=(R-O)@A.T
assert P[0,0]<P[11,0] and P[1,0]<P[10,0]
h,w=q['shape'];assert [h,w]==[84,59]
Z,G=np.frombuffer(b,'<f4').reshape((2,h,w)).astype(float)
E,N=np.meshgrid(q['firstCell'][0]+np.arange(w),q['firstCell'][1]-np.arange(h))
W=np.stack((E,N),axis=-1)
dist=np.full(Z.shape,np.inf);inside=np.zeros(Z.shape,bool)
for f,h in zip(R,np.roll(R,-1,axis=0)):
 dx,dy=h-f; l=np.hypot(dx,dy)
 if dy:inside^=((f[1]>N)!=(h[1]>N))&(E<(N-f[1])*dx/dy+f[0])
 s=np.clip(((E-f[0])*dx+(N-f[1])*dy)/l**2,0,1);dist=np.minimum(dist,np.hypot(E-f[0]-s*dx,N-f[1]-s*dy))
elev=Z-G;elig=inside&(dist>M)&np.isfinite(Z)&np.isfinite(G)&(elev>=2.65)&(elev<=32)
assert int(elig.sum())>=600
HOLD=(np.floor(E/3).astype(int)+2*np.floor(N/3).astype(int))%4==2
# q XZ in explicit local building axes.
xz=(W[elig]-O)@A.T
x,y=xz.T
z=Z[elig];t=~HOLD[elig];hold=~t
assert hold.sum()>=150
threshold_js=lambda x:[float(v) for v in x]
def errors(pred,indices):
 vals=np.abs(pred[indices]-z[indices])
 return {'n':int(vals.size),'abs50_90_95_max':threshold_js(np.quantile(vals,[.5,.9,.95,1])),
  'signedMedian':float(np.median(pred[indices]-z[indices]))}
def stats(ix):
 return {'n':int(ix.sum()),'DSM_05_50_95':threshold_js(np.quantile(z[ix],[.05,.50,.95])),
  'old':errors(np.full(len(z),cap),ix&hold) if np.any(ix&hold) else None}
def lineUV(a,b,s):return a[0]+(b[0]-a[0])*((s-a[1])/(b[1]-a[1]))
def vBreak(a,b,u):return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0])
L=lineUV(P[0],P[1],y);Rr=lineUV(P[11],P[10],y)
Dleft=x-L;Dright=Rr-x;D=np.minimum(Dleft,Dright)
long=(y-vBreak(P[1],P[10],x)>M)&(D>0)
assert long.sum()>75 and (long&hold).sum()>=20
left=Dleft<Dright
centre=np.mean(y[long]);v=y-centre
h0=float(np.median(z[long&t]))
Alo=long&t
stage=[]
def regress(kind,p0,pmin,pmax,predict):
 q=least_squares(lambda p:predict(p)[Alo]-z[Alo],p0,bounds=(pmin,pmax),loss='soft_l1',f_scale=.4,
  max_nfev=450,ftol=1e-10,xtol=1e-10,gtol=1e-10)
 assert q.success and np.all(np.isfinite(q.x))
 n=predict(q.x)
 stage.append({'name':kind,'parameters':threshold_js(q.x),'trainingObjective':float(q.cost),'held':errors(n,long&hold)})
 return q.x
flat=regress('flat Arm',[h0,0],[35,-.035],[48,.035],lambda p:p[0]+p[1]*v)
gable=regress('single Arm',[h0-1,0,.20],[32,-.035,.02],[48,.035,1.5],lambda p:p[0]+p[1]*v+p[2]*D)
# Positive guaranteed lower/upper slope contrast: steep = shallow + extra.
mansard=regress('two stage Arm',[h0-2,0,.18,.85,2.7],[31,-.035,0,.30,1.60],[48,.035,.65,2.55,4.40],
 lambda p:p[0]+p[1]*v+p[2]*D+p[3]*np.minimum(D,p[4]))
# Attest every side and profile; do not decide from a single sloped strip.
_,_,shallow,delta,k=mansard
arms=[]
for l in [left,~left]:
 for band in [D<k-.25,D>k+.25]:
  subset=long&l&band;arms.append([int((subset&t).sum()),int((subset&hold).sum())])
simple=min(stage[:2],key=lambda j:j['trainingObjective'])
mansardQual=(delta>=.30 and all(t0>=12 and h>=6 for t0,h in arms) and stage[-1]['held']['abs50_90_95_max'][1]<=1.15 and
 simple['held']['abs50_90_95_max'][1]-stage[-1]['held']['abs50_90_95_max'][1]>=.35)
def huber(r):
 r=np.abs(r);return np.where(r<=.8,.5*r*r,.8*(r-.4)).sum()
best=None
base=errors(np.full(len(z),cap),hold)
for axis,F in enumerate((x,y)):
 for K in np.arange(math.ceil((F.min()+1)*4),math.floor((F.max()-1)*4)+1)*.25:
  I=F<K
  if min((I&t).sum(),(~I&t).sum())<55:continue
  mu,nu=np.median(z[I&t]),np.median(z[~I&t])
  if not 2<=abs(mu-nu)<=7:continue
  pred=np.where(I,mu,nu)
  cert=float(huber(pred[t]-z[t]))
  if best is None or cert<best['training_loss']:
   best={'axis':axis,'localSplitM':float(K),'metres_above_CGVD2013':[float(mu),float(nu)],
    'training_loss':cert,'held':errors(pred,hold),'sides':[errors(pred,I&hold),errors(pred,~I&hold)],
    'stockSides':[errors(np.full(len(z),cap),I&hold),errors(np.full(len(z),cap),~I&hold)],
    'training_counts':[int((I&t).sum()),int((~I&t).sum())]}
def opoly(S):
 p=ogr.Geometry(ogr.wkbPolygon);l=ogr.Geometry(ogr.wkbLinearRing)
 for a,b in np.vstack((S,S[0])):l.AddPoint_2D(float(a),float(b))
 p.AddGeometry(l);return p
def ring(q):
 r=q.GetGeometryRef(0)
 return np.array([r.GetPoint_2D(i) for i in range(r.GetPointCount()-1)])
ramp=None;split=None
if best:
 hr=lambda g:g['abs50_90_95_max'][1]
 splitPass=(all(v['n']>=28 for v in best['sides']) and all(hr(v)<=1.35 for v in best['sides']) and hr(best['held'])<=1.20 and
 base['abs50_90_95_max'][1]-hr(best['held'])>=.75 and all(q['abs50_90_95_max'][0]<=p['abs50_90_95_max'][0]+.15
 for q,p in zip(best['sides'],best['stockSides'])))
 axis=best['axis'];k=best['localSplitM']
 cut0=np.array([[-120,-120],[k,-120],[k,120],[-120,120]]) if axis==0 else np.array([[-120,-120],[120,-120],[120,k],[-120,k]])
 mass=opoly(P);sub=[mass.Intersection(opoly(cut0)),mass.Difference(opoly(cut0))]
 assert mass.IsValid()
 one=all(g.GetGeometryName()=='POLYGON' and g.IsValid() and g.GetGeometryCount()==1 for g in sub)
 if one:
  joint=sub[0].Boundary().Intersection(sub[1].Boundary())
  def linear_part(j):
   if j.GetGeometryName()=='LINESTRING':return [j]
   if j.GetGeometryName() in ['MULTILINESTRING','GEOMETRYCOLLECTION']:return [g for h in range(j.GetGeometryCount()) for g in linear_part(j.GetGeometryRef(h))]
   return []
  e=linear_part(joint);areas=[v.GetArea() for v in sub]
  one=len(e)==1 and e[0].GetPointCount()==2 and e[0].Length()>2 and abs(sum(areas)-mass.GetArea())<1e-8 and sub[0].Intersection(sub[1]).GetArea()<1e-9
  if one:
   endpoints=[list(e[0].GetPoint_2D(i)) for i in range(2)];split={'ringsLocal':[ring(s).tolist() for s in sub],
    'jointLocal':endpoints,'planAreasM2':areas,'nativeParentAreaM2':mass.GetArea(),'jointLengthM':e[0].Length()}
 best['geometricConnected']=one
 best['closedPlanPrototypeEligible']=bool(one and splitPass)
 # Approximate original cell PSF / mixed slope near the fit is NOT an authoritative sub-pixel line.
 dist=np.abs((x,y)[axis]-k); near=dist<=2.0
 ramp={'within2mCenterCount':int(near.sum()),'notUsedToExcludeAnyMetrics':True}
report={'scope':'One-metre same-acquisition geometry candidate, old source roles, no image/current app/paving/facade.',
 'q':'q1200031/100','sourceReceipt':H(receipt),'stockRowSetHash':H(S),'raw100':H(b),
 'arm':{'coordinateOrigin3979':O.tolist(),'basisUV':A.tolist(),'originalRingLocal':P.tolist(),'allStrict':int(elig.sum()),'heldTotal':int(hold.sum()),
 'primary':stats(long),'otherAttached':stats(~long),'oldWholeHeld':base,'armModels':stage,
 'mansardBothSlopeZones_TrainHeld':arms,'mansardQualifies':bool(mansardQual)},
 'selectedWholeRoofTier':best,'tierTransitionProof':ramp,'conditionalUnion':split}
a.out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'arm':{k:v for k,v in report['arm'].items() if k not in ('originalRingLocal','coordinateOrigin3979','basisUV')},
 'tier':best,'union':None if not split else (split['planAreasM2'],split['jointLengthM'])},indent=2))
