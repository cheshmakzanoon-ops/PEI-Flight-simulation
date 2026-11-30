"""Independent geometry and decoded native old-wall analysis. No game/browser imports."""
import argparse,hashlib,itertools,json,math
from pathlib import Path
import numpy as np
from PIL import Image
if not __debug__:raise RuntimeError('Assertions are mandatory for the sealed score')
WIDTH,HEIGHT=1080,640
LAYOUT=(HEIGHT,WIDTH)
PHASES=('original','neutral','roleA','roleB','negativeA','negativeB','restore')
CORNERS=((0,0),(1,0),(0,1),(1,1))
H=lambda a:hashlib.sha256(a).hexdigest()
def f(root,row,digest='sha256'):
 p=root/row['file']
 assert p.resolve().is_relative_to(root)and p.is_file()and not p.is_symlink()
 raw=p.read_bytes();assert H(raw)==row[digest]
 return raw
def col(x):
 a=np.asarray(x,dtype=np.float64)
 assert a.shape==(16,)and np.isfinite(a).all()
 return a.reshape((4,4),order='F')
def frustum(vertices):
 p=np.asarray(vertices,dtype=np.float64)
 for i,s in itertools.product(range(3),[-1,1]):
  if len(p)<3:return np.empty((0,4))
  a=p[-1];da=a[3]+s*a[i];o=[]
  for b in p:
   db=b[3]+s*b[i]
   if (da<0)!=(db<0):o.append(a+(b-a)*(da/(da-db)))
   if db>=0:o.append(b)
   a,da=b,db
  p=np.asarray(o)
 return p
def viewport(p):
 assert np.all(p[:,3]>0.)
 return (p[:,:2]/p[:,3:4]*np.array([.5,-.5])+.5)*np.array([WIDTH,HEIGHT])
def extent(r):
 return max(0,int(np.floor(np.min(r[:,0])))),max(0,int(np.floor(np.min(r[:,1])))),min(WIDTH,int(np.ceil(np.max(r[:,0])))),min(HEIGHT,int(np.ceil(np.max(r[:,1]))))
def raster(poly,any_hit,full=None,depth=None,depthplane=None):
 if len(poly)<3:return
 b=extent(poly);x0,y0,x1,y1=b
 if x1<=x0 or y1<=y0:return
 nxt=np.roll(poly,-1,axis=0);edge=nxt-poly
 area=np.sum(poly[:,0]*nxt[:,1]-nxt[:,0]*poly[:,1])
 if abs(area)<1e-11:return
 e=np.sign(area)*edge
 X,Y=np.meshgrid(np.arange(x0,x1,dtype=np.float64),np.arange(y0,y1,dtype=np.float64))
 inside=np.ones(X.shape,dtype=bool);intersect=inside.copy()
 boxIncludeX=np.maximum(0,e[:,0])+np.maximum(0,-e[:,1])
 boxExcludeX=np.minimum(0,e[:,0])+np.minimum(0,-e[:,1])
 for i,(ux,uy)in enumerate(e):
  q=ux*(Y-poly[i,1])-uy*(X-poly[i,0])
  inside&=(q+boxExcludeX[i]>1e-9) # boundary-touch never a fully verified square
  intersect&=(q+boxIncludeX[i]>=-1e-9)
 # Necessary separating-axis condition. The extent check is the other
 # two axes (pixel x and y). No image-space dilation or target padding.
 any_hit[y0:y1,x0:x1]|=intersect
 if full is not None:full[y0:y1,x0:x1]|=inside
 if depth is not None:
  alpha,beta,gamma=depthplane
  near=alpha*X+beta*Y+gamma
  inv=near+min(0,alpha)+min(0,beta)
  valid=inside&(inv>0)
  d=depth[y0:y1,x0:x1]
  dst=np.zeros_like(d)
  np.divide(1.,inv,out=dst,where=valid)
  np.maximum(d,dst,out=d)
