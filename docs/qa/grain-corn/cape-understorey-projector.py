"""Independent screen-space upper bound from native P/E and the exact signed R8 bytes.

The support is conservative, not a visual grade: a bilinear contributor anywhere in
the pixel is allowed. It cannot accept a marker or authored pixel outside every
old stock triangle and every signed source contributor.
"""
from pathlib import Path
import hashlib,json,math,sys
import numpy as np
from PIL import Image
R,T=map(Path,sys.argv[1:])
raw=T.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='2a1ab8e60b60696c2b6136db8062ace0f38f4184b3d6fdb3ef87781d4fe2ff61'
board=np.frombuffer(raw,np.uint8).reshape(63,45)
w,h=1200,760
x0,z0=-5929*4,-857*4
pad=.004
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(item):
 data=(R.parent/item['file']).read_bytes();assert len(data)==item['bytes'] and sha(data)==item['sha256'];return data
def bound(poly,axis,level,direction):
 n=len(poly)
 if n==0:return poly
 values=[direction*(v[axis]-level) for v in poly]
 out=[]
 for j,a in enumerate(poly):
    b=poly[(j+1)%n];v,q=values[j],values[(j+1)%n]
    if v>=0:out.append(a)
    if (v>=0)!=(q>=0):out.append(a+(b-a)*(v/(v-q)))
 return out
def scan(poly,screen):
 if len(poly)<3:return
 a=np.asarray(poly)
 ox=max(0,math.floor(float(a[:,0].min())-.8)); ux=min(w,math.ceil(float(a[:,0].max())+.8))
 oy=max(0,math.floor(float(a[:,1].min())-.8)); uy=min(h,math.ceil(float(a[:,1].max())+.8))
 if ox>=ux or oy>=uy:return
 Y,X=np.ogrid[oy+.5:uy+.5,ox+.5:ux+.5]
 up=np.ones((uy-oy,ux-ox),bool);down=up.copy()
 for i,(x,y) in enumerate(a):
  dx,dy=a[(i+1)%len(a)]-[x,y]
  side=dx*(Y-y)-dy*(X-x);guard=.56*(abs(dx)+abs(dy))+1e-5
  up&=side>=-guard;down&=side<=guard
 screen[oy:uy,ox:ux]|=up|down
def image(f,k):
 b=f['images'][k];blob(b)
 return np.asarray(Image.open(R.parent/b['file']).convert('RGBA'))
r=json.loads(R.read_text())
for i,f in enumerate(r['windows']):
 B=f['arrays']; record=f['native']['original']
 p=np.frombuffer(blob(B['position']),'<f4').reshape(-1,3).astype(float)
 E=np.frombuffer(blob(B['index']),'<u2').reshape(-1,3)
 assert len(p)==12769 and E.shape==(25088,3)
 matrix=lambda k:np.array(record['matrices'][k],float).reshape(4,4,order='F')
 m,v,c=map(matrix,('modelMatrix','viewMatrix','projectionMatrix'))
 hv=(m@np.c_[p,np.ones(len(p))].T).T
 assert np.array_equal(hv[:,3],np.ones(len(p)))
 s=np.zeros((h,w),bool)
 Q=hv[E,:3]
 lo=Q.min(1);hi=Q.max(1)
 world=[]
 signed_texels=np.argwhere(board>=65)
 for j in np.argwhere((hi[:,0]>=x0-pad)&(lo[:,0]<=x0+4*45+pad)&(hi[:,2]>=z0-pad)&(lo[:,2]<=z0+4*63+pad)).ravel():
  q=Q[j]
  zz,xx=signed_texels.T
  # GL linear filtering support extends one texel width from its center.
  lx=np.maximum(x0,x0+4*(xx-.5))-pad
  hx=np.minimum(x0+4*45,x0+4*(xx+1.5))+pad
  lz=np.maximum(z0,z0+4*(zz-.5))-pad
  hz=np.minimum(z0+4*63,z0+4*(zz+1.5))+pad
  touch=(lx<=hi[j,0])&(hx>=lo[j,0])&(lz<=hi[j,2])&(hz>=lo[j,2])
  for a,b,d,e in zip(lx[touch],hx[touch],lz[touch],hz[touch]):
   clipped=bound(bound(bound(bound(q,0,a,1),0,b,-1),2,d,1),2,e,-1)
   if len(clipped)<3:continue
   q3=np.asarray(clipped);q4=(c@v@np.c_[q3,np.ones(len(q3))].T).T
   world.extend(q4[:,3].tolist())
   near_w=bound(q4,3,.08,1)
   if len(near_w)<3:continue
   f2=np.asarray(near_w)
   xy=f2[:,:2]/f2[:,3,None]
   scan((xy*.5+.5)*[w,-h]+[0,h],s)
 assert world
 stock,art,red,blue=(image(f,k)for k in ['original','authored','red','blue'])
 rmark=(red[:,:,:3]!=blue[:,:,:3]).any(2)
 modified=(stock!=art).any(2)
 record={'phase':i,'travel':f['travel'],'possibleScreenPixelsConservative':int(s.sum()),
         'largestSignedGroundClipWWith4mmGuard':max(world),'outsideSignedReceiverProjectedMark':int((rmark&~s).sum()),
         'outsideSignedReceiverProjectedArt':int((modified&~s).sum())}
 print(json.dumps(record),flush=True)
 assert not record['outsideSignedReceiverProjectedMark'] and not record['outsideSignedReceiverProjectedArt']
 if i==2:assert not s.any() and max(world)<-.12
