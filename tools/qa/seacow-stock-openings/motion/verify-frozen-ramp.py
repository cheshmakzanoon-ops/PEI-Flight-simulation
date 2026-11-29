#!/usr/bin/env python3
"""Independent reconstruction of all raw fixed stock-window ramp arms and violations."""
from pathlib import Path
from hashlib import sha256
import json,sys
from collections import Counter
import numpy as np
from PIL import Image
D=Path(sys.argv[1]);raw=D/'receipt.json';R=json.loads(raw.read_bytes())
K=("outside","mixedKeptChanged","fullKeptChanged","darkLuma","nearEndNotAnchor","farEndNotStock","outOfAnchors","unorderedAroundHalf")
A=('off','repeat','gainHalf','gainFull','keptA','keptB','roleA','roleB','rest')
d8=lambda a:a.astype(np.int16)
v=np.array([.2126,.7152,.0722]);ds=lambda a:(a@v)
N={'counters':{k:0 for k in K},'cases':[],'rows':[]}
clocks=[14,14.6,15.2,15.8,16.4,17.,17.6,18.2,18.8,19.4,20,20.6,21.2,21.8,22.4,23]
assert len(R['frames'])==len(clocks) and R['errors']==[]
for i,f in enumerate(R['frames']):
 assert clocks[i]<=f['pose']['time']<=clocks[i]+.14 and f['pose']['status']=='flying' and f['seal']
 ob,ab=[np.asarray(Image.open(D/f'{i}-{stem}.png').convert('RGBA')).reshape(-1,4)for stem in ['old','on']]
 assert ob.shape==ab.shape==(912000,4)
 H=lambda a:sha256(a.tobytes()).hexdigest()
 assert H(ob)==f['old']['RGBA'] and H(ab)==f['arms']['on']['RGBA']
 q={'old':ob,'on':ab}
 q0=[]
 for arm in A:
  with np.load(D/f'{i}-{arm}.npz',allow_pickle=False)as z:si,va=z['index'],z['replace']
  assert si.dtype.str=='<u4' and va.dtype.str=='|u1' and va.shape==(len(si),4)
  ni=si.astype(np.int64)
  assert np.all(np.diff(ni)>0) and 0<=ni.min(initial=0) and ni.max(initial=-1)<ob.shape[0]
  arr=ob.copy();arr[si]=va
  q[arm]=arr;q0.append((f[arm] if arm=='rest' else f['arms'][arm],H(arr)))
 for record,digest in q0:
  assert (record['calls'],record['tris'])==(f['old']['calls'],f['old']['tris']) and record['RGBA']==digest
 assert all(np.array_equal(ob[:,3],a[:,3])for a in q.values())
 assert all(np.array_equal(q[a],q[b])for a,b in [('old','off'),('old','rest'),('on','repeat')])
 old,live,half,full=[d8(q[a][:,:3])for a in ['old','on','gainHalf','gainFull']]
 ma,mb,ka,kb=[q[a][:,:3]for a in ['roleA','roleB','keptA','keptB']]
 r=(ma!=mb).any(1);retained=(ka!=kb).any(1);keptFull=(ka==[255,255,0]).all(1)&(kb==[255,0,255]).all(1)
 encoded=(ma[:,0]==255)&(mb[:,0]==0)&(ma[:,1:]==mb[:,1:]).all(1)
 z=ma[:,2];far=z>=200;near=z<30;inbetween=encoded & ~far & ~near
 delta=live-old;chg=(delta!=0).any(1);L=ds(delta);dh=ds(live-half)
 lo=np.minimum(old,full);hi=np.maximum(old,full)
 tests={
  'outside':chg&~r,
  'mixedKeptChanged':chg&retained&~keptFull,
  'fullKeptChanged':chg&keptFull,
  'darkLuma':encoded&(L<-.5),
  'nearEndNotAnchor':encoded&near&(live!=full).any(1),
  'farEndNotStock':encoded&far&chg,
  'outOfAnchors':encoded&((live<lo-1)|(live>hi+1)).any(1),
  'unorderedAroundHalf':inbetween&(((z<112)&(dh< -1))|((z>117)&(dh> 1))),
 }
 s={k:int(v.sum())for k,v in tests.items()}
 assert s=={k:f['scores'][k]for k in K}
 for k,n in s.items():
  N['counters'][k]+=n
  for i0 in map(int,np.flatnonzero(tests[k])):
   N['cases'].append({'gate':k,'time':f['pose']['time'],'screenColumnRow':[i0%1200,i0//1200],'index':i0,
    'rgba':{a:q[a][i0].tolist()for a in ['old','on','gainHalf','gainFull','keptA','keptB','roleA','roleB']},
    'newMinusOldEncodedLuma':float(L[i0]),'newMinusHalfEncodedLuma':float(dh[i0])})
 N['rows'].append({'t':f['pose']['time'],'changed':int(chg.sum()),'strong':int((np.max(np.abs(delta),axis=1)>2).sum()),
  'allChangedPixelsDarkerLuma':int((L<0).sum()),'allChangedPixelsSomeChannelDarkened':int((delta<0).any(1).sum()),
  'fullRetainedPanes':int(keptFull.sum()),'partlyRetained':int((retained&~keptFull).sum()),
  'restoredExactly':True,'calls':f['old']['calls'],'triangles':f['old']['tris']})
assert N['counters']==R['motionFailures'] and R['pass']==(bool(R['stableThreeBandCellIDs']) and not any(N['counters'].values()))
N['rawReceiptSHA256']=sha256(raw.read_bytes()).hexdigest();N['strictOriginalVerdict']='PASS' if R['pass'] else 'HOLD'
a,b=R['frames'][0]['pose'],R['frames'][-1]['pose'];travel=np.hypot(b['x']-a['x'],b['z']-a['z'])
assert abs(travel-R['travelM'])<1e-9
N['travelM']=float(travel);N['input']=R['input'];N['originalEncodedCohortIds']=list(map(int,R['stableThreeBandCellIDs']))
print(json.dumps(N,indent=2,allow_nan=False))
