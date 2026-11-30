"""Describe trained physical shoulders of the already-held rectangle; no retune/extra read."""
from pathlib import Path
import sys,json,hashlib
import numpy as np
from scipy.ndimage import maximum_filter
S=Path(sys.argv[1]);X=Path(sys.argv[2]);out=Path(sys.argv[3])
sha=lambda o:hashlib.sha256(o).hexdigest()
r0=S.joinpath('receipt.json').read_bytes();d0=X.read_bytes()
assert sha(r0)=='d519a337d165cef541726f654338c2227f6e38bd81d94faed06a99e45f441140'
assert sha(d0)=='75fa4d3584769ceb954a56698d6f425170f4209d8bbeb43d1c391d7b1989c916'
q=json.loads(r0)['windows']['93'];d=json.loads(d0);assert d['eligibleForDetachedWing'] is False
raw=S.joinpath(q['pairedBytes']).read_bytes();assert sha(raw)==d['rawSha']
h,w=q['shape'];Z,G=np.frombuffer(raw,'<f4').reshape(2,h,w).astype(float)
E,N=np.meshgrid(q['firstCell'][0]+np.arange(w),q['firstCell'][1]-np.arange(h))
uv=(np.stack([E,N],axis=-1)-np.array(d['nativeAxisOrigin']))@np.array(d['nativeBasis']).T
u,v=uv[...,0],uv[...,1];P=np.array(d['planLocal']);inside=np.zeros(u.shape,bool);dist=np.full(u.shape,np.inf)
for (x,z),(X,Y) in zip(P,np.roll(P,-1,axis=0)):
 dx,dz=X-x,Y-z
 if dz:inside^=((z>v)!=(Y>v))&(u<(v-z)*dx/dz+x)
 q=np.clip(((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz),0,1)
 dist=np.minimum(dist,np.hypot(u-x-q*dx,v-z-q*dz))
heldGrid=(np.floor(E/5).astype(int)+2*np.floor(N/5).astype(int))%4==0
train=inside&(dist>1.5)&(Z-G>=2.65)&(Z-G<=27)&~maximum_filter(heldGrid.astype(np.uint8),size=3,mode='nearest').astype(bool)
f=d['selectedTrainingFit'];R=np.array(f['upperRect']);lo=f['lowPlaneLocal'][0];hi=f['upperCap']
a,b=R.min(axis=0);c,e=R.max(axis=0);audit=[]
def summary(z):
 return {'n':int(len(z)),'absM_05_50_95':np.quantile(z,[.05,.50,.95]).tolist(),'matchedLow095':int(np.count_nonzero(np.abs(z-lo)<=.95))} if len(z) else {'n':0}
for name,along,trans,p,k,(q,n) in [('u min',u,v,a,-1,(b,e)),('u max',u,v,c,1,(b,e)),('v min',v,u,b,-1,(a,c)),('v max',v,u,e,1,(a,c))]:
 axis=(along-p)*k
 m=train&(trans>=q)&(trans<=n)
 audit.append({'face':name,'innerNear':summary(Z[m&(axis<=0)&(axis>=-2.75)]),
    'outerNear':summary(Z[m&(axis>0)&(axis<=2.75)]),'outerNext':summary(Z[m&(axis>2.75)&(axis<=5.5)]),
    'outerFarther':summary(Z[m&(axis>5.5)&(axis<=8.25)])})
got={'scope':'Read-only trained-cell descriptive audit of a frozen failed rectangle. Nothing inferred, selected or built.',
 'fitSha':sha(d0),'plateaus':[lo,hi],'profile':audit}
with out.open('x') as f:json.dump(got,f,indent=2);f.write('\n')
print(json.dumps(audit,indent=2))
