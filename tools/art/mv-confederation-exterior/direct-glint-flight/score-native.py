'''Private independent native 4x first-hit and literal geometry slope check.'''
from pathlib import Path
from hashlib import sha256
import json,sys
import numpy as np
from PIL import Image
R,P=map(Path,sys.argv[1:3])
r=json.loads(R.read_text());plan=json.loads(P.read_text())
A,B=(np.array(x,np.int16)for x in plan['palette']);D=A-B
W,H=1200,760; PAD=plan['independentPixelSquarePad']
SUN=np.array([-.5988930463790894,.7386347651481628,-.3094280958175659])
SEA=float(np.float32(-.055))
def bytesOf(m):
 raw=(R.parent/m['file']).read_bytes();assert len(raw)==m['bytes'] and sha256(raw).hexdigest()==m['sha256']
 return raw
def img(m):
 bytesOf(m);im=Image.open(R.parent/m['file']).convert('RGBA')
 assert im.size==(W,H)
 return np.asarray(im,dtype=np.int16)
def counts(a,b,unmarked):
 d=4*(a[:,:,:3]-b[:,:,:3])
 k=np.full((H,W),-1,np.int8)
 for i in range(5):
  inClass=(np.abs(d-i*D)<=4).all(2)
  assert np.all(k[inClass]<0)
  k[inClass]=i
 assert not np.any(k<0),'noninteger resolved sample evidence'
 assert np.array_equal(a[k==0],unmarked[k==0]) and np.array_equal(b[k==0],unmarked[k==0])
 assert (a[:,:,:3][k==4]==A).all() and (b[:,:,:3][k==4]==B).all()
 return k
def projectionSupport(t,pad):
 support=np.zeros((H,W),bool)
 for tri in t.reshape(-1,3,2):
  l,t0=np.maximum(0,np.floor(tri.min(0)-pad).astype(int))
  r,b=np.minimum([W,H],np.ceil(tri.max(0)+pad).astype(int))
  if r<=l or b<=t0:continue
  y,x=np.ogrid[t0+.5:b+.5,l+.5:r+.5]
  pos=np.ones((b-t0,r-l),bool);neg=pos.copy()
  for i,(ax,ay) in enumerate(tri):
   dx,dy=tri[(i+1)%3]-[ax,ay];e=dx*(y-ay)-dy*(x-ax)
   g=pad*(abs(dx)+abs(dy))+1e-5
   pos&=e>=-g;neg&=e<=g
  support[t0:b,l:r]|=pos|neg
 return support
def mat(mapping,k):
 return np.asarray(mapping[k],float).reshape(4,4,order='F')
PIN_HULL='30e1866f46d44cad4ff526599a0bbab8ca6f96fca0677468589765abc793c05e'
PIN_FERRY={'position':'8190bc961d05f22152e3c441ac14d73136d0c66075f141eca72f9fcc8565354d',
 'normal':'14c496f451258144be4cea39e3dd6be934c97ac049af96e1e05d9f02e84db78b',
 'pigment':'bcd97e2748d12cbebe5f88ea27dc7c9484fa2a7313e297e69c921d169e6bdcdd',
 'paintRole':'7ec02973aba2e8603942c7df72730f344ff9299b80753679372d5578a57454a7'}
PIN_WATER={'position':'1a3730461fd2401778c8c4c8afe58566a73741a1918472c37b06228691c7f8a5',
 'indices':'c8bc7022c99a652ee0d790ae4f228c5b6306e5c10b29fbe8efcdb3678c88ea7a'}
PIN_STOCK_SHADERS={'35633':'82b0e70cfb51e1520b71a2ed51c58567aec062d3571606ee8a5d11ddfa9e1c48',
 '35632':'2065e51baeebaf9d3672da272e759e414d14ed787f3ba84925b245a80341e2cb'}
PIN_STOCK_SHIP={'35633':'9a5072c21d483bc5063171865763a6cafaae94aaf8d7da6ea57b1bb63c274a38',
 '35632':'f02c2ec4341cffcbed91300315ca2d53eae1679a21c338d8a9fc136339133775'}
