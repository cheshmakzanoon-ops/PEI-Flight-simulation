"""Independent Lacardy physical default canvas support/scorer, no app/render or image fixtures.

Instances from a past neutral receipt are descriptive CPU only. Live scoring also needs the
separately audited same-context physical P/MV guards, exact states, trace, and requests.
"""
import argparse, gzip, hashlib, json, math
from pathlib import Path
import numpy as np

p256=lambda b:hashlib.sha256(b).hexdigest()
W,H=1200,760
PRELOCK='3a77813a0cbc053a849b395b583d13b5cd5b5d2dcf325917237c0b66616f8716'
HISTORIC='998b5e474bf0db5a121672668a69e2a423ecedc35a8efcfb24954d15317e1f47'
MAT=(-947.4423062889116,0.,29028.43866986403)
M=np.eye(4);M[:3,3]=MAT
PINS={
 'SOURCE.sha256':'ac9725f558096450135aa20b94a2719585545b3cab500d6e7cc594960081f265',
 'GEOMETRY.json':'587089b7143a16bd276b6bb413f305bd0d2efe98293a0fef39690e48c5668984',
 'OWNERS.json':'c507283fba21e6cfb58673bc823612c7a7f1a30b58918e72ed7b99f8f79f3732',
 'payload/position.bin':'d17fe0b51fa37555b50fc23880691cda5ab2086b5f7f622f69388186cbbbe450',
 'payload/normal.bin':'a0ea2e1b0d21c62d77c435e072bfaf0f003072e2fac4d4c29e63965af0e1466f',
 'payload/color.bin':'cf1ef6f8357f2acc06b7b01359a7b2f25df18087424ec89b0f35df0052f24e58',
 'payload/_apertureRole.bin':'f94997ec99a9b3e250c75004b84fc344428ac7c4ff384f31ab134468cfb38208',
 'payload/_ownerSlot.bin':'715209716aa75e5bde9295edffa691a5cb7419218571968b2ed5a30ef25bda86',
 'payload/future-unchanged-stock-complement.u16le.bin':'e326bc84a0a2a08f397dfd9f2933ceddf66dab462c40851ed04d955ac7ca3ff4'}
STOCK='ff57e31b415c70459afa686b8fa6c0f9e9fccd64ac9369801fd0578d0ea0ee69'
PLANE=np.float64([[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]])
MCAST=lambda x:np.asarray(x,np.float32)
mat=lambda x:np.asarray(x,np.float64).reshape((4,4),order='F')
flat=lambda x:x.reshape(-1,order='F').tolist()

def checked(path,sha):
 b=path.read_bytes()
 assert p256(b)==sha,(path,sha,p256(b))
 return b

def mvseq(x, a, fma=False):
 x,a=MCAST(x),MCAST(a)
 result=np.zeros((x.shape[0],4),np.float32)
 for i in range(4):
  a0,b0=x[:,i:i+1],a[:,i]
  result=(result.astype(np.float64)+a0.astype(np.float64)*b0.astype(np.float64)).astype(np.float32) if fma else (result+a0*b0).astype(np.float32)
 return result

def homogeneous(x):return np.c_[x,np.ones((len(x),1))]
def old_pipe(x,pose,gl):
 bP,bV=mat(pose['projection']),mat(pose['inverse'])
 nP,nV,nM=map(mat,(gl['projectionMatrix'],gl['viewMatrix'],gl['modelMatrix']))
 assert np.array_equal(MCAST(bP),nP) and np.array_equal(MCAST(bV),nV) and np.array_equal(MCAST(M),nM)
 px=homogeneous(x)
 yield px @ M.T @ bV.T @ bP.T
 yield px @ nM.T @ nV.T @ nP.T
 for fma in (False,True):
  w=mvseq(px,nM,fma)
  yield mvseq(mvseq(w,nV,fma),nP,fma)
  yield mvseq(w,mvseq(nV.T,nP,fma).T,fma)