def radial_clip(world,eye,radius,definite=False):
 # Old bind compares genuine horizontal XZ. Evaluate a convex polygon on the
 # 3D original plane before project. Outer lanes contain the circle (plus
 # limited f32 allowance); inner lanes fit all the way inside. Neither
 # adds an image-space halo.
 a=np.asarray(world,dtype=np.float64)
 if eye is None:return a
 center=np.array([eye[0],eye[2]])
 off=a[:,[0,2]]-center
 r=radius-.045 if definite else radius+.045
 if np.all((off*off).sum(1)<=r*r):return a
 lo=off.min(0);hi=off.max(0)
 nearest=np.maximum(lo,np.maximum(-hi,0))
 if nearest@nearest>(radius+.055)**2:return np.empty((0,4))
 order=512
 angles=(np.arange(order)+.25)*2*math.pi/order
 axes=np.column_stack([np.cos(angles),np.sin(angles)])
 if definite:r*=math.cos(math.pi/order)
 for n in axes:
  if len(a)<3:return np.empty((0,4))
  values=r-(a[:,[0,2]]-center)@n
  if np.all(values>=0):continue
  rr=[];last=a[-1];d=values[-1]
  for k,one in enumerate(a):
   e=values[k]
   if (d<0)!=(e<0):rr.append(last+(one-last)*(d/(d-e)))
   if e>=0:rr.append(one)
   d=e;last=one
  a=np.array(rr)
 return a

def target_plan(P,V,M,points,faces,eye=None,definite=False,modelview=None):
 modelview=V@M if modelview is None else modelview
 invM=np.linalg.inv(M)
 near=[]
 for a,z,code in faces:
  for i in range(a,z,3):
   possible=radial_clip((M@points[i:i+3].T).T,eye,425.,definite)
   if len(possible)>=3:near.append(((invM@possible.T).T,code))
 shape=(1,*LAYOUT)
 seen=[];every=[];ranges=[]
 for kernel in ('f64','right','left'):
  Q,R=(k.astype(np.float32) if kernel!='f64' else k for k in (P,modelview))
  edge=np.zeros(shape,dtype=bool);solid=edge.copy();far=np.zeros(LAYOUT,dtype=np.float64)
  for positions,code in near:
   X=positions.astype(Q.dtype).T
   c=frustum(((Q@R)@X).T if kernel=='left' else (Q@(R@X)).T)
   if len(c)<3:continue
   xy=viewport(c)
   B=np.column_stack((xy,np.ones(len(xy))))
   v=np.linalg.lstsq(B,1./c[:,3],rcond=None)[0]
   raster(xy,edge[code-1],solid[code-1],far,v)
  seen.append(edge);every.append(solid);ranges.append(far)
 return np.logical_or.reduce(seen),np.logical_and.reduce(every),np.maximum.reduce(ranges)

def byrole(row,k):
 x=[q for q in row['calls']if q['role']==k]
 assert len(x)==1,k
 return x[0]
def planar_bound(P,V,world):
 # Used for exclusion of weak translucent overlap, not for granting a role.
 # A hull behind/crossing the eye makes this axis-aligned bound unsafe,
 # so fail closed rather than guess.
 v=(P@V@world.T).T
 if np.all(v[:,3]<0):return None
 if np.any(v[:,3]<=0):raise ValueError('blended airframe bound crosses eye plane')
 return extent(viewport(v))
def air_bound(P,V,rows):
 a=np.zeros(LAYOUT,dtype=bool)
 for r in rows:
  b=r.get('safeBox')
  if b is None:continue
  assert r['role']=='airframe'and len(b)==6 and all(map(math.isfinite,b))
  v=np.array([[x,y,z,1.]for x,y,z in itertools.product(*zip(b[:3],b[3:]))])
  out=planar_bound(P,V,v)
  if out:
   x0,y0,x1,y1=out
   if x1>x0 and y1>y0:a[y0:y1,x0:x1]=True
 return a
