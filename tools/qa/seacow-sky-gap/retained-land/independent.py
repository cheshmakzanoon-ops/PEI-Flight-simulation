#!/usr/bin/env python3
"""Validate raw q8-14 colour-only fixed evidence with independent physical clipping and sample-code reconstruction."""
from pathlib import Path
import hashlib,json,sys
from PIL import Image
import numpy as np
def sha(b):return hashlib.sha256(b if isinstance(b,bytes)else b.read_bytes()).hexdigest()
D,G,O=map(Path,sys.argv[1:])
S=G/'SOURCE.json'; source=json.loads(S.read_bytes())
R=D/'receipt.json';j=json.loads(R.read_bytes());assert not j['errors']
assert sha(S)=='ff8d39a9b590f6b3500fb00f3c73d74718fb85841ed26bac5c392bae9a5ec550'
r=O/'ray'; pin=json.loads((r/'pins.json').read_bytes())
Epath=r/'ground-E.bin';Ppath=r/'ground-P.bin';assert sha(Epath)==pin['terrain']['E'] and sha(Ppath)==pin['terrain']['P']
P=np.fromfile(Ppath,'<f4').reshape(-1,3).astype(float)
E=np.fromfile(Epath,'<u2').reshape(-1,3)
inds=E[22034:22036];assert np.array_equal(inds,np.array(source['indices'])) and source['indexStartCount']==[66102,6]
ring=np.asarray(source['signedPolygonRelativeXZ'])+np.asarray(source['worldOriginXZ']);edge=np.roll(ring,-1,axis=0)-ring
A=np.sign(np.sum(ring[:,0]*np.roll(ring[:,1],-1)-ring[:,1]*np.roll(ring[:,0],-1)))
length=np.linalg.norm(edge,axis=1)
def cut(g,f):
 if not g:return []
 out=[]
 for a,b in zip(g,g[1:]+g[:1]):
  u,v=f(a),f(b)
  if u>=0:out.append(a)
  if (u>=0)!=(v>=0):out.append(a+(b-a)*(u/(u-v)))
 return out
def area(q):
 if len(q)<3:return 0
 a=np.array(q)-q[0]
 return .5*abs(np.sum(a[:,0]*np.roll(a[:,1],-1)-a[:,1]*np.roll(a[:,0],-1)))
def footprints(row):
 mats={k:np.array(row['matrices'][k]).reshape((4,4),order='F') for k in 'MVP'}
 assert np.array_equal(mats['M'][:3,:3],np.eye(3)) and list(mats['M'][:3,3])==pin['terrain']['origin']
 wh=np.array(row['pose']['canvas']);matrix=mats['P']@mats['V'];result=[]
 for pts in P[inds]+mats['M'][:3,3]:
  a=cut(list(pts),lambda q:q[1]-1.05)
  for b,e,l in zip(ring,edge,length):
   a=cut(a,lambda q:A*(e[0]*(q[2]-b[1])-e[1]*(q[0]-b[0]))/l-.8)
  s=[matrix@np.r_[x,1]for x in a]
  for k in range(3):
   for side in [-1,1]:s=cut(s,lambda y:y[3]+side*y[k])
  assert len(s)>=3 and np.min(np.array(s)[:,3])>0
  v=np.array(s)
  result.append((v[:,:2]/v[:,3,None]*[.5,-.5]+.5)*wh)
 return result
def below_geometry(qs,obs):
 outside=[]
 for y,x in np.argwhere(obs):
  legal=False
  for p in qs:
   q=list(p)
   for f in [lambda a:a[0]-x,lambda a:x+1-a[0],lambda a:a[1]-y,lambda a:y+1-a[1]]:
    q=cut(q,f)
   legal|=area(q)>1e-10
  if not legal:outside.append([int(x),int(y)])
 return outside
levels=np.array([0.,63.75,127.5,191.25,255.])
def signature(a,b):
 # Both independent complementary output bytes must support the same count.
 delta=np.stack((a[:,:,0]-b[:,:,0],b[:,:,1]-a[:,:,1]),axis=-1)
 differs=np.abs(delta[...,None]-levels)
 nearest=np.argmin(differs,axis=-1);error=np.min(differs,axis=-1)
 return delta,nearest,error
def png(n,meta,ix,tail=''):
 path=D/f'{ix}-{n}{tail}.png'; png_bytes=path.read_bytes()
 assert sha(png_bytes)==meta['png']
 arr=np.asarray(Image.open(path).convert('RGBA'))
 if meta.get('rgba'): assert sha(arr.tobytes())==meta['rgba']
 return arr.astype(np.int16)