def new_pipe(x,pose,gl,actual=None):
 bP,bV=mat(pose['projection']),mat(pose['inverse'])
 nP=mat(gl['projectionMatrix']);modelview=bV@M
 nMV=MCAST(modelview) if actual is None else mat(actual['modelViewMatrix'])
 if actual is not None:
  assert np.array_equal(MCAST(modelview),nMV) and np.array_equal(nP,mat(actual['projectionMatrix']))
 px=homogeneous(x)
 yield px @ modelview.T @ bP.T
 yield px @ nMV.T @ nP.T
 for fma in (False,True):
  yield mvseq(mvseq(px,nMV,fma),nP,fma)
  yield mvseq(px,mvseq(nMV.T,nP,fma).T,fma)

def polygon(clip):
 c=np.asarray(clip,dtype='f8')
 for h in PLANE:
  val=c@h
  if np.all(val<0):return
  if np.all(val>=0):continue
  seg=[]
  for j,a in enumerate(c):
   k=(j+1)%len(c); v,u=val[j],val[k]
   if v>=0:seg.append(a)
   if (v>=0)!=(u>=0):seg.append(a+(v/(v-u))*(c[k]-a))
  if len(seg)<3:return
  c=np.asarray(seg)
 if not np.all(c[:,3]>0):return
 ss=c[:,:2]/c[:,3,None];ss=(ss*[1,-1]+1)*[W*.5,H*.5]
 area=np.sum(ss[:,0]*np.roll(ss[:,1],-1)-np.roll(ss[:,0],-1)*ss[:,1])
 if abs(area)<1e-8:return
 return (ss if area>0 else ss[::-1],1/c[::(1 if area>0 else -1),3])

def box(poly):
 s=poly[0]
 a=np.maximum([0,0],np.ceil(s.min(axis=0)-1).astype(int))
 b=np.minimum([W,H],np.floor(s.max(axis=0)).astype(int)+1)
 return int(a[0]),int(a[1]),int(b[0]),int(b[1])
def combine_bounds(polys):
 B=list(map(box,polys))
 return min(t[0]for t in B),min(t[1]for t in B),max(t[2]for t in B),max(t[3]for t in B)
def span(poly, roi, inside=False,depth=False):
 si,invw=poly; xl,yl,xh,yh=box(poly)
 X,Y,A,B=roi; xl,yl,xh,yh=max(xl,X),max(yl,Y),min(xh,A),min(yh,B)
 if xl>=xh or yl>=yh:return
 xx,yy=np.meshgrid(np.arange(xl,xh)+.5,np.arange(yl,yh)+.5)
 yes=np.ones(xx.shape,bool)
 # 2 axes of the square and all convex hull edge-normal axes. Boundary contact is in closure.
 if inside:
  yes&=(xx-.5>=si[:,0].min())&(xx+.5<=si[:,0].max())&(yy-.5>=si[:,1].min())&(yy+.5<=si[:,1].max())
 else:
  yes&=(xx+.5>=si[:,0].min())&(xx-.5<=si[:,0].max())&(yy+.5>=si[:,1].min())&(yy-.5<=si[:,1].max())
 for a,b in zip(si,np.roll(si,-1,axis=0)):
  dx,dy=b-a; radius=.5*(abs(dx)+abs(dy))
  yes&=(-dy*(xx-a[0])+dx*(yy-a[1])) >= (radius if inside else -radius)
 z=None
 if depth and yes.any():
  c=np.linalg.lstsq(np.c_[si,np.ones(len(si))],invw,rcond=None)[0]
  z=c[0]*xx+c[1]*yy+c[2]+(-1 if inside else 1)*.5*(abs(c[0])+abs(c[1]))
 return (slice(yl-Y,yh-Y),slice(xl-X,xh-X)),yes,z

def bitmap(polys,roi,inside=False):
 X,Y,A,B=roi; b=np.zeros((B-Y,A-X),bool)
 for p in polys:
  x=span(p,roi,inside)
  if x is not None:b[x[0]]|=x[1]
 return b
