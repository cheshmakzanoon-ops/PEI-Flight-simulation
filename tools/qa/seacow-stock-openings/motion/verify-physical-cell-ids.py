#!/usr/bin/env python3
"""Independent UV + world exact clip support of temporal cell IDs; not shader/timing."""
from collections import Counter
import argparse,gzip,json,re
from pathlib import Path
from hashlib import sha256
import numpy as np
from PIL import Image
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('native',type=Path,help='Raw motion directory, or compact .json.gz capsule')
parser.add_argument('charts',type=Path,help='With emit-stock-wall-cells.mjs')
parser.add_argument('--write-capsule',type=Path,help='Write only candidate indices/codes and camera matrices from raw')
arg=parser.parse_args();D=arg.native;C=arg.charts
J=lambda p:json.loads(p.read_bytes());H=lambda p:sha256(p.read_bytes()).hexdigest()
tracks=J(C);A=tracks['charts']
clocks=[14,14.6,15.2,15.8,16.4,17.,17.6,18.2,18.8,19.4,20,20.6,21.2,21.8,22.4,23]
capsuleSchema='pei-seacow-ordinary-stock-motion-cell-candidates-1'
hexSeal=lambda s:isinstance(s,str) and re.fullmatch('[0-9a-f]{64}',s)
assert len(A)==12 and [v['number']for v in A]==list(range(12))
P='722eb2c57d050bc66d7a36ae7a9973f280d450919fca0b8c2e678ebebfec9f15'; U='eb121db1ddeb6982d5df0d4ae5e0df7288d96a569d61287c8983e67d956207c3'
assert tracks['pins']['position']==P and tracks['pins']['uv']==U
assert tracks['index']=='0afab496fb026de5698b8726db8c515f2828fbbf3b3d53e7ab42e51826f4382e'
def clip(a,fn):
 q=[]
 for b,c in zip(a,a[1:]+a[:1]):
  x,y=fn(b),fn(c)
  if x>=0:q.append(b)
  if (x<0)!=(y<0):q.append(b+(c-b)*(x/(x-y)))
 return q
def area(L):
 if len(L)<3:return 0.
 q=np.asarray(L); q=q-q[0];return .5*abs(float(q[:,0]@np.roll(q[:,1],-1)-q[:,1]@np.roll(q[:,0],-1)))
uv=[]
for r in A:
 i,tag=r['number'],r['tag'];j=tag>>5;mask=tag&31
 for c in range(5):
  if not (mask&(1<<c)):continue
  k=i*5+c+1
  for f in r['faces']:
   pts=[np.asarray(q)for q in f]
   for p,d,s in [(3,c,1),(3,c+1,-1),(4,j,1),(4,j+1,-1)]:
    pts=clip(pts,lambda a:s*(a[p]-d))
   if len(pts)>2:uv.append((k,pts))
def polys(M):
 out=[]
 for k,t in uv:
  q=[M@np.r_[a[:3],1.]for a in t]
  for u in range(3):
   for s in (-1,1):q=clip(q,lambda a:a[3]+s*a[u])
  if len(q)<3:continue
  pp=np.stack(q);pp=(.5+pp[:,:2]/pp[:,3,None]*[.5,-.5])*[1200,760]
  if area(pp)>1e-10:out.append((k,list(pp),pp.min(0),pp.max(0)))
 return out
def read_arm(i,s,base,f):
 with np.load(D/f'{i}-{s}.npz',allow_pickle=False)as n:idx,x=n['index'],n['replace']
 assert idx.shape==(len(idx),)and x.shape==(len(idx),4)and idx.dtype.str=='<u4' and x.dtype.str=='|u1'
 assert np.all(np.diff(idx.astype(np.int64))>0)
 a=base.copy();a[idx]=x
 assert sha256(a.tobytes()).hexdigest()==f['arms'][s]['RGBA'];return a