assert r['status'].startswith('CAPTURED') and len(r['windows'])==3
assert not r['outside'] and not r['errors'] and r['launch']['w']['intake']=='ready'
labels={'original','neutral','red','blue','subject','shipNeutral','seaWithSubjectA','seaWithSubjectB',
 'subjectA','subjectB','jointA','jointB','glintNeutral','glintActive','activeWaterA','activeWaterB',
 'supportA','supportB','glintRestore','restore'}
def eq(a,b):return np.array_equal(a,b)
def hashes(items,ref):
 assert set(items)==set(ref)
 assert all(sha256(bytesOf(v)).hexdigest()==ref[k] for k,v in items.items())
def clippedBody(body,M):
 original=(M@body.T).T
 incoming=original[:3696,:3].reshape(-1,3,3)
 loc=[]
 for face in incoming:
  C=[]
  for i,a in enumerate(face):
   b=face[(i+1)%3]
   aIn=a[1]>=SEA;bIn=b[1]>=SEA
   if aIn:C.append(a)
   if aIn!=bIn:
    f=(a[1]-SEA)/(a[1]-b[1]);q=a+f*(b-a);q[1]=SEA;C.append(q)
  if len(C)<3:continue
  u=np.array(C);y=u[:,1]-SEA
  u[:,[0,2]]-=y[:,None]*SUN[None,[0,2]]/SUN[1];u[:,1]=SEA
  for k in range(1,len(u)-1):loc.append([u[0],u[k],u[k+1]])
 assert len(loc)>=600
 t=np.array(loc).reshape(-1,3)
 return original,np.c_[t,np.ones(len(t))]
def screen(q):
 assert (q[:,3]>.08).all()
 return (q[:,:2]/q[:,3,None]*.5+.5)*[W,-H]+[0,H]