def min_inverse_interiors(polys,roi):
 X,Y,A,B=roi;z=np.full((B-Y,A-X),np.inf);common=np.ones(z.shape,bool)
 for p in polys:
  x=span(p,roi,True,True)
  if x is None:return np.zeros(z.shape,bool),z
  bit=np.zeros(z.shape,bool); bit[x[0]]=x[1]; common&=bit
  if x[2] is not None: z[x[0]]=np.minimum(z[x[0]],np.where(x[1],x[2],np.inf))
 return common,z
def peer_max_proxies(flat0,b,v,roi,kept):
 X,Y,A,B=roi
 U=np.full((B-Y,A-X),-np.inf)
 for arr in old_pipe(flat0,b,v):
  clip=arr.reshape(-1,3,4)[kept];Ws=clip[:,:,3]
  ss=clip[:,:,:2]/np.where(abs(Ws[:,:,None])>1e-20,Ws[:,:,None],1e-20)
  ss=(ss*[1,-1]+1)*[W*.5,H*.5]
  include=np.any(Ws<=0,axis=1)|((ss[:,:,0].min(1)<=A)&(ss[:,:,0].max(1)>=X)&(ss[:,:,1].min(1)<=B)&(ss[:,:,1].max(1)>=Y))
  for t in clip[include]:
   p=polygon(t)
   if p is None:continue
   x=span(p,roi,False,True)
   if x is not None and x[2] is not None: U[x[0]]=np.maximum(U[x[0]],np.where(x[1],x[2],-np.inf))
 return U

def polys(paths,k):
 return [p for x in paths for t in x.reshape(-1,k,4) if (p:=polygon(t)) is not None]
def counts(x,roi):
 xs,ys=None,None
 y,xs=np.where(x)
 return {'pixels':int(x.sum()),'bounds':[int(xs.min()+roi[0]),int(y.min()+roi[1]),int(xs.max()+roi[0]+1),int(y.max()+roi[1]+1)] if len(y) else None}
def erode2(domain):
 mask=np.pad(domain,2,constant_values=False)
 return np.logical_and.reduce([mask[j:j+domain.shape[0],i:i+domain.shape[1]] for j in range(5) for i in range(5)])

def inputs(src, original):
 assert p256((Path(__file__).parent/'LACARDY-INDEPENDENT-PRELOCK.md').read_bytes())==PRELOCK
 for n,h in PINS.items():checked(src/n,h)
 old=np.frombuffer(checked(original,STOCK),'<f4').reshape(31812,3)
 p=np.frombuffer((src/'payload/position.bin').read_bytes(),'<f4').reshape(1308,3)
 n=np.fromfile(src/'payload/normal.bin','<f4').reshape(1308,3)
 role=np.fromfile(src/'payload/_apertureRole.bin','u1').reshape(-1,3)
 ids=np.fromfile(src/'payload/_ownerSlot.bin','u1').reshape(-1,3)
 g=json.loads((src/'GEOMETRY.json').read_bytes())['authoredOutput'];o=json.loads((src/'OWNERS.json').read_bytes())['owners']
 expected=[(71,0,4935,4941,0,564),(85,2,5799,5805,564,1308)]
 reject=np.zeros(len(old),bool)
 result=[]
 for z,aa,args in zip(g,o,expected):
  j,k,s,t,l,r=args
  assert (z['own'],z['edge'],*z['original'],*z['vertexSpan'])==args and aa['vertexSpan']==[s,t] and aa['i']==j
  assert np.array_equal(old[s:t], np.float32(aa['old']['position']).reshape(-1,3))
  reject[s:t]=1
  assert (ids[l//3:r//3]==j).all() and (np.diff(role[l//3:r//3],axis=1)==0).all()
  v=p[l:r].astype('f8').reshape(-1,3,3)
  nn=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]);nn/=np.linalg.norm(nn,axis=1)[:,None]
  assert np.min(np.sum(nn[:,None]*n[l:r].reshape(-1,3,3),axis=2))>.99999
  result.append((j,old[s:t],p[l:r],z['cavities'],np.float32(aa['old']['normal']).reshape(-1,3)[0]))
 got=np.fromfile(src/'payload/future-unchanged-stock-complement.u16le.bin','<u2')
 assert np.array_equal(got,np.flatnonzero(~reject)) and len(got)==31800
 return old,reject.reshape(-1,3).all(1),result

