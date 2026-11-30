"""Blind commitment on the unchanged source family; no held evaluation here."""
from hashlib import sha256
import runpy,sys,json
from pathlib import Path
import numpy as np
H=lambda q:sha256(q).hexdigest()
P='906712d4cc893d99ab31b6f04aeb58d5361836543649db4c8387526b979e7abb'
Q='d7a531e1ea7789b8dd4f87575b6c4d576f6a6904e2546a023b0266923c14f90f'
def sealed(p,h):
 raw=Path(p).read_bytes();assert H(raw)==h
 return json.loads(raw)
n=sealed('PRELOCK.json',P);bal=sealed('PRELOCK64.json',Q)
case=n['allRoofSpans']['64']
lm=Path('model-lock.json').read_bytes()
policy=json.loads(lm);assert policy['secondNoZPrelockSHA256']==Q
origin=n['tiffNativeGrid']
x,y,w,h=n['cropXYWH']
cx=np.array(case['nativeCenter']);ring=np.array(case['oldPlanNative3979'])
def coords(L):
 L=np.asarray(L,dtype=int);assert L.ndim==2 and L.shape[1]==2 and (L>=0).all()
 a,b=L.T
 return np.c_[origin[0]+x+b+.5,origin[3]-y-a-.5]
native=Path('native-complete')
def load_exact():
 q=(native/'RECEIPT.json').read_bytes();r=json.loads(q)
 assert r['prelock']==P and r['secondNoZPrelock']==Q and r['onlyPrimaryNativeBlocks']==[51873]
 bays={}
 for k in ('dtm','dsm'):
  z=r['data'][k]
  b=(native/z['rasterClipFile']).read_bytes()
  assert H(b)==z['contentSHA256'] and len(b)==4*w*h
  bays[k]=np.frombuffer(b,'<f4').reshape(h,w)
 return bays,H(q)
def sample(bays,q):
 a,b=np.asarray(q,int).T
 return np.array([bays[k][a,b]for k in ('dtm','dsm')],dtype='d').T
def qualify(V):
 return bool(np.isfinite(V).all() and not (V==-32767).any() and np.all((V[:,1]-V[:,0]>=n['nativeHAGValidM'][0])&(V[:,1]-V[:,0]<=n['nativeHAGValidM'][1])))
def fitmat(xys,a,r,slope):
 u=np.array([np.cos(np.deg2rad(a)),np.sin(np.deg2rad(a))])
 c=(xys-cx)@u-r
 t=(xys-cx)@np.array([-u[1],u[0]])
 D=np.c_[np.ones(len(xys)),t,-np.maximum(0,-c),-np.maximum(0,c)]
 return (D,c,t) if slope is None else D@slope
def run(C):
 f=C/'tools/qa/roof-fit-pilot.py';assert H(f.read_bytes())=='e50a53e57fd50a23e39cbd13bdebdc938f7dfc9ca26c24618fce877b6b53dc74'
 robust=runpy.run_path(str(f))['robust_fit']
 k=n['metrics']['modeledInteriorOnly']
 assert bal['counts']==[29,19] and set(map(tuple,bal['train'])).isdisjoint(map(tuple,bal['held']))
 bays,rc=load_exact()
 X=coords(bal['train']);d=sample(bays,bal['train']);out={'scope':'Single committed author result, actual native COG samples but not Survey of current property, no held heights opened.',
  'policySHA256':H(lm),'secondNoZPrelockSHA256':Q,'sourceReceiptSHA256':rc,'sourceSelectedAuthorBytesSHA256':H(d.astype('<f4').tobytes()),
  'authorCells':len(X),'allAuthorHeightSamplesValid':qualify(d),'readHeld':False,'role':64}
 if not out['allAuthorHeightSamplesValid']:
  out.update(status='HOLD: invalid source support, no pitch solver');return out
 Z=d[:,1];u=np.ones(len(X),bool)
 plane=np.c_[np.ones(len(X)),X-cx]
 planeC,planeCost=robust(plane,Z,u)
 flat=float(np.median(Z))
 out['comparators']={'oldY':case['oldRoofY'],'authorFlatY':flat,'authorPlane':planeC.tolist(),
  'medianAuthorAbsErrorM':[float(np.median(abs(Z-case['oldRoofY']))),float(np.median(abs(Z-flat))),planeCost]}
 out['authorMedianHAG']=float(np.median(Z-d[:,0]))
 out['authorNativeDSMRangeM']=[float(Z.min()),float(Z.max())]
 candidates=[]
 for a,f,c in bal['availableModelsAfterBeforeHeightGeometry']:
  D,Cross,Long=fitmat(X,a,c,None)
  if np.linalg.matrix_rank(D)!=4:continue
  cs,cost=robust(D,Z,u)
  if abs(cs[1])>k['maxAxisSlope'] or not all(k['minModelSlopeBoth']<=s<=k['maxModelSlopeBoth'] for s in cs[2:]):continue
  worst=float(np.quantile(abs(D@cs-Z),.9))
  candidates.append((cost,a,f,c,cs,worst))
 out['independentValidCandidateFits']=len(candidates)
 if not candidates:
  out.update(status='HOLD: no matching two-sided author slope among fixed physically eligible directions');return out
 cost,a,f,c,s,worst=min(candidates,key=lambda x:(x[0],x[1],x[2]))
 u=np.array([np.cos(np.deg2rad(a)),np.sin(np.deg2rad(a))])
 zz=ring-.0;extents=list(zz)
 # In case someone wants a full shell, the maximum separation of the
 # continuous hinge from the original planar wall eave is tested at the
 # entire ring extrema, not cherry-picked faces. This does NOT establish a junction.
 value=(zz-cx)@u-c
 for j in range(len(zz)):
  i=(j+1)%len(zz)
  if value[i]*value[j]<0:
   u0=value[j]/(value[j]-value[i]);extents.append(zz[j]+u0*(zz[i]-zz[j]))
 yy=fitmat(np.array(extents),a,c,s)
 out['authorOnlyNomination']={'axisDegrees':a,'centerFraction':f,'hingeMFromNativeCenter':c,'coefficientsM':s.tolist(),
  'medianAuthorAbsErrorM':cost,'p90AuthorAbsErrorM':worst,'predictedAnalyticOldPerimeterY_M':[float(yy.min()),float(yy.max())],
  'predictedWallTopLargestAbsModelGapM':float(max(abs(yy-case['oldRoofY'])))}
 out['status']='COMMITTED: held validation pending; no shape granted'
 return out
if __name__=='__main__':
 print(json.dumps(run(Path(sys.argv[1])),indent=2))
