"""Independently close the entire illustrative stone threshold over actual OLD N112 GPU P/E."""
import sys,json,hashlib,gzip,struct
from pathlib import Path
import numpy as np
source,art,native,review=map(Path,sys.argv[1:5]); lock=json.loads((art/'THRESHOLD-LOCK.json').read_bytes())
HASH=lambda a:hashlib.sha256(a).hexdigest()
raw=(native/'receipt.json').read_bytes(); assert HASH(raw)==lock['oldFloorReceipt']
assert HASH((art/'dry/SIGNED-SIDE-CONTACT.json').read_bytes())==lock['independentSideContact']
assert HASH((art/'SOURCE.sha256').read_bytes())=='6176737f8a6414beab504dfe9d401812a2de9e1e9834aed431ff05dbe8182dca'
rp=review.read_bytes();assert HASH(rp)=='ed25b8ecc57d297e3e25fc71e2a7fa12710845ebbc381b3c667d2814135489a5'
peer=json.loads(rp)
glb=(art/'dist/models/broadway-236-corner.glb').read_bytes()
assert HASH(glb)=='464af9f68b2cdce5e14c3839acd0a287954d1281446f1767f3f3c9e3bc44eca3'
assert glb[:4]==b'glTF'
jlen,kind=struct.unpack_from('<II',glb,12);assert kind==0x4e4f534a
doc=json.loads(glb[20:20+jlen]);base=28+jlen
assert len(doc['meshes'])==1 and len(doc['meshes'][0]['primitives'])==13
p=doc['meshes'][0]['primitives'][4];assert p['mode']==4 and p['material']==4 and 'indices' not in p
assert doc['materials'][4]['name']=='Slate-stone sills, lower drip and entry threshold faces'
aa=doc['accessors'][p['attributes']['POSITION']];assert aa['componentType']==5126 and aa['type']=='VEC3'
v=doc['bufferViews'][aa['bufferView']];assert v['buffer']==0 and 'byteStride' not in v
word=np.frombuffer(glb,dtype='<f4',count=aa['count']*3,offset=base+v.get('byteOffset',0)+aa.get('byteOffset',0)).astype('f8').reshape(-1,3)
shell=json.loads((art/'exact-shell.generated.ts').read_text().split('export const SHELL=',1)[1].split(' as const;',1)[0])
left,right=[np.array(shell['corners'][i]['xz']) for i in [9,8]]
axis=right-left;axis/=np.linalg.norm(axis);local=np.c_[(word[:,[0,2]]-left)@axis,word[:,1],(word[:,[0,2]]-left)@[-axis[1],axis[0]]].reshape(-1,3,3)
span=np.array([lock['padStationM'],[lock['newSillM']-lock['baseUnderFaceM'],lock['newSillM']],[0,lock['outsetM']]])
pad=local[((local>=span[:,0]-2e-6)&(local<=span[:,1]+2e-6)).all(axis=(1,2))]
assert len(pad)==10
ppad=np.unique(np.round(pad.reshape(-1,3),7),axis=0);assert len(ppad)==8
outside=ppad[ppad[:,2]>.08];assert len(outside)==4
topMin=max(outside[:,1]);baseMin=min(outside[:,1])
assert abs(topMin-(lock['newSillM']-lock['outerBevelM']))<2e-6
assert abs(baseMin-(lock['newSillM']-lock['baseUnderFaceM']+lock['outerBevelM']))<2e-6
assert np.allclose([[min(ppad[:,i]),max(ppad[:,i])]for i in range(3)],span,rtol=0,atol=2e-6)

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
  ms=live['M'] if mode=='F64' else gm
  p=f(F+np.asarray(ms[12:15])); ab=f(old[[idx+5,idx]]+f(np.asarray(am[12:15])))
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
  src=peer['result'][cut]['float64CPUWorld' if mode=='F64' else 'float32TypedWorld']['thresholdPrism']
  assert src['physicalTriangleOrdinals']==[12196]
  assert np.allclose([low,high],src['virtualGroundLocalY'],atol=2e-10,rtol=0)
  assert lock['oldSillM']<low and outer-high>.1 and bottom<low
  assert topMin-high>.1 and low-baseMin>.019
  edge.append({'cut':cut,'convention':mode,'physicalFloorTriangles':active,'P':ph,'E':eh,
    'wholeThresholdClipAreaM2':area,'localFloorY':[low,high],'oldTopRangeMinusGroundM':[lock['oldSillM']-high,lock['oldSillM']-low],
    'newTopEnvelopeClearanceM':[topMin-high,float(max(ppad[:,1]))-low],'lowestExternalFaceBurialM':low-baseMin})
print(json.dumps({'scope':'Closed virtual floor support under known bounded threshold; no runtime mount, as-built threshold or engineering/survey claim',
 'oldWholeAEBGpuP':HASH(P),'nativeFloorCapture':lock['oldFloorReceipt'],'stageStillDetached':True,'noGroundOrDoorStationChange':True,
 'bothMatricesIndependent':True,'matchedIndependentGradeSHA256':HASH(rp),
 'exactModelSHA256':HASH(glb),'directEmittedThresholdTriangles':len(pad),'directEmittedThresholdCorners':len(ppad),
 'typedTopFrontM':float(topMin),'typedFootFrontM':float(baseMin),'overlap':edge},indent=2))