def shadow_bound(P,V,row,forest,target,wall_far,raw):
 shade=byrole(row,'shadow');proof=shade['proof']
 ss='\n'.join(proof['linkedSources'])
 for need in ('vec2 off=vec2(.43,.21)*shape.x','position.x*shape.y*1.42,.46,off.y+position.y*shape.y*1.19',
              'p.y=mix(mix(hedgeGround.x,hedgeGround.y,st.x),mix(hedgeGround.z,hedgeGround.w,st.x),st.y)',
              'gl_Position=projectionMatrix*viewMatrix*vec4(p,1.)','ramp*(.10+.18*mask)','log2( vFragDepth ) * logDepthBufFC * 0.5'):
  assert need in ss,('new old shadow ABI',need)
 assert np.array_equal(col(proof['P']),P)and np.array_equal(col(proof['V']),V)
 names=('stem','shape','hedgeGround')
 assert set(forest)==set(names)
 arrays=[]
 for key,n in zip(names,(3,4,4)):
  r=forest[key];data=f(raw,r,'sha')
  assert r['type']=='Float32'and r['item']==n and len(data)==r['bytes']
  v=np.frombuffer(data,dtype='<f4').reshape(-1,n)
  assert np.isfinite(v).all()and len(v)==shade['params'][-1] and proof[key]['activeBytes']==len(data)and proof[key]['versions']==r['version']
  arrays.append(v.astype(np.float64))
 stems,shape,hedges=arrays
 flat=(hedges==0.).all(axis=1)
 result=np.zeros(LAYOUT,dtype=bool)
 if not target.any():return result
 yy,xx=np.where(target);bx0,bx1,by0,by1=xx.min(),xx.max()+1,yy.min(),yy.max()+1
 W=np.ones((len(stems),4,4),dtype=np.float64)
 for i,(sx,sy)in enumerate([(-.5,.5),(.5,.5),(-.5,-.5),(.5,-.5)]):
  W[:,i,0]=stems[:,0]+(.43*shape[:,0]+sx*shape[:,1]*1.42)
  W[:,i,1]=np.where(flat,stems[:,1]+.46,hedges[:,[2,3,0,1][i]])
  W[:,i,2]=stems[:,2]+(.21*shape[:,0]+sy*shape[:,1]*1.19)
 K=W@(P@V).T
 # Conservative rectangle for each complete old shade card, ignoring its
 # radial discard and scene depth. This excludes potentially even a shade
 # amount beneath byte detectability; the physical wall mark cannot claim it.
 fwd=(K[:,:,3]>0).all(axis=1)
 candidates=K[fwd]
 screen=(candidates[:,:,:2]/candidates[:,:,3:4]*np.array([.5,-.5])+.5)*np.array([WIDTH,HEIGHT])
 # One pixel outwards is applied ONLY to signed shadow exclusion to cover
 # implementation rounding in expanded shadow world positions, never to
 # grant new house pixels, or extend where marker output is allowed.
 lo=np.floor(screen.min(axis=1)-1);hi=np.ceil(screen.max(axis=1)+1)
 near=(hi[:,0]>bx0)&(lo[:,0]<bx1)&(hi[:,1]>by0)&(lo[:,1]<by1)
 # A necessary source-view ordering test. Clip w is the shader's
 # perspective view depth and the original linked fragment writes
 # logarithmic depth. Compare the whole registered triangle's farthest
 # pixel corner against the nearest point anywhere on the shadow quad,
 # granting the possible shadow a conservative 1m forward allowance
 # (for primitive bias, float and filtered-source ambiguity). At this
 # ordinary near range this is far coarser than D24 precision. Still
 # never count unknown colour or assume actual shadow visible.
 closest=np.min(candidates[:,:,3],axis=1)
 for (x0,y0),(x1,y1),z in zip(lo[near],hi[near],closest[near]):
  y0,y1,x0,x1=max(by0,int(y0)),min(by1,int(y1)),max(bx0,int(x0)),min(bx1,int(x1))
  result[y0:y1,x0:x1]|=(wall_far[y0:y1,x0:x1]+1.>=z)
 crossing=np.any(K[:,:,3]>0,axis=1)&~fwd
 for v in K[crossing]:
  for ix in ([0,2,1],[2,3,1]):
   p=frustum(v[ix])
   if len(p)>=3:
    x0,y0,x1,y1=extent(viewport(p))
    x0,y0,x1,y1=max(bx0,x0-1),max(by0,y0-1),min(bx1,x1+1),min(by1,y1+1)
    if x1>x0 and y1>y0:result[y0:y1,x0:x1]=True
 return result

