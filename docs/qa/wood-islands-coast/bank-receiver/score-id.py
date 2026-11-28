"""Decode stock real-geometry gl_VertexID counts without inferring physical sediment type."""
from pathlib import Path
from hashlib import sha256
import json,sys
import numpy as np
from PIL import Image
r=Path(sys.argv[1]);rd=json.loads(r.read_bytes());assert rd['status'].startswith('CAPTURED')
A=np.array([227,34,107]);B=np.array([23,177,237]);d=A-B
sha=lambda data:sha256(data).hexdigest()
def bytes_(z):
 p=r.parent/z['file'];v=p.read_bytes();assert len(v)==z['bytes'] and sha(v)==z['sha256'];return v
def images(w,k):
 z=w['images'][k];bytes_(z);im=np.asarray(Image.open(r.parent/z['file']).convert('RGBA'),np.int16);assert im.shape==(760,1200,4)
 return im
def sample(w,n,base):
 a,b=(images(w,n+s) for s in 'AB')
 for v in [a,b]:assert (v[:,:,3]==base[:,:,3]).all() and (v[:532]==base[:532]).all() and (v[:,272:]==base[:,272:]).all()
 a,b,base=(v[532:,:272,:]for v in [a,b,base]);q=np.stack([(abs(4*(a[:,:,:3]-b[:,:,:3])-d*n)<=4).all(2)for n in range(5)])
 assert (q.sum(0)==1).all()
 c=q.argmax(0);assert (a[c==4,:3]==A).all() and (b[c==4,:3]==B).all() and (a[c==0]==base[c==0]).all() and (b[c==0]==base[c==0]).all()
 return c
pins={200:'4e9f7f5e8253f0b1acb39705eeb99398b8b428a6d475c259e5416c9eebcc7a2c',201:'c2e516b439094f2793b338f309b1e667fcc62b599085ca07416e651e1c5b8fea',202:'0691a912c45135f3b5d0749938159c163a270c68f086a1c6e15e6931028b934a'}
results=[]
for i,w in enumerate(rd['windows']):
 assert w['images']['original']==w['images']['restore']
 if i==2:
  assert all(v==w['images']['original']for v in w['images'].values())
  results.append({'travelM':w['travel'],'allNativeImagesOld':True});continue
 wire=w['wire']['curtain'];P=bytes_(wire);assert sha(P)=='3e848215861b27b541d5dadec127a88ab66b1d420a7e785041902dbe76cf8107'
 for j,dig in pins.items():assert sha(P[6*12*j:6*12*(j+1)])==dig
 base=images(w,'original');owner=sample(w,'curtain',base);parts={};programs={}
 original=w['record']['original']['curtain'];assert original['count']==1338 and original['index'] is None
 assert original['shaders']['35633']['sha256']=='72e1da7cac2a32e96518629525e9721b89851dfed91cc536af1beb77ee47d36d' and original['shaders']['35632']['sha256']=='479322c3a7dfcf15ed1499346f673baa2bd78a83f22ab06adc67fa02770f6a8a'
 for j in [200,201,202,-1]:
  name='quad'+(str(j) if j>=0 else 'other')
  for ab in 'AB':
   l=name+ab;p=w['record'][l]['curtain']
   assert p['count']==1338 and p['index'] is None and p['actualQuadSelector']==j
   assert p['uniforms']==original['uniforms'] and w['orderReceipt'][l]['oldDrawCount']==w['orderReceipt']['original']['oldDrawCount']
   v,f=(bytes_(p['shaders'][stage])for stage in ('35633','35632'))
   assert b'qaWoodSourceQuad=gl_VertexID/6;' in v and b'qaWoodQuadSelector == qaWoodSourceQuad' in f and b'qaWoodSourceQuad<200||qaWoodSourceQuad>202' in f
   programs[str(j)]=[sha(v),sha(f)]
  parts[name]=sample(w,name,base)
 assert np.array_equal(sum(parts.values()),owner)
 if i==0:assert owner.sum()>=500
 results.append({'travelM':w['travel'],'sourceCurtainSamples':int(owner.sum()),'sourceCurtainPurePixels':int((owner==4).sum()),
  'everyPixelPartitionsExactly':True,'parts':{n:{'samples':int(v.sum()),'purePixels':int((v==4).sum()),'pixelsAny':int((v>0).sum())}for n,v in parts.items()},'allGlobalLinkedIDProgramPairs':programs})
print(json.dumps({'scope':'Geometry proof only: old actual vertex-address ranges, not a material survey, adopted art or new terrain.','receiptSHA256':sha(r.read_bytes()),'fixedSourceSixPositionHashes':pins,'windows':results},indent=2))
