#!/usr/bin/env python3
"""Source-based projection for one exact requested Georgetown viewport. Original pure optics math retained."""
from hashlib import sha256
import json,math,re,sys
from pathlib import Path
from PIL import Image
import numpy as np
D,F=map(Path,sys.argv[1:3]); raw=D/'receipt.json'; R=json.loads(raw.read_bytes())
fmt=sys.argv[3]; W,H,device={'1280x720':(1280,720,1),'legacy-cpu-replay':(1200,760,1)}[fmt]
body=(F/'source.json' if F.is_dir() else F).read_bytes()
assert sha256(body).hexdigest()=='154c4ec8510f0b5bc18aa449e05c4df6a0a8a2887f4d338c5e4a2e1fde02db19'
SR=json.loads(body)
assert R['errors']==[] and len(R['frames'])==2 and R['travelMetres']>=150
assert R['dispatch']['mode']=='dispatch' and R['dispatch']['view']==0 and R['dispatch']['route']=='georgetown-low'
assert R['dispatch']['controller']['draws']==0 and not R['dispatch']['controller']['admitted']
assert R['dispatch']['controller']['phase']=='ready' and R['begin']=={'id':'start','trusted':True}
target=[W,H,device,1,W,H,4]
q_roster=np.asarray(SR['records'],dtype='<f4')
assert sha256(q_roster.tobytes()).hexdigest()==SR['fourWordRosterSHA256']=='d3771130ef9c6ab5d07b362b77f45687624b7e2799fedac7150bacac484c8658'
Q={(float(x),float(z)):(float(t),float(s))for x,z,t,s in q_roster};assert len(Q)==1281
assert SR['bounds']==[50112,34368,50688,34944]
PINS=['7cdc5727c9ddd750358ff213f6f2f6c9e07cfb3f927eb0ac2744d799795f0176','0b87f025c69132184c76a824fe86163d202cce3b3f0f50d54c0350f1ad2fc2d8']
shots='old off next oldA oldB nextA nextB nearA nearB farA farB again restored'.split()
dims=(H,W,4);ext=[50112.,34368.,50688.,34944.]
def matrix(a):return np.array(a,dtype=float).reshape(4,4,order='F')
def sha(x):return sha256(x.tobytes() if isinstance(x,np.ndarray)else x).hexdigest()
def clip(p,f):
 out=[]
 for a,b in zip(p,p[1:]+p[:1]):
  x,y=f(a),f(b)
  if x>=0:out.append(a)
  if (x>=0)!=(y>=0):out.append(a+(b-a)*(x/(x-y)))
 return out
def ar(p):
 if len(p)<3:return 0.
 q=np.asarray(p)-p[0];return abs(q[:,0]@np.roll(q[:,1],-1)-q[:,1]@np.roll(q[:,0],-1))*.5
def norm(x):return x/np.linalg.norm(x)
def cards(F,I):
 eye=np.array(F['camera']);T=matrix(F['P'])@matrix(F['V'])
 assert np.max(abs(np.linalg.inv(matrix(F['V']))[:3,3]-eye))<1e-8
 assert np.all(np.isfinite(T))
 corners=np.array(F['tuple']['position']).reshape(4,3)
 e=F['tuple']['index']
 assert e==[0,2,1,2,3,1] and np.array_equal(corners,np.array([[-.5,.5,0],[.5,.5,0],[-.5,-.5,0],[.5,-.5,0]]))
 for slot,x,y,z,h,w,family,color in I:
  if x<=ext[0]or z<=ext[1]or x>=ext[2]or z>=ext[3]:continue
  stem=np.array([x,y,z]);ray=norm(eye-(stem+[0.,h*.5,0.]))
  right=norm(np.array([ray[2]+.00001,0.,-ray[0]]));up=norm(np.cross(ray,right))
  t=np.clip((ray[1]-.19)/(.80-.19),0.,1.);t=t*t*(3.-2.*t)
  portrait=h*1.04*(1.-t)+w*t;center=stem+[0.,h*(.47*(1.-t)+.65*t),0.]
  a=center+corners[:,0:1]*w*right+corners[:,1:2]*portrait*up
  for k in (0,3):
   q=list(a[e[k:k+3]])
   for axis,lim,u in [(0,ext[0],1),(0,ext[2],-1),(2,ext[1],1),(2,ext[3],-1)]:
    q=clip(q,lambda p:u*(p[axis]-lim))
   if len(q)<3: continue
   xyz=np.array(q)
   if np.min(np.linalg.norm(xyz-eye,axis=1))-np.max(np.linalg.norm(xyz-xyz[0],axis=1))>=2048:continue
   if np.max(np.linalg.norm(xyz-eye,axis=1))<=280:continue
   q=[T@np.r_[p,1.]for p in q]
   for j in range(3):
    for w0 in (-1,1):q=clip(q,lambda a:a[3]+w0*a[j])
   if len(q)<3:continue
   S=np.array(q); assert np.all(S[:,3]>0)
   S=(.5+S[:,:2]/S[:,3:]*[.5,-.5])*[W,H]
   if ar(list(S))>1e-10:yield list(S),S.min(0),S.max(0)
