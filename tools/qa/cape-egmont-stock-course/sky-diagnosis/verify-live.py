#!/usr/bin/env python3
"""Independent CPU recalc of archived paired Egmont native role frames and strict no-pad curtain support."""
import argparse,hashlib,json,gzip
from pathlib import Path
from PIL import Image
import numpy as np

KEYS=['old','off','subject-A','subject-B','control-A','control-B','sky-A','sky-B','curtain-A','curtain-B','clear-A','clear-B','restore']
W,H=1080,700
HSH=lambda b:hashlib.sha256(b).hexdigest()

def clip(v,n):
 o=[]
 if not len(v):return o
 a=v[-1];x=n@a
 for b in v:
  y=n@b
  if (x>=0)!=(y>=0):o.append(a+(b-a)*x/(x-y))
  if y>=0:o.append(b)
  a,x=b,y
 return o

def closed_projected(P,V,tri,kind):
 dt=np.float64 if kind=='f64' else np.float32
 P=np.array(P,dtype=dt).reshape(4,4,order='F')
 V=np.array(V,dtype=dt).reshape(4,4,order='F')
 xyz=np.concatenate((tri.astype(dt),np.ones(tri.shape[:2]+(1,),dtype=dt)),2)
 world=(xyz@V.T)@P.T
 field=np.zeros((H,W),bool)
 for t in world.astype('d'):
  q=list(t)
  for i in range(3):
   for s in (-1.,1.):
    n=np.zeros(4);n[3]=1;n[i]=s;q=clip(q,n)
  if len(q)<3:continue
  q=np.array(q)
  if (q[:,3]<=0).any():continue
  p=(q[:,:2]/q[:,3,None]*[1.,-1.]+1.)*[W/2,H/2]
  xx,yy=np.min(p,axis=0);x1,y1=np.max(p,axis=0)
  l,r=max(0,int(np.ceil(xx-1))),min(W-1,int(x1))
  t,b=max(0,int(np.ceil(yy-1))),min(H-1,int(y1))
  if r<l or b<t:continue
  X,Y=np.meshgrid(np.arange(l,r+1,dtype='d'),np.arange(t,b+1,dtype='d'))
  works=np.ones_like(X,dtype=bool)
  signed=sum(x*y1-y*x1 for (x,y),(x1,y1) in zip(p,np.roll(p,-1,axis=0)))
  if signed<0:p=p[::-1]
  for start,stop in zip(p,np.roll(p,-1,axis=0)):
   x,y=stop-start
   works&=x*(Y-start[1])-y*(X-start[0])+max(0.,x)+max(0.,-y)>=0.
  field[t:b+1,l:r+1]|=works
 return field
def exact_role(a,b,wanted):
 return (a[:,:,:3]==wanted).all(2)&(b[:,:,:3]==255-np.asarray(wanted)).all(2)
def screen(a,b,old):
 l=exact_role(a,b,[0,255,0]);w=exact_role(a,b,[255,0,0])
 h=exact_role(a,b,[255,255,0])
 flat=np.all(old[:,:,:3]==[201,210,216],axis=2)&(np.max(np.abs(a[:,:,:3].astype(np.int16)-b[:,:,:3].astype(np.int16)),2)<=2)&~h
 candidate=[]
 for x in range(W):
  landed=np.flatnonzero(l[:,x]);ocean=np.flatnonzero(w[:,x])
  if not len(landed):continue
  n=int(landed[-1]);below=ocean[ocean>n]
  if len(below):
   for y in range(n+1,int(below[0])):
    if flat[y,x]:candidate.append([x,y])
 return candidate,l,w,h

