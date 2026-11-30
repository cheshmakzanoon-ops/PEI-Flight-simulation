"""Independent geometry and decoded native old-wall analysis. No game/browser imports."""
import argparse,hashlib,itertools,json,math
from pathlib import Path
import numpy as np
from PIL import Image
if not __debug__:raise RuntimeError('Assertions are mandatory for the sealed score')
WIDTH,HEIGHT=1080,640
LAYOUT=(HEIGHT,WIDTH)
MINS=np.array([11,19,117],dtype=np.int16)
MAXS=np.array([248,244,143],dtype=np.int16)
PALETTE=np.array([np.where(np.array([(i>>j)&1 for j in range(3)]),MAXS,MINS) for i in range(8)],dtype=np.uint8)
PHASES=('original','neutral','roleA','roleB','restore')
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
def target_plan(P,V,M,points,faces):
 seen=[];every=[];ranges=[]
 for kernel in ('f64','right','left'):
  P0,V0,M0,X=(a.astype(np.float32) if kernel!='f64' else a for a in (P,V,M,points))
  Z=(M0@X.T).T
  K=((P0@V0)@Z.T).T if kernel=='left' else (P0@(V0@Z.T)).T
  edge=np.zeros((6,*LAYOUT),dtype=bool);solid=edge.copy()
  far=np.zeros(LAYOUT,dtype=np.float64)
  for a,z,code in faces:
   for i in range(a,z,3):
    c=frustum(K[i:i+3])
    if len(c)>=3:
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
def endpoint(A,B):
 out=np.zeros(LAYOUT,dtype=np.uint8)
 for i in range(1,7):
  ok=np.all(A[:,:,:3]==PALETTE[i],axis=-1)&np.all(B[:,:,:3]==PALETTE[i^7],axis=-1)
  assert not np.any(out[ok]);out[ok]=i
 return out
def support(mask):
 from collections import deque
 h,w=mask.shape
 points=set(zip(*np.nonzero(mask)))
 biggest=best=0
 while points:
  first=points.pop(); group=[first]; q=deque([first])
  while q:
   y,x=q.popleft()
   for p in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
    if p in points:
     points.remove(p);q.append(p);group.append(p)
  biggest=max(biggest,len(group))
  if len(group)<64:continue
  Y,X=np.asarray(group).T
  bottom,top=max(0,int(Y.min())-5),min(h,int(Y.max())+6)
  left,right=max(0,int(X.min())-8),min(w,int(X.max())+9)
  paint=np.zeros((top-bottom,right-left),dtype=np.int32)
  if paint.shape[0]<6 or paint.shape[1]<9:continue
  paint[Y-bottom,X-left]=1
  m=np.pad(paint.cumsum(axis=0).cumsum(axis=1),((1,0),(1,0)))
  fill=m[6:,9:]-m[:-6,9:]-m[6:,:-9]+m[:-6,:-9]
  best=max(best,int(fill.max()))
 return {'largest':biggest,'fill9x6':best}

def choose(ids,common,rows):
 return len(common)>=4 and ids.index('q1200120/104')+1 in common and len(rows)==2 and all(sum(r[i-1]for i in common)>=760 for r in rows)