def outside(Dxy,canopy):
 # Conservative whole closed pixel-square intersection, reads only positively decoded/actual changed RGB.
 x=np.argwhere(Dxy)[:,[1,0]];hit=np.zeros(len(x),bool)
 for p,mn,mx in canopy:
  a=np.flatnonzero(~hit&np.all(x+1>=mn,axis=1)&np.all(x<=mx,axis=1))
  for i in a:
   w,z=x[i];q=p
   for j,l,s in [(0,w,1),(0,w+1,-1),(1,z,1),(1,z+1,-1)]:q=clip(q,lambda a:s*(a[j]-l))
   if ar(q)>1e-10:hit[i]=True
 return np.count_nonzero(~hit),x[~hit]
def quant(v):
 return np.quantile(v,[0,.25,.5,.75,1]).tolist() if len(v) else []
Out={'scope':'Second independent native old/new raw parity, old card physical projected pixel-square support, no survey/weather/live deployment.',
 'rawReceiptSHA256':sha(raw.read_bytes()),'widthHeightDPRSamples':target,
 'qualificationChecksActualNewBrowserWitness':fmt=='1280x720','rows':[]}
focal=1./math.tan(math.radians(53.)/2)
want=np.array([focal*H/W,0,0,0,0,focal,0,0,0,0,-(350000.+.08)/(350000.-.08),-1,0,0,-(2*350000.*.08)/(350000.-.08),0])
if fmt=='1280x720':
 assert R.get('requestedExactViewer')==target, 'capture must seal CSS and renderer size, both DPR and actual GL samples in Dispatch'