def score(pose,gl,source,actual_artist=None,diff=None):
 mesh,removed,data=source
 mshare=mat(gl['modelMatrix'])
 if 'eye' in pose and 'cameraPosition'in gl:
  assert np.array_equal(MCAST(pose['eye']), np.asarray(gl['cameraPosition']))
 pre={}; masks={}
 for i,b,new,cav,normal in data:
  q=b[[0,1,2,5]]; z,d=q[0],q[3]-q[0];d[1]=0;t=d/np.linalg.norm(d)
  assert np.dot(normal,np.asarray(pose['eye'])-(mshare[:3,3]+z))>0,'actual eye on back side of opted whole owner'
  exact=polys(old_pipe(b,pose,gl),3); authored=polys(new_pipe(new,pose,gl,actual_artist),3)
  solid=polys(old_pipe(q,pose,gl),4)
  roi=combine_bounds(exact+authored)
  X,Y,A,B=roi;E=bitmap(exact,roi);U=bitmap(authored,roi);outer=E|U
  assert A-X>=12 and B-Y>=8 and X>=2 and Y>=2 and A<=W-2 and B<=677,'owner was clipped or too near HUD/safe raster'
  inn, own= min_inverse_interiors(solid,roi)
  near=peer_max_proxies(mesh,pose,gl,roi,~removed)
  # Exclude nearer or unresolved same-tile geometry. This guard removes; it never dilates exterior.
  inside=erode2(inn)&(own>near+8e-8)
  full_outer=np.zeros((H,W),bool);full_outer[Y:B,X:A]=outer
  full_inside=np.zeros((H,W),bool);full_inside[Y:B,X:A]=inside
  Acount=[]
  delta=None if diff is None else diff[Y:B,X:A]>=4
  for c in cav:
   u0,y0,u1,y1=c['outer']
   local=np.array([[z[0]+u*t[0],y,z[2]+u*t[2]]for u,y in ((u0,y0),(u0,y1),(u1,y1),(u1,y0))])
   projection=polys(old_pipe(local,pose,gl),4)
   contour=np.vstack([u[0]for u in projection])
   size=(contour.max(0)-contour.min(0)).tolist()
   seat=inside&bitmap(projection,roi)
   use=int((seat & delta).sum()) if delta is not None else int(seat.sum())
   Acount.append(dict(bboxWidthHeightPx=size,usable=use,qualifies=use>=8 and size[0]>=6 and size[1]>=4))
  strength=int((inside&delta).sum())if delta is not None else int(inside.sum())
  pre[str(i)]={'old':counts(E,roi),'authored':counts(U,roi),'union':counts(outer,roi),'ownWhollyInteriorExcludingNearSameTile':counts(inside,roi),
             'usableInterior':strength,'qualifiedApertures':sum(x['qualifies'] for x in Acount),'apertures':Acount}
  assert strength>=180 and pre[str(i)]['qualifiedApertures']>=3,('insufficient original/actual independent aperture, no moved view',pre[str(i)])
  masks[i]=(full_outer,full_inside)
 assert not np.any(masks[71][0]&masks[85][0]),'shared owner pixel ceiling'
 return pre, masks

def load_view(shot,folder):
 path=folder/shot['raw'];b=gzip.decompress(path.read_bytes())
 assert len(b)==W*H*4 and p256(b)==shot['sha256'] and b[3::4]==b'\xff'*(W*H)
 assert shot['format']==[8,8,8,8,24,4] and shot['raster']==[W,H,W,H,1]
 return b

