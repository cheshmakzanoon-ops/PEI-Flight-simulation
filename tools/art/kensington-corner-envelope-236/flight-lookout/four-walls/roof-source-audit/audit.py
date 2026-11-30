"""Describe the locked author rejection and raw projection only, without held Z."""
from pathlib import Path
from collections import Counter
import sys,json,runpy
import numpy as np
from osgeo import osr
from roofing import H,sealed,load_exact,qualify,bal,case,n,coords,sample,fitmat,ring
C=Path(sys.argv[1])
raw=Path('native-complete/RECEIPT.json').read_bytes();b,ref=load_exact()
assert ref=='8a8a04f2bdac8d7810feb402866e59f0034455edd99b55004f97ffb0656bea70'
a=sealed('AUTHOR64.json','b98dc13f5bce76ed6dabf7dc04bd6b1a79571f332002567ec69a28dfd92146e7')
assert not a['readHeld'] and a['independentValidCandidateFits']==0
assert 'no matching two-sided' in a['status']
lock=sealed('model-lock.json','f5f85af1c0d8b5a874f4988dffb514465cd99e3e4be0ff6856ff2b9cdcda00f0')
m=n['metrics']['modeledInteriorOnly']
s=coords(bal['train']);d=sample(b,bal['train'])
assert qualify(d) and H(d.astype('<f4').tobytes())==a['sourceSelectedAuthorBytesSHA256']
fit=C/'tools/qa/roof-fit-pilot.py';assert H(fit.read_bytes())=='e50a53e57fd50a23e39cbd13bdebdc938f7dfc9ca26c24618fce877b6b53dc74'
robust=runpy.run_path(str(fit))['robust_fit']
bad=Counter();support=0
allAuthors=np.ones(len(s),bool)
for t,_,r in bal['availableModelsAfterBeforeHeightGeometry']:
 A,_,_=fitmat(s,t,r,None)
 if np.linalg.matrix_rank(A)!=4:
  bad['rank']+=1;continue
 u,_=robust(A,d[:,1],allAuthors)
 flags=[abs(u[1])>m['maxAxisSlope'],u[2]<m['minModelSlopeBoth'],u[3]<m['minModelSlopeBoth'],u[2]>m['maxModelSlopeBoth'],u[3]>m['maxModelSlopeBoth']]
 for v,tag in zip(flags,['axialSlope','leftLowSlope','rightLowSlope','leftHighSlope','rightHighSlope']):
  if v:bad[tag]+=1
 if any(flags):support+=1
assert support==34
cg=osr.SpatialReference();cg.ImportFromEPSG(3979);cg.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
w=osr.SpatialReference();w.ImportFromEPSG(4326);w.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tr=osr.CoordinateTransformation(cg,w)
s2=np.array([tr.TransformPoint(*t)[:2]for t in s])
X=(s2[:,0]+63.2)*76762.59317717304
Z=(46.5-s2[:,1])*111161.08375388647
p=n['oldPortCamera'];pv=np.array(p['projection']).reshape(4,4).T@np.array(p['inverse']).reshape(4,4).T
def project(Y):
 v=(pv@np.c_[X,Y,Z,np.ones(len(X))].T).T
 assert (v[:,3]>1).all()
 return (v[:,:2]/v[:,3,None]*[1,-1]+1)*[600,380]
screenOld=project(np.full(len(X),case['oldRoofY']))
screenRaw=project(d[:,1]);moved=np.linalg.norm(screenRaw-screenOld,axis=1)
def q(x):return [float(y)for y in np.quantile(x,[0,.1,.5,.9,1.])]
s=case['oldPlanNative3979'];mid=[float(x)for x in np.mean(s,axis=0)]
stock=[{'role':int(j),'flatOldY':c['oldRoofY'],'realRoofTypedRange':c['roof'],'portOriginalCapAreaUnoccludedPx2':c['oldCapProjectedAreaPx2'],
 'originalStrictCenters':c['counts']['strict'],'originalTrainGeometryCapacity':c['counts']['trainPreHeight'],
 'originalWithheldGeometryCapacity':c['counts']['heldPreHeight'],'status':'HOLD: all physically admissible hinge fits fail fixed author rules' if j=='64' else 'HOLD BEFORE Z: independent train+held capacity impossible'}
 for j,c in n['allRoofSpans'].items()]
print(json.dumps({'status':'HOLD all four; no shape or runtime change','preservedRoles':stock,'intakeSHA256':ref,
 'onlyAuthorRole':64,'validAuthorObservationCount':len(X),'bothSideAuthorHypothesesRejected':support,
 'rejectionReasonsOverlappingCounts':bad,'hypotheticalNoOcclusionOnePoseScaleOnly':{
  'originalEyeWasAuthenticHistoricPort':True,'scope':'Author raw height observations vs theoretical identical-XY old flat ray; not a shape, not triangles, not current optical proof.',
  'quantiles':[0,.1,.5,.9,1.],'signedRawMinusExactStockM':q(d[:,1]-case['oldRoofY']),'projectedEuclideanPx':q(moved)},
 'frozenIndependentCorrectedHoldNeverOpened':True,'noRenderer':True},indent=2))
