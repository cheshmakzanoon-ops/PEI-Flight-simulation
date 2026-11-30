"""Gross aperture screen sizes at the two unchanged old native camera uniforms; no shading."""
from pathlib import Path
import gzip,hashlib,json,sys
import numpy as np
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p,h=None):
 b=Path(p).read_bytes()
 if h:assert sha(b)==h
 return json.loads(b)
R=load('OWNERS.json','c507283fba21e6cfb58673bc823612c7a7f1a30b58918e72ed7b99f8f79f3732')
G=load('GEOMETRY.json','587089b7143a16bd276b6bb413f305bd0d2efe98293a0fef39690e48c5668984')
W=Path(sys.argv[1]).read_bytes();assert sha(W)=='0d29c95c86b29b22426401767b70228c0a68dc138a4f1bb425c1a7d98bfdfcf4'
T=json.loads(gzip.decompress(W))
P=[np.asarray(z['lens']['projection']).reshape(4,4).T for z in T['oldFrames']]
V=[np.asarray(z['lens']['inverse']).reshape(4,4).T for z in T['oldFrames']]
M=np.asarray(T['model'],dtype='f4').reshape(4,4).T.astype('d')
A=[]
for q,f in zip(R['owners'],G['authoredOutput'],strict=True):
 assert q['i']==f['own'];X=np.asarray(q['old']['position']).reshape(-1,3)
 O=X[0].copy();t=X[5]-O;t[1]=0;t/=np.linalg.norm(t);n=t[[2,1,0]]*[1,0,-1]
 rs=[]
 for p,v in zip(P,V,strict=True):
  c=[]
  def xy(bounds,depth):
   x,y,X,Y=bounds
   K=[]
   for u,w in [(x,y),(X,y),(X,Y),(x,Y)]:
    a=O+u*t+depth*n;a[1]=w
    K.append(a)
   Z=(p@v@M@np.c_[K,np.ones(4)].T).T
   assert (Z[:,3]>.08).all()
   F=(Z[:,:2]/Z[:,3,None]*[1,-1]+1)*[600,380]
   l=np.linalg.norm(F-np.roll(F,-1,axis=0),axis=1)
   return [min(l[0],l[2]),min(l[1],l[3])]
  for i,h in enumerate(f['cavities']):
   c.append({'illustratedOpening':i,'outerMinSidesPx':xy(h['outer'],0.),
    'wholeInsetGlazingMinSidesPxBeforeStile':xy(h['final'],-h['setbackM'])})
  rs.append({'projectedOpeningSizes':c,'openingWidthMinMaxPx':[min(m['outerMinSidesPx'][0]for m in c),max(m['outerMinSidesPx'][0]for m in c)]})
 A.append({'i':q['i'],'exactOldProjectedSizes':rs,'notNativeOpticalCoverage':True})
print(json.dumps({'scope':'Rough geometrical screen lengths for original author apertures on unchanged prior original-only flight; not device coverage or lighting.',
 'wallDepthAndTriangleRanges':'GEOMETRY.json','projectionKeys':['31812 original GL draw P/M/V local checked by prior original capture'],
 'rows':A},indent=2))
