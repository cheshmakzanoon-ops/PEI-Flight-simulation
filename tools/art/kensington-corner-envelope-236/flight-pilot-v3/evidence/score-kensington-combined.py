#!/usr/bin/env python3
"""Independent no-pad old/hero/lot projected support for one unchanged-camera V3 frame.
No render, new art or live eligibility. Support is not optically pure ownership."""
from pathlib import Path
import sys,json,gzip,hashlib,base64,collections,importlib.util
import numpy as np
W=Path(__file__).resolve().parent
h=lambda b:hashlib.sha256(b).hexdigest()
spec=importlib.util.spec_from_file_location('sat',W.parent/'score-236-pilot.py')
sat=importlib.util.module_from_spec(spec);spec.loader.exec_module(sat)
f=W/'EXACT-3-LOT-BUFFERS-V2.json'
assert h(f.read_bytes())=='a90ce77350f48a84a2f38edbfc65f9b228e2da637f5f4864e8834f5481a482ca'
lots=json.loads(f.read_bytes())
D,glb,O=map(Path,sys.argv[1:4])
source=(D/'old.position').read_bytes()
oldhero,M,hero,placement,hcounts=sat.shapes(D,glb)
assert h(source)==lots['source']['position']
oldP=np.frombuffer(source,'<f4').reshape(-1,3)
def P32(b):
 return np.frombuffer(base64.b64decode(b,validate=True),'<f4').reshape(-1,3)
def make(P,V,w,maxh):
 sat.W=w;sat.H=maxh
 def mark(steps):
  mask=np.zeros((maxh,w),dtype=bool)
  for C,A,K in steps:
   for t in sat.shaped(P,V,C,A,K):sat.raster(t,mask)
  return mask
 heroMask=mark([(M,oldhero,'stock'),(placement,hero,'model')])
 house={}
 for row,pos in zip(lots['roles'],[5901,5907,8718]):
  old=P32(row['oldP']);new=np.concatenate([P32(x)for x in row['authored']])
  assert len(old)==6 and len(new)==3*sum(row['tri']) and np.array_equal(old,oldP[pos:pos+6])
  house[f"{row['id']}:{row['side']}"]=mark([(lots['model'],old,'stock'),(lots['model'],new,'model')])
 houseMask=np.logical_or.reduce(list(house.values()))
 return {'hero':heroMask,'lots':houseMask,'all':heroMask|houseMask,'overlap':heroMask&houseMask,
   'heroExclusive':heroMask&~houseMask,'lotsExclusive':houseMask&~heroMask,
   'wall85Exclusive':(house['85:2']|house['85:3'])&~house['132:3']&~heroMask,
   'wall132Exclusive':house['132:3']&~(house['85:2']|house['85:3'])&~heroMask}
def summary(masks,d=None):
 r={}
 for k,m in masks.items():
  b={'projectedSupport':int(m.sum()),'bounds':sat.bbox(m)}
  if d is not None:
   z=d[m]
   b.update(changed=int(np.count_nonzero(z)),strong4=int(np.count_nonzero(z>=4)),strong16=int(np.count_nonzero(z>=16)))
  r[k]=b
 return r
a=(O/'receipt.json').read_bytes();rr=json.loads(a)
if len(sys.argv)>4:
 # Forecast ONLY from unchanged prior original recorded camera, not this comparison.
 w,y=map(int,sys.argv[4].split('x'))
 if 'actualPair'in rr:
  z=rr['actualPair']; cases=[(z['d'],z['projection'],z['inverse'])]
 else:
  cases=[(z['d'],z['matrix'][:16],z['matrix'][16:]) for z in rr['pairs']]
 print(json.dumps({'forecastOnly':True,'historicalReceiptSHA':h(a),'cases':[
  {'d':d,'raster':[w,y],'support':summary(make(P,V,w,y))}for d,P,V in cases
 ]},indent=2));sys.exit()