out=[]
for i,row in enumerate(j['frames']):
 info=row['pose'];assert info['canvas']==[1080,640] and info['status']=='flying' and info['view']=='Chase' and info['lod']==112
 assert row['pins']['P']==pin['terrain']['P'] and row['pins']['E']==pin['terrain']['E'] and row['pins']['UV']==pin['terrain']['UV']
 assert row['textureStable'] and not row['errors'] and row['gl']['defaultFramebuffer'] and row['gl']['depth']==1 and row['gl']['samples']==4
 c=lambda a:row['frames'][a];im={n:png(n,m,i) for n,m in row['frames'].items()}
 assert np.array_equal(im['real'],im['restore'])
 K=["oldSky","newSky","fill","oldWater","newWater","oldCurtain","newCurtain"];sig={n:signature(im[n+'A'],im[n+'B'])for n in K}
 real,fit=im['real'],im['fit'];x,y,X,Y=row['roi'];record=real[y:Y,x:X];variant=fit[y:Y,x:X]
 assert all(np.array_equal(a[:,:,3],(real if a.shape==real.shape else record)[:,:,3])for a in im.values())
 fullDiff=np.max(np.abs(fit[:,:,:3]-real[:,:,:3]),axis=-1);assert not np.any(fit[:,:,3]!=real[:,:,3])
 nonzero=fullDiff>0; ROI=fullDiff[y:Y,x:X];assert np.count_nonzero(nonzero)==np.count_nonzero(ROI)
 R0,R1,F=[sig[n][1]for n in K[:3]]
 n=ROI>0;strong=ROI>2
 Fsupport=(F[...,0]>0)|(F[...,1]>0)
 mixedWitness=n|Fsupport
 assert np.all(np.stack([sig[t][2][mixedWitness].max() for t in K[:3]])<=.75)
 assert all(np.array_equal(a[:,:,0][mixedWitness],a[:,:,1][mixedWitness])for a in [R0,R1,F])
 assert np.array_equal((R0-R1)[mixedWitness,:],F[mixedWitness,:])
 assert np.all(F[n,:]>0)
 assert not np.any((~Fsupport)&n)
 full=(R0[:,:,0]==4)&(R0[:,:,1]==4)
 assert np.array_equal(record[full&strong,:3],np.ones((int((full&strong).sum()),1))*[201,210,216])
 for side in ['Water','Curtain']:
  u,v=sig['old'+side],sig['new'+side]
  assert np.array_equal(u[1],v[1]) and np.max(abs(u[0]-v[0]))<=1
  assert not np.any((u[1][:,:,0]==4)&n)
  for hue in 'AB':
   assert np.max(abs((im['new'+side+hue]-im['old'+side+hue])[:,:,:3]-(variant-record)[:,:,:3]))<=1
 pre={n:png(n,c(n)['preBlend'],i,'-preBlend') for n in ['real','fit']}
 assert np.array_equal(pre['real'][mixedWitness],record[mixedWitness]) and np.array_equal(pre['fit'][mixedWitness],variant[mixedWitness])
 rg=footprints(row)
 ffull=np.zeros_like(nonzero);ffull[y:Y,x:X]=Fsupport
 assert not below_geometry(rg,nonzero|ffull)
 size=np.array(c('real')['cost']); count=row['boundary']; drawers=row['realDraws'];assert len(drawers)==len(row['queue'])==size[0]
 assert [a for a in drawers[:count] if a['colorWrite'] and not a['depthWrite']][0]['role']=='sky'
 assert sum(a['colorWrite'] and not a['depthWrite'] for a in drawers[:count])==1
 assert not any(a['transparent'] for a in drawers[:count]) and all(a['transparent'] for a in drawers[count:])
 for key,arm in row['frames'].items():
  s=arm['injected'];d=arm.get('depthDispatch')
  assert arm['same'] and np.array_equal(np.array(arm['cost'])-size,[s,2*s])
  if s:
   assert d['depthFunc']==514 and d['samples']==4 and d['depth']==1 and not d['depthWrite'] and d['linked']
 water=sig['oldWater'][1][:,:,0];bank=sig['oldCurtain'][1][:,:,0]
 out.append({'ordinaryModelTime':info['t'],'nativeReadbacks':len(im)+len(pre),'rgbAny':int(n.sum()),'rgbGt2':int(strong.sum()),
  'fullOldSkyStrong':int((full&strong).sum()),'mixedOldSkyStrong':int((~full&strong).sum()),
  'emittedSamplesInAffected':{str(k):int(np.sum((F[:,:,0]==k)&n))for k in range(1,5)},
  'mixedChangesOverOldCurtain':int((n&(bank>0)).sum()),'mixedChangesOverOldWater':int((n&(water>0)).sum()),
  'zeroClippedPhysicalReceiverExteriorAndAnyEyeMask':True,'skySamplesConserveExactlyOnAllAffected':True,
  'rgbaRollbackAndAlphaExact':True,'boundNativeCount':size.tolist(),'addedDrawAndTris':[1,2],'allActualFollowingBlendPasses':len(drawers)-count})
print(json.dumps({'scope':'Detached regular existing N112 ground colour on hardware clear samples only. No land/water classification, geometry, shore or aircraft support change. Not proof of real geography or playable/near contact.','method':'Independent World-vertex/closed clip and every changed pixel square, plus exact full/ROI PNG+RGBA pins, double-code native MSAA sample resolution and natural/preblend causal controls.',
 'sourceSHA':sha(S),'rawReceiptSHA':sha(R),'both':out},indent=2))