def main():
 p=argparse.ArgumentParser()
 p.add_argument('author',type=Path);p.add_argument('originalP',type=Path);p.add_argument('receipt',type=Path)
 p.add_argument('--historical',action='store_true');p.add_argument('--art-raw-only',action='store_true')
 args=p.parse_args(); mode='historical'if args.historical else 'terminal' if args.art_raw_only else 'fresh-old'
 d=json.loads(args.receipt.read_bytes());h=p256(args.receipt.read_bytes()); source=inputs(args.author,args.originalP)
 cases=[]
 if mode=='historical':
  assert h==HISTORIC and d['complete'] and d['errors']==d['failedRequests']==[]
  for c,f in zip(d['stages'],d['verifiedNative']['frames']):
   o,=[z for z in f if z['exact']]
   gl={k:o[l]for k,l in [('projectionMatrix','projection'),('viewMatrix','inverse'),('modelMatrix','model')]}
   cases.append((c['arm'],c['pose'],gl,None,None))
 else:
  assert d['errors']==d['failedRequests']==[] and d['raster']=='1200x760'
  assert d['trustedInput']==[[a,True,False]for a in ('start','KeyV','KeyV','KeyV','KeyP')]
  s=d['neutral'];g=d['stockPeers']['frames'];assert len(g)==2 and g[0]==g[1] and g[0]['readFbo']==0
  assert g[0]['format']==[8,8,8,8,24,4] and g[0]['actualPixels']==[W,H,W,H,1]
  original,restore=[load_view(s[k],args.receipt.parent)for k in ('original','restore')]
  assert original==restore and s['exact'] and not d['stockPeers']['error']
  q=[z for z in g[0]['queue']if z.get('role')=='cornwall']
  assert len(q)==1 and q[0]['tuple']==[0,4,0,31812] and q[0]['binding']['position']['sha256']==STOCK
  assert g[0]['queue']==g[1]['queue'] and [z['tuple']for z in g[0]['queue']]==s['original']['trace']==s['restore']['trace']
  assert json.loads(d['seal']['pose'])==s['pose']
  assert d['seal']['pose']==s['finger'] and d['arm']==s['arm']==d['seal']['arm']
  a=d['arm']
  if mode=='fresh-old':
   assert not d['complete'] and d['awaitingIndependentCornwall']
   cases.append((a,s['pose'],q[0]['uniforms'],None,None))
  else:
   assert d['complete'] and not d['activePeers']['error']
   phases=d['active'];f=d['activePeers']['frames'];assert len(f)==6 and f[3]==f[4]
   aa,=[z for z in f[3]['queue']if z.get('role')=='lacardy-authored']
   assert aa['tuple']==[0,4,0,1308] and aa['binding']['position']['sha256']==PINS['payload/position.bin']
   pic={k:load_view(phases[k],args.receipt.parent) for k in ('original','control','controlRestore','fitted','repeat','restore')}
   assert pic['original']==pic['control']==pic['controlRestore']==pic['restore']==original and pic['fitted']==pic['repeat']
   x,y=[np.frombuffer(pic[k],np.uint8).reshape(H,W,4)[::-1].astype(np.int16)for k in ('original','fitted')]
   assert np.array_equal(x[:,:,3],y[:,:,3])
   cases.append((a,s['pose'],q[0]['uniforms'],aa['uniforms'],np.abs(x[:,:,:3]-y[:,:,:3]).max(2)))
 runs=[]
 for a,pp,gl,ga,da in cases:
  assert [[220,228],[285,293]][a][0]<=pp['d']<[[220,228],[285,293]][a][1] and pp['route']=='cornwall-roof-low' and pp['view']==3
  m,masks=score(pp,gl,source,ga,da)
  if da is not None:
   outside=(da>0)&~(masks[71][0]|masks[85][0])
   assert not outside.any(),('changed exterior',counts(outside,(0,0,W,H)))
  runs.append({'arm':a,'d':pp['d'],'subjects':m,'rgbExterior':0 if da is not None else None})
 print(json.dumps({'receiptSHA256':h,'mode':mode,'caps':'independent no-pad geometric aperture only until physical grants, full peer custody and 1x; not measured/native pure or permission','runs':runs},indent=2))
if __name__=='__main__':main()