def connected(m):
 from collections import deque
 points=set(zip(*np.nonzero(m)));largest=best=0
 while points:
  seed=points.pop();group=[seed];queue=deque(group)
  while queue:
   y,x=queue.popleft()
   for p in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
    if p in points:points.remove(p);queue.append(p);group.append(p)
  largest=max(largest,len(group))
  if len(group)<600:continue
  Y,X=np.asarray(group).T
  low,hi=max(0,Y.min()-4),min(HEIGHT,Y.max()+5)
  left,right=max(0,X.min()-11),min(WIDTH,X.max()+12)
  v=np.zeros((hi-low,right-left),dtype=np.int32)
  if v.shape[0]<5 or v.shape[1]<12:continue
  v[Y-low,X-left]=1;cs=np.pad(v.cumsum(axis=0).cumsum(axis=1),((1,0),(1,0)))
  best=max(best,int((cs[5:,12:]-cs[:-5,12:]-cs[5:,:-12]+cs[:-5,:-12]).max()))
 return dict(largest=largest,box5x12=best)

def evaluate(root,raw):
 import io
 meta=json.loads((raw/'receipt.json').read_bytes())
 assert meta['nativeCompleted']and meta['mode']=='old-only'and not meta['candidatePlayback']and not meta['errors']
 assert meta['source']==H((root/'CITY-OLD-SOURCE.sha256').read_bytes())and meta['build']==H((root/'CITY-OLD-BUILD.sha256').read_bytes())
 assert meta['windows']==[[.277777,.422223],[1.688888,1.833334]]
 props=next(p for p in json.loads((root/'CITY-EXACT.json').read_bytes())['rows']if p['tile']=='1,5')
 blobs=[(root/('CITY-EXACT.json.'+ext)).read_bytes()for ext in ['positions','roles','paint']]
 assert [H(x) for x in blobs]==[props['positionSHA'],props['roadSurfaceSHA'],props['other']['crossingSlot']]
 n=props['vertexCount']
 points=np.column_stack((np.frombuffer(blobs[0],dtype='<f4').reshape(-1,3),np.ones(n)))
 paved=np.frombuffer(blobs[1],dtype=np.int8).reshape(-1,2)[:,1]
 painted=np.frombuffer(blobs[2],dtype=np.uint8)>0
 ordinary=[(i,i+3,1) for i in range(0,n,3) if (paved[i:i+3]==64).all()and not painted[i:i+3].any()]
 protectedGeometry=[(i,i+3,1) for i in range(0,n,3) if painted[i:i+3].all()or (paved[i:i+3]==84).all()]
 result=[]
 for a,b in meta['windows']:
  x=meta['cuts'][str(a)];ph=x['phases'];flight=x['flight']
  assert x['completed']and set(ph)==set(PHASES)and flight['priorTime']<a<=flight['time']<b and flight['agl']>=34 and flight['priorDistance']<flight['distance']and flight['neutral']and flight['trusted']and flight['view']=='Chase'
  image={}
  for k,p in ph.items():
   assert p['view'+'port']==[1080,640,0,0,1080,640,1080,640,1080,640,1080,640,1]and p['fbo']==[1080,640,4,24,8]and p['glChecks']==[0,0,0]
   q=np.asarray(Image.open(io.BytesIO(f(raw,p))).convert('RGBA'));assert q.shape==(*LAYOUT,4) and H(q.tobytes())==p['rgbaSha256'] and H(q[:,:,3].tobytes())==p['alphaSha256']
   assert byrole(p,'held-wall')['proof']['oldMode']==dict(original=None,neutral=0,roleA=1,roleB=2,negativeA=3,negativeB=4,restore=None)[k];image[k]=q
  old,A,B=[image[k]for k in ('original','roleA','roleB')]
  assert np.array_equal(old,image['neutral'])and np.array_equal(old,image['restore'])and all(np.array_equal(old[:,:,3],q[:,:,3])for q in image.values())
  w=byrole(ph['original'],'held-wall');P,V,M,MV=(col(w['proof'][k])for k in ('P','V','M','MV'))
  assert w['params']==[0,4,0,n]and w['native']and w['coverage']and w['depthWrite']and w['depthTest']and w['target']==0
  assert np.array_equal(P,col(x['P']).astype(np.float32))and np.array_equal(V,col(x['V']).astype(np.float32))and np.array_equal(M,col(x['actualQModel']).astype(np.float32))
  assert np.array_equal(M[:3,:3],np.eye(3)) and np.array_equal(M[:3,3],[7500,0,27500])
  assert np.array_equal(MV,(col(x['V'])@col(x['actualQModel'])).astype(np.float32))
  eye=np.array(byrole(ph['roleA'],'held-wall')['proof']['eye'])
  assert eye.shape==(3,)and np.isfinite(eye).all()and np.max(np.abs(np.linalg.inv(V)[:3,3]-eye))<=.025
  for arm in PHASES[1:]:
   zz=byrole(ph[arm],'held-wall')['proof']
   assert all(np.array_equal(col(zz[k]),v)for k,v in zip(('P','V','M','MV'),(P,V,M,MV)))
   if arm!='restore':assert np.array_equal(zz['eye'],eye)
  may,_,_=target_plan(P,V,M,points,ordinary,eye,modelview=MV)
  _,closed,depth=target_plan(P,V,M,points,ordinary,eye,True,modelview=MV)
  negative,nClosed,_=target_plan(P,V,M,points,protectedGeometry,eye,modelview=MV)
  NA,NB=[image[q]for q in ('negativeA','negativeB')]
  diff=(A!=old).any(-1)|(B!=old).any(-1)
  negdiff=(NA!=old).any(-1)|(NB!=old).any(-1)
  assert not (diff&~may[0]).any(),'original mark outside literal paved radius'
  assert not (negdiff&~negative[0]).any(),'negative mark outside crossing/paver owners'
  pure=(A[:,:,:3]==[12,237,103]).all(-1)&(B[:,:,:3]==[243,23,195]).all(-1)&closed[0]
  protected=(NA[:,:,:3]==[199,46,224]).all(-1)&(NB[:,:,:3]==[42,213,32]).all(-1)&nClosed[0]
  assert not (diff&protected).any(),'road mark changes protected pure mapped paint/pavers'
  hud=np.zeros(LAYOUT,dtype=bool)
  for l,t,r,d in list(x['hud'])+[[0,607,1080,640]]:
   assert l<r and t<d
   l,t=max(0,math.floor(l)),max(0,math.floor(t));r,d=min(WIDTH,math.ceil(r)),min(HEIGHT,math.ceil(d))
   if r>l and d>t:hud[t:d,l:r]=True
  exact=pure&~(protected|hud|shadow_bound(P,V,ph['original'],x['forest'],pure,depth,raw)|air_bound(P,V,ph['original']['calls']))
  comp=connected(exact)
  result.append(dict(time=flight['time'],meters=flight['distance'],exact=int(exact.sum()),pre=int(pure.sum()),protectedPure=int(protected.sum()),compact=comp,
    admitted=bool(exact.sum()>=3000 and comp['largest']>=600 and comp['box5x12']>=48)))
 return dict(oldOnly=True,installed=False,qualified=all(x['admitted']for x in result),samples=result)
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('raw',type=Path);args=a.parse_args()
 print(json.dumps(evaluate(Path(__file__).resolve().parent,args.raw.resolve()),indent=2))