pair=[]
for i,f in enumerate(R['frames']):
 assert f['exactPose']['status']=='flying' and [14,18][i]<=f['exactPose']['time']<=[14,18][i]+.14
 if fmt=='1280x720':
  assert f.get('requestedExactViewer')==target, 'capture must verify actual per-pose CSS/backing/DPR/sample profile'
 assert np.max(np.abs(np.asarray(f['P'])-want))<3e-15 and f['P'][8]==0 and f['P'][9]==0
 pose=f['exactPose'];pair.append(pose)
 assert pose['bank']==0 and pose['throttle']==.56 and not pose['engineOut']
 assert f['tuple']['uv']==[0,1,1,1,0,0,1,0]
 assert sha(json.dumps({k:f['tuple'][k] for k in ('position','uv','index')},separators=(',',':')).encode())==f['seal'][5]
 assert f['snap']['atlasWidth']==1024 and f['snap']['atlasHeight']==512
 assert f['snap']['otherNear']>0 and f['snap']['otherFar']>0 and f['snap']['total']>=f['snap']['original']
 assert f['seal'][6:]==['2ff8d533f332b1c725f6846b6042395564d9fe62613e7d6051829f16b513d92e','972d02be05f46d7f630e371a908288c0c09220681bda647986947676bed2401f']
 original,after=f['productBefore'],f['productAfter']
 assert original['admitted'] and after['admitted'] and original['phase']==after['phase']=='ready'
 assert original['draws']>0 and after['draws']==original['draws']+2 and original['scans']==after['scans']
 prog=f['programs']; base=prog['old']; new=prog['next']; obs=prog['off']
 assert len(set((base['seen'][0],new['seen'][0],obs['seen'][0],base['seen'][1])))==4
 assert all(len(c['seen'])==len(c['vaos'])==2 and c['seen'][1]==base['seen'][1]==base['shadow'] and c['vaos'][1]==base['vaos'][1] for c in prog.values())
 for k,v in prog.items():
  term=base if k in ('old','restored') else new if k in ('next','again') else obs
  assert term['seen'][0]==v['seen'][0]
  assert v['seen'][0]==v['stock' if term is base else 'live' if term is new else 'marker']
 assert f['seal'][:2]==PINS and f['snap']['revision']>=0 and f['matrixWorld']==[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 inp=json.loads((D/f'{i}-registered-inputs.json').read_bytes())
 assert sha(np.asarray(inp,dtype='<f4'))==f['seal'][4]
 assert len({(x,z)for _,x,y,z,h,w,q,s in inp})==len(inp) and len(inp)>=600
 assert original['activeRoots']==after['activeRoots']==len(inp)
 last=-1
 for row in inp:
  assert len(row)==8 and all(math.isfinite(x)for x in row)
  j,x,y,z,h,w,t,s=row
  assert type(j)is int and last<j<f['snap']['original'] and h>0 and w>0 and (t,s)==Q[x,z]
  last=j
 rec=f['native'];arm={}
 for tag,a in rec.items():
  file=D/f'{i}-{tag}.png'
  assert sha(file.read_bytes())==a['png'] and [a[k]for k in ['draws','triangles','queue']]==[rec['old'][k]for k in ['draws','triangles','queue']]
  arr=np.array(Image.open(file).convert('RGBA'));assert sha(arr)==a['RGBA'] and arr.shape==dims;arm[tag]=arr
 assert set(arm)==set(shots) and all(np.array_equal(arm['old'][:,:,3],v[:,:,3])for v in arm.values())
 assert all(np.array_equal(arm[a],arm[b])for a,b in [('old','off'),('old','restored'),('next','again')])
 def diff(a,b):return arm[a][:,:,:3].astype(np.int16)-arm[b][:,:,:3].astype(np.int16)
 rgb=diff('next','old');mx=np.max(abs(rgb),axis=2);c=mx>0
 m0=diff('oldA','oldB');m1=diff('nextA','nextB');m=(m0!=0).any(2);full=(m0==[255,-255,255]).all(2)
 plane=list(cards(f,inp))
 spill,_=outside(m|c,plane)
 n,k=outside(c,plane)
 ent={'t':f['exactPose']['time'],'visibleSourceOwnerRosters':len(inp),'changed':int(c.sum()),'strongGreater2':int((mx>2).sum()),
  'changedOutsideGpuMarks':int((c&~m).sum()),'gpuMarkedSupport':int(m.sum()),'fullyCoveredOriginalOwner':int(full.sum()),
  'fullyCoveredStrong':int((full&(mx>2)).sum()),'fullMaskLossOrGain':int(np.count_nonzero(full!=(m1==[255,-255,255]).all(2))),
  'closedPixelSpillAnyRgb':int(n),'closedPixelSpillEitherPaletteOrRgb':int(spill),
  'firstSpillsIfAnyScreenXY':k[:8].tolist(),'maxPaletteShift':int(np.max(abs(m0-m1))),
  'outOfProvinceGeometryClaim':False,'sameActualOldAlphaQueueRollback':True,
  'nearFarUnchangedFull':{},'cardProjectionRecordedBillboards':len(plane),'deltaFullRGBQuantiles':{}}
 for tag in ['near','far']:
  mask=(diff(tag+'A',tag+'B')==[255,-255,255]).all(2)
  ent['nearFarUnchangedFull'][tag]=[int(mask.sum()),int((c&mask).sum())]
 for ix,name in enumerate(['R','G','B']):
  ent['deltaFullRGBQuantiles'][name]=quant(rgb[:,:,ix][full])
 lum=rgb@np.array([.2126,.7152,.0722]);ent['litDarkerAmongChanges']=int(np.count_nonzero(c&(lum<0)))
 ent['projectedVisibleContentBox']=np.stack([np.argwhere(c).min(0),np.argwhere(c).max(0)])[:,[1,0]].tolist() if c.any() else None
 ent.update({'actualStockLiveObserverShadowPrograms':[base['seen'][0],new['seen'][0],obs['seen'][0],base['seen'][1]],
  'actualOriginalShadowVAO':base['vaos'][1],'actualProductScans':original['scans'],
  'actualOriginalRevision':f['snap']['revision'],'actualBeforeAndAfterProofDraws':[original['draws'],after['draws']],
  'exactOrdinaryCameraPPin':True,'allRgbaTopPriorUnchanged':True})
 ent['immutableOpticalGatePass']=bool(ent['strongGreater2']>=1000 and ent['gpuMarkedSupport']>=1500 and
  ent['fullyCoveredOriginalOwner']>=400 and ent['fullyCoveredStrong']>=500 and ent['changedOutsideGpuMarks']==0 and
  ent['fullMaskLossOrGain']==0 and ent['closedPixelSpillAnyRgb']==0 and ent['closedPixelSpillEitherPaletteOrRgb']==0 and
  ent['maxPaletteShift']<=1 and all(n>0 and bad==0 for n,bad in ent['nearFarUnchangedFull'].values()))
 Out['rows'].append(ent)
Out['actualContinuousTravelM']=float(np.hypot(pair[0]['x']-pair[1]['x'],pair[0]['z']-pair[1]['z']))
assert Out['actualContinuousTravelM']==R['travelMetres']
assert Out['rows'][1]['actualOriginalRevision']>Out['rows'][0]['actualOriginalRevision']
Out['complete']=len(Out['rows'])==2
Out['frozenPhotoAcceptance']=all(q['immutableOpticalGatePass'] for q in Out['rows'])
assert R['pass']==Out['frozenPhotoAcceptance']
print(json.dumps(Out,indent=2,allow_nan=False))