def evaluate(root,raw):
 lock=json.loads((root/'STOCK-LOCK.json').read_bytes());roles=json.loads((root/'ROLES.json').read_bytes())
 meta=json.loads((raw/'receipt.json').read_bytes())
 assert meta['nativeCompleted']and meta['mode']=='old-only'and not meta['candidatePlayback']and not meta['errors']
 assert meta['source']==H((root/'DISTRICT-OLD-SOURCE.sha256').read_bytes())and meta['build']==H((root/'DISTRICT-OLD-BUILD.sha256').read_bytes())
 assert meta['windows']==lock['windows']==[[.277777,.422223],[1.688888,1.833334]]
 blob=(root/'original-P.f32').read_bytes();assert H(blob)==roles['whole']['position']and len(blob)==roles['n']*12
 points=np.column_stack((np.frombuffer(blob,dtype='<f4').reshape(-1,3),np.ones(roles['n'])))
 keys=[r['id']for r in roles['houses']];lookup={int(k.split('/')[1]):i+1 for i,k in enumerate(keys)}
 faces=[]
 for d in roles['faces']:
  a,b=d['start'],d['end'];assert b-a==6 and a%3==0 and H(blob[12*a:12*b])==d['wallTypedSHA256']
  faces.append((a,b,lookup[d['ordinal']]))
 out=[];compatible=set(range(1,7));exactRows=[]
 for low,high in lock['windows']:
  x=meta['cuts'][str(low)];ph=x['phases']
  assert set(ph)==set(PHASES)and x['completed']
  flight=x['flight'];assert flight['priorTime']<low<=flight['time']<high and flight['priorDistance']<flight['distance'] and flight['priorTime']<flight['time']and flight['agl']>=34 and flight['neutral']and flight['trusted']and flight['view']=='Chase'
  import io
  px={}
  for k in PHASES:
   p=ph[k];r=np.asarray(Image.open(io.BytesIO(f(raw,p))).convert('RGBA'))
   assert p['glChecks']==[0,0,0] and p['viewport']==[1080,640,0,0,1080,640,1080,640,1080,640,1080,640,1]
   assert p['fbo']==[1080,640,4,24,8]and r.shape==(*LAYOUT,4)and H(r.tobytes())==p['rgbaSha256']and H(r[:,:,3].tobytes())==p['alphaSha256']and np.all(r[:,:,3]==255)
   assert byrole(p,'held-wall')['proof']['oldMode']==dict(original=None,neutral=0,roleA=1,roleB=2,restore=None)[k]
   px[k]=r
  old,A,B=px['original'],px['roleA'],px['roleB'];assert np.array_equal(px['neutral'],old)and np.array_equal(px['restore'],old)
  w=byrole(ph['original'],'held-wall');assert w['params']==[0,4,0,roles['n']]and w['target']==0 and w['native']and w['depthTest']and w['depthWrite']and not w['blend']
  P,V,M=(col(w['proof'][k])for k in ('P','V','M'))
  assert np.array_equal(P,col(x['P']).astype(np.float32))and np.array_equal(V,col(x['V']).astype(np.float32))
  assert np.array_equal(M,col(x['actualQModel']).astype(np.float32)) and np.array_equal(M[:3,:3],np.eye(3))
  for k in PHASES[1:]:
   assert np.array_equal(col(byrole(ph[k],'held-wall')['proof']['P']),P)and np.array_equal(col(byrole(ph[k],'held-wall')['proof']['V']),V)
  may,whole,far=target_plan(P,V,M,points,faces);allowed=may.any(axis=0)
  change=(A!=old).any(axis=-1)|(B!=old).any(axis=-1)
  assert not (change&~allowed).any(),(low,'role signal outside exact old geometry',int((change&~allowed).sum()))
  role=endpoint(A,B);physical=np.logical_or.reduce([(role==i)&whole[i-1]for i in range(1,7)])
  hud=np.zeros(LAYOUT,dtype=bool)
  for l,t,r,b in list(x['hud'])+list(lock['hudGuard']):
   assert all(math.isfinite(a)for a in (l,t,r,b))and l<r and t<b
   l,t,r,b=max(0,math.floor(l)),max(0,math.floor(t)),min(WIDTH,math.ceil(r)),min(HEIGHT,math.ceil(b))
   if r>l and b>t:hud[t:b,l:r]=True
  shadow=shadow_bound(P,V,ph['original'],x['forest'],physical,far,raw)
  air=air_bound(P,V,ph['original']['calls'])
  certified=physical&~(hud|shadow|air)
  individual=[(role==i)&certified for i in range(1,7)]
  count=[int(a.sum())for a in individual]
  compact=[support(a)for a in individual]
  compatible&={i for i,(c,s) in enumerate(zip(count,compact),1)if c>=96 and s['largest']>=64 and s['fill9x6']>=36}
  exactRows.append(count)
  out.append({'window':low,'distance':flight['distance'],'exactEndpointClosedAfterHUDShadowAir':dict(zip(keys,count)),
   'fullEndpointClosedPreExclusions':int(physical.sum()),'possibleClosedFootprint':int(allowed.sum()),'unknownOrMixedResponse':int((change&~certified).sum()),
   'compact':dict(zip(keys,compact)),'excludedPotentialTransparentShadow':int((physical&shadow).sum()),'excludedAirframeBlendBox':int((physical&air).sum()),'markOutside':0})
 cohort=choose(keys,compatible,exactRows)
 return {'classification':'District prospective original-only stock wall aperture', 'qualified':cohort,
  'sameRoleTotals':[sum(a[i-1]for i in compatible)for a in exactRows],
  'commonClosedCompactRoots':[keys[i-1]for i in sorted(compatible)],'cuts':out,
  'candidatePlayback':False,'nearSceneMaterialOrAppRelease':False}
if __name__=='__main__':
 arg=argparse.ArgumentParser();arg.add_argument('old_raw',type=Path)
 s=arg.parse_args()
 print(json.dumps(evaluate(Path(__file__).resolve().parent,s.old_raw.resolve()),indent=2))
