"""Replay matched fixture raw data only; this module never drives a renderer."""
import hashlib,json,sys
from pathlib import Path
import numpy as np
W,H=1200,760
D=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def mat(v,d='f8'):return np.array(v,dtype=d).reshape(4,4,order='F')
planes=np.array([[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]],dtype=float)
tags=((11,244,143),(248,19,117))
def clip(q):
 q=list(q)
 for n in planes:
  if len(q)<3:return []
  out=[]
  for i,a in enumerate(q):
   b=q[(i+1)%len(q)];s=a@n;t=b@n
   if s>=0:out.append(a)
   if s*t<0:out.append(a+(b-a)*s/(s-t))
  q=out
 return q
def raster(q,out):
 if len(q)<3:return
 p=np.array(q);p=p[:,:2]/p[:,3,None]*[W/2,-H/2]+[W/2,H/2]
 if not np.isfinite(p).all():raise ValueError('nonfinite road projection')
 l,t=np.maximum(np.ceil(p.min(0)).astype(int)-1,[0,0]);r,b=np.minimum(np.floor(p.max(0)).astype(int),[W-1,H-1])
 if l>r or t>b:return
 x,y=np.meshgrid(np.arange(l,r+1),np.arange(t,b+1));hit=np.ones_like(x,bool)
 for i in range(len(p)):
  a,c=p[(i+1)%len(p)]-p[i];n=np.array([-c,a])
  axis=p@n;v=n[0]*x+n[1]*y
  low=v+min(0,n[0])+min(0,n[1]);high=v+max(0,n[0])+max(0,n[1])
  hit&=(low<=axis.max()+1e-9)&(high>=axis.min()-1e-9)
 out[t:b+1,l:r+1]|=hit
def coverage(native):
 v=np.array(json.loads((D/'ROAD-SEAT.json').read_bytes())['vertices'],dtype=np.float32)[:,:3]
 p=np.column_stack((v,np.ones(len(v),'f4')))
 q=np.zeros((H,W),bool)
 for d in ('f8','f4'):
  M,V=mat(native['matrices']['P'],d),mat(native['matrices']['MV'],d)
  for pts in [(p.astype(d)@V.T)@M.T,p.astype(d)@(M@V).T]:
   for t in pts.reshape(-1,3,4).astype('f8'):raster(clip(t),q)
 return q
def score(path):
 r=json.loads(path.read_bytes());phases='original neutral roleA roleB active repeat restore'.split()
 lv='street edge overview'.split()
 assert sorted(r['lenses'])==sorted(lv)
 evidence=[]
 for profile in lv:
  f=r['lenses'][profile];assert list(f)==phases
  def get(k):
   t=f[k];n=t['readback'];assert Path(n).name==n and n.endswith('.rgba-bottom-up')
   b=(path.parent/n).read_bytes();assert len(b)==W*H*4 and sha(b)==t['readbackSHA256']
   v=np.frombuffer(b,'u1').reshape(H,W,4)[::-1]
   assert np.all(v[...,3]==255)
   x=t['frame'];assert x['phase']==k and x['lens']==profile and x['nativeRaster']==[W,H] and x['css']==[W,H]
   assert x['glSamples']==4 and x['rgbaBits']==[8,8,8,8] and x['logDistance']
   assert x['roadTriangles']==54 and x['originalTerrainTriangles']==18 and x['exactNominalSeatM']==.037
   assert x['geometrySHA256']=={a:b for a,b in json.loads((D/'EXPECTED-LANES.json').read_bytes()).items() if a!='atlas'}
   assert x['modelSHA256']=='464af9f68b2cdce5e14c3839acd0a287954d1281446f1767f3f3c9e3bc44eca3'
   assert x['native']['attributesChecked'] and x['native']['primitive']==[4,0,162] and len(x['native']['binds'])==3
   return v,x
  original,b=get('original');neutral,neu=get('neutral')
  a,A=get('roleA');j,B=get('roleB');active,X=get('active');repeat,Y=get('repeat');restore,Z=get('restore')
  c=b['native'];alt=X['native']
  baseline=[c,Z['native']]
  adapted=[z['native'] for z in [neu,A,B,X,Y]]
  assert all(n['program']==c['program'] and n['vao']==c['vao'] and n['oldSource'] and n['gain'] is None for n in baseline)
  assert all(n['program']==alt['program'] and n['vao']==alt['vao'] and n['sampler']==alt['sampler'] and not n['oldSource'] for n in adapted)
  assert [n['gain'] for n in adapted]==[0,0,0,1,1] and [n['mark'] for n in adapted]==[0,1,-1,0,0]
  assert alt['program']!=c['program'] and alt['sampler'] is not None
  def order(x):return [{k:v for k,v in t.items()if k!='submittedMaterial'} for t in x['trace']]
  for z in [neu,A,B,X,Y,Z]:
   n=z['native']
   assert all(z[k]==b[k]for k in ['p','v','m']) and n['matrices']==c['matrices']
   assert len(z['trace'])==len(b['trace']) and order(z)==order(b)
   assert n['depthFunc']==c['depthFunc']
   assert [l['handle']for l in n['binds']]==[l['handle']for l in c['binds']]
  assert np.array_equal(original,neutral)and np.array_equal(original,restore)and np.array_equal(active,repeat)
  actor=coverage(c)
  roleAny=np.any(a!=j,axis=2);roleFull=np.all(a[:,:,:3]==tags[0],axis=2)&np.all(j[:,:,:3]==tags[1],axis=2)
  assert not (roleAny&~actor).any() and np.array_equal(a[~roleAny],original[~roleAny]) and np.array_equal(j[~roleAny],original[~roleAny])
  diff=active[:,:,:3].astype(np.int16)-original[:,:,:3].astype(np.int16);mx=np.max(np.abs(diff),axis=2);changed=mx>0
  assert not (changed&~actor).any() and not(changed&~roleAny).any()
  strong=(mx>=5)&roleFull;luma=diff[roleFull]@[.2126,.7152,.0722];pure=int(roleFull.sum())
  assert pure>20000 and int(strong.sum())>=max(320,.12*pure)
  span=float(np.quantile(luma,.90)-np.quantile(luma,.10))
  assert span>=1.6 and np.quantile(mx[roleFull],.99)<=35,'not a bounded spatially resolved asphalt finish'
  evidence.append({'lens':profile,'closedSeatProjection':int(actor.sum()),'anyRoad':int(roleAny.sum()),'fullRoad':pure,
   'matchedRoadStrong':int(strong.sum()),'exteriorChangedRGBA':0,'P90MinusP10LumaDelta':span,'nativeFullOpaque':True})
 return {'scope':'Detached material-only local optical evidence, no geography/physics/dispatch assent','frames':evidence,'human1xReviewRequired':True}
if __name__=='__main__':print(json.dumps(score(Path(sys.argv[1]).resolve()),indent=2))
