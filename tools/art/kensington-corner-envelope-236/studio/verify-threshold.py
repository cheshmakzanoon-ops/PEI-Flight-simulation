"""Independently close the entire illustrative stone threshold over actual OLD N112 GPU P/E."""
import sys,json,hashlib,gzip
from pathlib import Path
import numpy as np
source,native=map(Path,sys.argv[1:3]); lock=json.loads(Path('THRESHOLD-LOCK.json').read_bytes())
HASH=lambda a:hashlib.sha256(a).hexdigest()
raw=(native/'receipt.json').read_bytes(); assert HASH(raw)==lock['oldFloorReceipt']
assert HASH(Path('dry/SIGNED-SIDE-CONTACT.json').read_bytes())==lock['independentSideContact']
T=json.loads(raw)
def get(capture,key):
 row=next(q for q in capture['assets'] if q['file']==key)
 b=(native/row['output']).read_bytes()
 if row.get('archiveEncoding')=='gzip':
  assert HASH(b)==row['archiveSHA256'];b=gzip.decompress(b)
 assert HASH(b)==row['sha256'];return b,row['sha256']
P=(source/'old/native.position').read_bytes(); assert HASH(P)=='c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf'
old=np.frombuffer(P,'<f4').reshape(-1,3).astype('f8')
idx=15333+8*6; y0=old[[15333+6*k for k in range(10)],1].min()
x0,x1=lock['padStationM']; z0,z1=0,lock['outsetM']
assert x0<=lock['openingStationM']-lock['openingWidthM']*.5-.071+1e-12
assert x1>=lock['openingStationM']+lock['openingWidthM']*.5+.060-1e-12
assert lock['newSillM']+1.80<lock['unchangedHeadM']
edge=[]
for cut,d in T['nativeCuts'].items():
 g=next(q for q in d['nativeOwners'] if q['owner']=='ground:10-12')
 a=next(q for q in d['nativeOwners'] if q['owner']=='aeb:q032122')
 assert get(d,next(x['file'] for x in a['binds'] if x['key']=='position'))[0]==P
 am=next(q for q in d['cpuCoowners'] if q['owner']=='aeb:q032122')['M']
 live=next(q for q in d['cpuCoowners'] if q['owner']=='ground:10-12')
 gm=d['nativePV']['M']
 assert np.array_equal(np.array(live['M'],'<f4'),gm)
 pp,ph=get(d,next(x['file'] for x in g['binds'] if x['key']=='position'))
 ee,eh=get(d,next(x['file'] for x in g['binds'] if x['key']=='index'))
 assert pp==get(d,live['p'])[0] and ee==get(d,live['e'])[0]
 F=np.frombuffer(pp,'<f4').reshape(-1,3).astype('f8'); E=np.frombuffer(ee,'<u2').reshape(-1,3)
 for mode in ['F64','F32']:
  f=lambda x:x if mode=='F64' else x.astype('f4').astype('f8')
  p=f(F+np.asarray(gm[12:15])); ab=f(old[[idx+5,idx]]+np.asarray(am[12:15]))
  xz=ab[:,[0,2]]; u=xz[1]-xz[0];u/=np.linalg.norm(u); side=np.array([-u[1],u[0]])
  X=p[:,[0,2]]-xz[0]; tr=np.c_[X@u,p[:,1]-y0,X@side][E]
  oldIndices=np.where((tr[:,:,0].max(axis=1)>=x0)&(tr[:,:,0].min(axis=1)<=x1)&
     (tr[:,:,2].max(axis=1)>=z0)&(tr[:,:,2].min(axis=1)<=z1))[0]
  ys=[]; area=0.; active=[]
  for v in oldIndices:
   q=list(tr[v])
   for k,value,sign in [(0,x0,1),(0,x1,-1),(2,z0,1),(2,z1,-1)]:
    out=[]
    for a,b in zip(q,q[1:]+q[:1]):
     fa=(a[k]-value)*sign;fb=(b[k]-value)*sign
     if fa>=0:out.append(a)
     if (fa>=0)!=(fb>=0):out.append(a+(b-a)*fa/(fa-fb))
    q=out
   if len(q)<3:continue
   ar=.5*abs(sum(a[0]*b[2]-a[2]*b[0] for a,b in zip(q,q[1:]+q[:1])))
   if ar<=1e-12:continue
   ys.extend(float(x[1]) for x in q);area+=ar;active.append(int(v))
  low,high=min(ys),max(ys);top=lock['newSillM'];outer=top-lock['outerBevelM'];bottom=top-lock['baseUnderFaceM']+lock['outerBevelM']
  assert abs(area-(x1-x0)*z1)<1e-10 and active==[12196]
  assert lock['oldSillM']<low and outer-high>.1 and bottom<low
  edge.append({'cut':cut,'convention':mode,'physicalFloorTriangles':active,'P':ph,'E':eh,
    'wholeThresholdClipAreaM2':area,'localFloorY':[low,high],'oldTopRangeMinusGroundM':[lock['oldSillM']-high,lock['oldSillM']-low],
    'newTopEnvelopeClearanceM':[outer-high,top-low],'lowestExternalFaceBurialM':low-bottom})
print(json.dumps({'scope':'Closed virtual floor support under known bounded threshold; no runtime mount, as-built threshold or engineering/survey claim',
 'oldWholeAEBGpuP':HASH(P),'nativeFloorCapture':lock['oldFloorReceipt'],'stageStillDetached':True,'noGroundOrDoorStationChange':True,
 'overlap':edge},indent=2))