summary=[];body=None;posWorld=None;castWorld=None
for idx,f in enumerate(r['windows']):
 assert plan['travelBandsM'][idx][0]<=f['travel']<=plan['travelBandsM'][idx][1]
 im={k:img(z)for k,z in f['images'].items()}
 assert set(im)==set(f['proof'])==labels
 assert all(eq(a[:,:,3],im['original'][:,:,3]) for a in im.values())
 assert all((a[:,:,3]==255).all() for a in im.values())
 mandatory=['coverMap','rippleMap','skyMap']
 assert len(f['textureStates'])>=3 and all(any(q[0]==k for q in f['textureStates'])for k in mandatory)
 host=f['proof']['original']['matrices']
 assert all(v['matrices']==host for v in f['proof'].values())
 hashes(f['wire'],PIN_WATER)
 hashes(f['proof']['original']['shaders'],PIN_STOCK_SHADERS)
 hashes(f['proof']['restore']['shaders'],PIN_STOCK_SHADERS)
 hashes(f['proof']['subject']['shaders'],PIN_STOCK_SHADERS)
 hashes(f['proof']['glintRestore']['shaders'],PIN_STOCK_SHADERS)
 for k,s in f['proof'].items():
  active=k.startswith(('glintNeutral','glintActive','activeWater','support'))
  assert s['optical']==active
  assert s['gain']==int(active and k!='glintNeutral')
  if active:
   assert sha256(bytesOf(s['shaders']['35633'])).hexdigest()==PIN_STOCK_SHADERS['35633']
   assert b'glitter=peifgDirect(glitter,p,sun,foamPixelM);' in bytesOf(s['shaders']['35632'])
   assert b'gl_FragDepth = vIsPerspective' in bytesOf(s['shaders']['35632'])
  if idx==2: assert s['markerMode']==0
 assert f['images']['original']==f['images']['neutral']==f['images']['restore']
 assert f['images']['subject']==f['images']['shipNeutral']==f['images']['glintNeutral']==f['images']['glintRestore']
 for arm in f['protectiveLedger'].values():
  assert not any(x.get('anySamples') is not False for x in arm['blended'] if 'provenProjectedDisjoint' not in x)
  assert all(q[1]==0 for q in arm['clears'])
 pv=mat(host,'projectionMatrix')@mat(host,'viewMatrix')
 if idx<2:
  n=f['subjectProof']['subject'];ls=n['lanes']
  hashes(ls,PIN_FERRY)
  hashes(n['shaders'],PIN_STOCK_SHIP)
  raw=bytesOf(ls['position'])
  assert sha256(raw[:3696*12]).hexdigest()==PIN_HULL
  a=np.frombuffer(raw,dtype='<f4').reshape(-1,3).astype(np.float64)
  assert a.shape==(32316,3)
  a=np.c_[a,np.ones(len(a))]
  M=mat(n['matrices'],'modelMatrix')
  if body is None:
   body=(a,M)
  assert eq(body[0],a) and eq(body[1],M)
  if posWorld is None:posWorld,castWorld=clippedBody(a,M)
  assert all(x['matrices']==n['matrices'] for x in f['subjectProof'].values())
  assert n['matrices']['projectionMatrix']==host['projectionMatrix'] and n['matrices']['viewMatrix']==host['viewMatrix']
  bodySupport=projectionSupport(screen((pv@posWorld.T).T),PAD)
  region=projectionSupport(screen((pv@castWorld.T).T),PAD)
  laterAperture=np.zeros((H,W),bool);l,t,rr,b=plan['aperture'];laterAperture[t:b,l:rr]=True
  assert not (region&~laterAperture).any(),'measured entire cast escapes locked marker/late-blend rectangle'
  old=counts(im['red'],im['blue'],im['original'])
  now=counts(im['seaWithSubjectA'],im['seaWithSubjectB'],im['subject'])
  own=counts(im['subjectA'],im['subjectB'],im['subject'])
  joint=counts(im['jointA'],im['jointB'],im['subject'])
  work=counts(im['activeWaterA'],im['activeWaterB'],im['glintActive'])
  mask=counts(im['supportA'],im['supportB'],im['subject'])
  assert not ((own>0)&~bodySupport).any()
  assert eq(old,now+own) and eq(old,joint) and eq(work,now)
  assert (old[region]==4).all() and int(region.sum())>=1000
  assert not ((mask>0)&~region).any()
  assert (mask<=now).all()
  assert eq(im['subject'][own==0],im['original'][own==0])
  assert int((own==4).sum())>=500
  C=im['glintActive'][:,:,:3].astype(np.int16)-im['subject'][:,:,:3].astype(np.int16)
  D0=np.max(np.abs(C),axis=2);changed=D0>0
  assert not (changed&((mask==0)|(~region)|(now==0)|(own==4))).any()
  strong=(D0>2)&(mask==4)
  assert int(strong.sum())>=plan['minStrongRGBOver2'][idx]
  assert int((mask==4).sum())>=plan['minPureAfterSupport'][idx]
  assert float(np.median((C@np.array([.2126,.7152,.0722]))[strong]))<0
  summary.append({'travelM':f['travel'],'entireOriginalProjectedWater4':int(region.sum()),'subjectCounts0_4':np.bincount(own.ravel(),minlength=5).tolist(),
   'glintSupport0_4':np.bincount(mask.ravel(),minlength=5).tolist(),'totalRGBChanged':int(changed.sum()),'pureRGBOver2':int(strong.sum()),
   'untouchedExteriorAndAlpha':True,'oldActiveWaterAll0_4Identical':True,'noLaterBlendedDrawInOriginalAperture':True})
 else:
  assert body is not None and posWorld is not None and castWorld is not None
  q=(pv@posWorld.T).T;c=(pv@castWorld.T).T
  assert np.max(q[:,3])<-.12 and np.max(c[:,3])<-.12
  assert not f['subjectProof']
  assert all(f['images']['original']==x for x in f['images'].values())
  assert f['proof']['glintActive']['gain']==1
  summary.append({'travelM':f['travel'],'nativeActiveGainActuallyLinked':True,'literalShipMaxClipW':float(np.max(q[:,3])),
   'fullProjectedHullCastMaxClipW':float(np.max(c[:,3])),'allNativeFramesExactOriginal':True})
print(json.dumps({'scope':'Ordinary Chase, private material and exact detached virtual ferry only. No release, vessel motion, shore position or direct D24 subsample read claim.',
                  'renderer':'exact r187 linked log program and same-sample visible ownership', 'windows':summary},indent=2))