def from_native():
 report=D/'receipt.json'
 m=J(report)
 assert m['errors']==[] and 0<=len(m['frames'])<=len(clocks)
 capsule={'schema':capsuleSchema,'rawReceiptSHA256':H(report),'frames':[]}
 for i,f in enumerate(m['frames']):
  old=D/f'{i}-old.png';a=np.array(Image.open(old).convert('RGBA')).reshape(-1,4)
  assert a.shape==(912000,4) and sha256(a.tobytes()).hexdigest()==f['old']['RGBA']
  o,p=[read_arm(i,r,a,f)for r in ('roleA','roleB')]
  full=(o[:,0]==255)&(p[:,0]==0)&(o[:,1]==p[:,1])&(o[:,2]==p[:,2])
  q={'simSeconds':f['pose']['time'],'view':f['view'],'projection':f['projection'],
   'fullEncodedCandidates':np.column_stack((np.flatnonzero(full),o[full,1],o[full,2])).tolist()}
  assert len(q['fullEncodedCandidates'])==f['scores']['full']
  capsule['frames'].append(q)
 if arg.write_capsule:
  with arg.write_capsule.open('xb') as fp:
   fp.write(gzip.compress((json.dumps(capsule,sort_keys=True,separators=(',',':'))+chr(10)).encode(),compresslevel=9,mtime=0))
 return capsule
if D.is_dir():
 m=from_native()
else:
 assert arg.write_capsule is None
 with gzip.open(D,'rt')as f:m=json.load(f)
assert set(m)=={'schema','rawReceiptSHA256','frames'} and m['schema']==capsuleSchema and hexSeal(m['rawReceiptSHA256'])
assert 0<=len(m['frames'])<=len(clocks)
rows=[];all_unique=[Counter(),Counter(),Counter()]
for i,f in enumerate(m['frames']):
 assert set(f)=={'simSeconds','view','projection','fullEncodedCandidates'}
 assert clocks[i]<=f['simSeconds']<=clocks[i]+.14
 values=np.array(f['fullEncodedCandidates'],dtype=np.int64).reshape(-1,3)
 ii,c,code=values.T
 assert len(ii)<=912000 and np.all(np.diff(ii)>0) and 0<=ii.min(initial=0) and ii.max(initial=-1)<912000
 assert np.all((1<=c)&(c<=60)) and np.all((0<=code)&(code<=255))
 bands=np.searchsorted([30,200],code,side='right')
 coords=np.column_stack((ii%1200,ii//1200))
 V=np.array(f['view']).reshape(4,4,order='F')
 Pj=np.array(f['projection']).reshape(4,4,order='F')
 assert np.all(np.isfinite(V)) and np.all(np.isfinite(Pj))
 T=Pj@V
 variants=[set()for _ in range(len(coords))]
 for ci,L,mn,mx in polys(T):
  cs=np.flatnonzero(np.all(coords<=mx,axis=1)&np.all(coords+1>=mn,axis=1))
  for n in cs:
   x,y=coords[n];close=list(L)
   for v,z,g in [(0,x,1),(0,x+1,-1),(1,y,1),(1,y+1,-1)]:close=clip(close,lambda q:g*(q[v]-z))
   if area(close)>1e-10:variants[n].add(ci)
 exact=np.array([len(s)==1 and k in s for k,s in zip(c,variants)],dtype=bool)
 source_miss=np.array([k not in s for k,s in zip(c,variants)],dtype=bool)
 alias_count=np.array([len(s)>1 for s in variants],dtype=bool)
 ctr=[Counter(c[(bands==b)&exact].tolist())for b in range(3)]
 for h,x in zip(all_unique,ctr):
  h.update(k for k,n in x.items()if n>=2)
 rows.append({'t':f['simSeconds'],'purePair':len(c),'claimedCellNoExactProjection':int(source_miss.sum()),
  'multiplePossibleEncodedCells':int(alias_count.sum()),'exactProjectedOnlyOriginalClaimedCell':int(exact.sum()),
  'uniqueByBand':[int(np.count_nonzero(exact&(bands==b)))for b in range(3)],
  'uniqueCohortIdsByBand':[[k for k,n in sorted(z.items())if n>=2]for z in ctr]})
allids=sorted(k for k in set().union(*all_unique) if min(c[k]for c in all_unique)>=3)
print(json.dumps({'scope':'Conservative physical original face and exact UV window cell only, no timing/lifecycle/art approval. Geometry ambiguity rejected.',
 'rawReceiptSHA256':m['rawReceiptSHA256'],'stockChartSHA256':H(C),'expectedFrames':16,'actualFrames':len(rows),'allThreeBandsSameUniqueCellIds':allids,'sufficientCellIdentityEvidenceForAllBands':len(rows)==16 and bool(allids),
 'rows':rows},indent=2,allow_nan=False))
