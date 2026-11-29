from pathlib import Path
from PIL import Image
from hashlib import sha256
from scipy.ndimage import binary_dilation
import numpy as np
import sys,json
root,dest=map(Path,sys.argv[1:]);raw=(root/'receipt.json').read_bytes()
r=json.loads(raw)['routes']['souris-waterfront-pass']
assert not r['errors'] and not r.get('hold') and set(r['frames'])=={'536','561'}
W,H=1080,700
def digest(p):return sha256(p).hexdigest()
def arr(x):
 p=root/x['asset'];assert digest(p.read_bytes())==x['pngSHA256']
 b=np.asarray(Image.open(p).convert('RGBA'))
 assert b.shape==(H,W,4) and digest(b[::-1].tobytes())==x['sha']
 return b
def square_mask(q):
 old=np.zeros((H,W),bool)
 for v in q.reshape(2,3,2):
  u=np.roll(v,-1,axis=0);s=np.sum(v[:,0]*u[:,1]-v[:,1]*u[:,0])
  assert abs(s)>0.001
  lo=np.maximum([0,0],np.floor(v.min(axis=0)-1).astype(int))
  hi=np.minimum([W-1,H-1],np.ceil(v.max(axis=0)).astype(int))
  if np.any(lo>hi):continue
  xx,yy=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5)
  ax=np.c_[-(u-v)[:,1],(u-v)[:,0]]*np.sign(s)
  w=np.sum(v*ax,axis=1)-.5*np.sum(np.abs(ax),axis=1)-1e-9
  z=(xx+.5>=v[:,0].min())&(xx-.5<=v[:,0].max())&(yy+.5>=v[:,1].min())&(yy-.5<=v[:,1].max())
  for a,k in zip(ax,w):z&=xx*a[0]+yy*a[1]>=k
  old[lo[1]:hi[1]+1,lo[0]:hi[0]+1]|=z
 return old
out={}
for k,f in r['frames'].items():
 m=f['old'];old=arr(m);d=f['arms'];a,b,c,z=[arr(d[x]) for x in ('neutral','frontA','frontB','restore')]
 assert m['native']['args']==[4,34203,5123,0] and f['ranges']==[4890,4896]
 assert all(x['actual']['w']==m['native']['args'] and x['actual']['sameOriginalGpuBuffers'] for x in d.values())
 assert [d[x]['actual']['mode'] for x in ('neutral','frontA','frontB','restore')]==[-1,0,1,-2]
 p,v=[np.array(m[x]).reshape(4,4).T for x in ('P','V')]
 pos=np.array(f['frontWorld'],dtype=float);C=(p@v@np.c_[pos,np.ones(len(pos))].T).T
 assert (C[:,3]>0).all()
 q=C[:,:2]/C[:,3,None];uv=np.c_[540*(1+q[:,0]),350*(1-q[:,1])]
 support=square_mask(uv);margin=binary_dilation(support,structure=np.ones((3,3),bool))
 mark=(b[:,:,:3]==[255,0,255]).all(axis=2)&(c[:,:,:3]==[0,255,0]).all(axis=2)
 change=np.any((b[:,:,:3]!=old[:,:,:3])|(c[:,:,:3]!=old[:,:,:3]),axis=2)
 x={'distance':m['d'],'pure':int((mark&support).sum()),'originalFullAlphaExact':bool(np.all(old[:,:,3]==b[:,:,3]) and np.all(old[:,:,3]==c[:,:,3])),
  'pureOutside':int((mark&~support).sum()),'anyOutsideNominal':int((change&~support).sum()),
  'anyOutsidePlusOne':int((change&~margin).sum()),'neutralRestoreExact':bool(np.array_equal(a,old) and np.array_equal(z,old))}
 x['pass']=x['pure']>=350 and x['originalFullAlphaExact'] and x['pureOutside']==x['anyOutsidePlusOne']==0 and x['neutralRestoreExact'];out[k]=x
out={'scope':'Only actual original Main Street front visibility, not roof, new art, or broad façade scope.',
 'receiptSHA256':digest(raw),'bothPass':all(x['pass'] for x in out.values()),'cuts':out}
dest.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
raise SystemExit(0 if out['bothPass'] else 2)