def run(raw,geom,partial):
 record=(raw/'receipt.json').read_bytes(); r=json.loads(record)
 assert r['begin']['sawTrusted'] and r['dispatch']['ready'] and r['dispatch']['mode']=='dispatch' and r['dispatch']['t']==0
 assert r['begin']['beginTimestamp']>0 and not r['errors']
 assert len(r['frames'])<=3 and (partial or r['pass'] and len(r['frames'])==3)
 g0=(geom/'GEOMETRY.json').read_bytes();g=json.loads(g0)
 curtains=[]
 for s in g['banks']:
  p=s['types']['position'];b=(geom/p['path']).read_bytes()
  assert HSH(b)==p['sha'];curtains.append(np.frombuffer(b,'<f4').reshape(-1,3,3))
 tris=np.concatenate(curtains)
 report=[]
 for i,f in enumerate(r['frames']):
  near=(420,535,820)[i]
  assert near<=f['distance']<near+6.5 and f['mode']=='flight' and f['route']=='cape-egmont-coastal-pass' and f['flight']['status']=='flying'
  im={}
  for arm in KEYS:
   q=(raw/f'{i}-{arm}.png').read_bytes();decoded=np.array(Image.open(raw/f'{i}-{arm}.png').convert('RGBA'))
   assert f['raw'][arm]=={'png':HSH(q),'rgba':HSH(decoded.tobytes())} and decoded.shape==(H,W,4)
   im[arm]=decoded
  old=im['old']
  assert all(np.array_equal(old,im[a])for a in ('off','clear-A','clear-B','restore'))
  assert all(np.array_equal(old[:,:,3],q[:,:,3])for q in im.values())
  assert f['skyRole']['source']==g['shaderProfiles'][f['skyRole']['profile']] and f['skyRole']['sampleCount']==4
  assert f['skyRole']['curtain']['vertices']==len(tris)*3
  assert f['skyRole']['curtain']['P']==g['banks'][0]['types']['position']['sha'] and f['skyRole']['curtain']['UV']==g['banks'][0]['types']['uv']['sha']
  for a,color in [('clear-A',[1,0,1]),('clear-B',[0,1,0])]:
   q=f['clearRoleState'][a]
   assert q['logical']==color and np.max(abs(np.array(q['during'][:3])-color))<=1e-6
   assert q['before']==q['after'] and q['during'][3]==q['before'][3]
  z=f['landSeal'];assert z['fullP']==g['ground']['P'] and z['seams']==g['ground']['seams']
  assert all(z[k]==g['ground'][k] for k in ('N','UV','E','world','coreP'))
  rows,land,water,hull=screen(im['control-A'],im['control-B'],old)
  marked=np.logical_or.reduce((land,water,hull))
  assert not marked.any() or np.all(old[:,:,3][marked]==255)
  Q=f['queues'];base=Q['old'];box=f['scope']['draws']
  assert f['scope']['matched'] and len(base)==box
  assert HSH(json.dumps(base,separators=(',',':')).encode())==f['scope']['queue']
  for arm in KEYS:
   row=Q[arm];assert len(row)==len(base)
   role={'sky'} if arm.startswith('sky-') else {'curtain'} if arm.startswith('curtain-') else {'owner'} if arm.startswith('subject-') else {'land','water','hull'} if arm.startswith('control-') else set()
   for oldq,newq in zip(base,row):
    assert oldq[:4]==newq[:4]
    if oldq[0] in role:assert newq[4]>0 and newq[4]!=oldq[4] and newq[5]>0
    else:assert oldq==newq
  for n in ('sky','curtain'):
   a,b=im[n+'-A'],im[n+'-B']
   d=a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')
   assert ((d[:,:,0]>=0)&(d[:,:,1]<=0)&(d[:,:,2]>=0)).all()
   assert not ((a!=old).any(2)&marked).any() and not ((b!=old).any(2)&marked).any()
  sky=exact_role(im['sky-A'],im['sky-B'],[255,0,255])
  skyAny=(im['sky-A']!=im['sky-B']).any(2)
  bAny=(im['curtain-A']!=im['curtain-B']).any(2)
  box=np.where(bAny)
  spill={}
  for fmt in ('f64','f32-sequential'):
   clipped=closed_projected(f['projection'],f['viewMatrix'],tris,fmt)
   outside=int((bAny&~clipped).sum())
   spill[fmt]={'projected':int(clipped.sum()),'markerOutside':outside}
   assert not outside, (fmt,[a[:10].tolist() for a in np.where(bAny&~clipped)])
  x,y=np.array(rows,dtype='i').reshape(-1,2).T
  q=f['registeredSlit']
  assert q['pixels']==rows and q['n']==len(rows)
  assert q['pureSky']==int(sky[y,x].sum()) and q['skyAny']==int(skyAny[y,x].sum()) and q['curtainAny']==int(bAny[y,x].sum())
  report.append({'window':i,'distance':f['distance'],'t':f['flight']['time'],
    'profile':f['skyRole']['profile'],'draws':len(base),'readbacks':len(im),'unchangedPureLandWaterHull':[int(s.sum())for s in (land,water,hull)],
    'sameRGBAOffClearAndRestore':True,'nativeCurtainSupport':spill,'nativeCurtainAny':int(bAny.sum()),
    'bracketCandidates':len(rows),'pureOriginalSky':int(sky[y,x].sum()),
    'anyOriginalSky':int(skyAny[y,x].sum()),'anyOriginalCurtain':int(bAny[y,x].sum()),'anySimpleClear':0})
 return {'viewOnly':True,'scope':'Independent original-pixel sky/curtain/simple-clear attribution. Does not endorse shoreline alteration or authoring based on this color.',
  'archivedReceiptSHA256':HSH(record),'geometrySHA256':HSH(g0),'complete':r['pass'] and len(report)==3,'frames':report}

if __name__=='__main__':
 a=argparse.ArgumentParser(description=__doc__)
 a.add_argument('raw',type=Path);a.add_argument('geometry',type=Path);a.add_argument('--partial',action='store_true')
 ns=a.parse_args(); print(json.dumps(run(ns.raw,ns.geometry,ns.partial),indent=2))