z=rr['actualPair'];P,V,eye=z['projection'],z['inverse'],z['position']
w,y=map(int,rr['raster'].split('x'))
assert z['view']==3 and 235<=z['d']<241
assert len(P)==len(V)==16 and len(eye)==3 and np.isfinite([*P,*V,*eye]).all()
assert np.max(abs(np.r_[eye,1.]@np.array(V).reshape(4,4)-[0,0,0,1]))<1e-7
def arm(name):
 q=z[name];fname=q['raw'];assert '/' not in fname
 assert q['format']==[8,8,8,8,24,4] and q['raster']==[w,y,w,y,1]
 b=gzip.decompress((O/fname).read_bytes())
 assert len(b)==w*y*4 and h(b)==q.get('sha256',q.get('rawSHA'))
 x=np.frombuffer(b,'u1').reshape(y,w,4)[::-1]
 if (O/(name+'.png')).exists() and 'pngSHA256'in q:
  from PIL import Image
  p=O/(name+'.png');assert h(p.read_bytes())==q['pngSHA256']
  assert np.array_equal(x,np.asarray(Image.open(p).convert('RGBA')))
 return x
orig,active,restored=[arm(k)for k in ['source','finish','restored']]
delta=np.max(np.abs(orig[:,:,:3].astype('i2')-active[:,:,:3]),axis=2)
masks=make(P,V,w,y)
dOutside=(delta>0)&~masks['all']
draws=[list(map(tuple,z[k]['trace']))for k in ['source','finish','restored']]
S=(0,4,0,28686);R=(1,4,28584,5123,0);L=(0,4,0,882)
C=collections.Counter
old,new,restore=map(C,draws)
need=C([R,L,*[(0,4,0,c)for c in hcounts]])
plus,minus=new-old,old-new
trace0=draws[0].copy();trace1=draws[1].copy()
def remove_for(cs,t):
 for a,n in cs.items():
  for _ in range(n):
   if a not in t:return False
   t.remove(a)
 return True
numeric_peer_order=remove_for(C([S]),trace0) and remove_for(need,trace1) and trace0==trace1
opaque=all(np.all(q[:,:,3]==255) for q in [orig,active,restored])
alpha=int(np.count_nonzero(orig[:,:,3]!=active[:,:,3]))
support=summary(masks,delta)
print(json.dumps({'receiptSHA':h(a),'referenceMathSHA':h((W.parent/'score-236-pilot.py').read_bytes()),
 'lotGeometrySHA':h(f.read_bytes()),'heroGLBSHA':h(glb.read_bytes()),
 'd':z['d'],'time':z['time'],'mounted':z['mounted'],'driverComplete':rr['complete'],
 'scope':'Native pixel replay over no-pad F64/F32 raster union, not proof of pure roles in regions with projected overlap.',
 'restoredExact':bool(np.array_equal(orig,restored) and draws[0]==draws[2]),
 'rgbaAlphaOpaqueAndSame':bool(opaque and alpha==0),'changedAlpha':alpha,
 'changesAgreeNumericFullOwnerSet':plus==need and minus==C([S]),
 'numericPeerSequenceUnchangedAfterRemovingExactTargetDraws':numeric_peer_order,
 'semanticNativeStockAndBothRolesBeforeRestore':rr.get('physicalAtReadback'),
 'numericDraws':{'deltaAdded':list(plus.items()),'deltaRemoved':list(minus.items()),
  'reportedCalls':[z[k]['nativeCalls'] for k in ['source','finish','restored']],
  'reportedTriangles':[z[k]['triangles'] for k in ['source','finish','restored']]},
 'allUnchangedOutsideExactClosedSupport':not bool(dOutside.any()),
 'changedOutsideSupport':int(dOutside.sum()),'outsideExamples':np.argwhere(dOutside)[:16].tolist(),
 'allChanged':int(np.count_nonzero(delta)),'scopeByRole':support,'changeBBox':sat.bbox(delta>0)},indent=2,allow_nan=False))
