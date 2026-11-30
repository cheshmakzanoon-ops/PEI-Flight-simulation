"""No browser/GL. Closed polygon/pixel and whole-square depth capacity at two authenticated original Cornwall matrices."""
import base64,gzip,hashlib,json,math,sys
from pathlib import Path
import numpy as np
from scipy.ndimage import label
S,Q,F,O=map(Path,sys.argv[1:]);H=lambda b:hashlib.sha256(b).hexdigest(); J=lambda x:json.loads(x.read_bytes())
read=S/'receipt.json';d=J(read);assert H(read.read_bytes())=='998b5e474bf0db5a121672668a69e2a423ecedc35a8efcfb24954d15317e1f47'
raw=(F/'clip-source-report.json.faces.json').read_bytes(); assert H(raw)=='f6ab07f67d180f2fc9d4c5e766f891d3233d192cc60faa4ed96de420977cdeee'
held=(F/'roof-holdout.json').read_bytes(); assert H(held)=='60d7803469b1bd35e00a38740001a36ca15dba1a697cfa7a4c38da2b7ff73af6'
R=J(Q/'ROUTE.json')
co=(Q/'COOWNERS.json.gz').read_bytes(); assert H(co)=='896849446b6bf92e58104a5859828d8891787def80704a4fcfa0a10f77636857'
g=json.loads(gzip.decompress(co)); owner='ff57e31b415c70459afa686b8fa6c0f9e9fccd64ac9369801fd0578d0ea0ee69'
assert g['currentOrdinaryAEB'][0]['p']==owner and len(g['currentOrdinaryAEB'])==1
assert d['complete'] and d['errors']==d['failedRequests']==[] and [x['arm']for x in d['stages']]==[0,1]
assert d['verifiedNative']['events']==[[k,True,False] for k in ('start','KeyV','KeyV','KeyV')]
ids=[404,537,554]; k=[a for a in json.loads(raw)if a['tile']=='q031111' and a['i']in ids]; assert [a['i'] for a in k]==ids
tf=lambda a:np.asarray(a,dtype='f8').reshape(-1,3,3)
mat=lambda p:np.asarray(p,dtype='f8').reshape(4,4).T
M=mat(k[0]['old']['M']); off=M[:3,3].copy(); assert np.array_equal(M[:,:3],np.eye(4)[:,:3])
whole=(tf(g['currentOrdinaryAEB'][0]['typedWorldXYZ'])-off).astype('f4').astype('f8')
assert np.max(np.abs(whole+off-tf(g['currentOrdinaryAEB'][0]['typedWorldXYZ'])))<1e-9
A={};rim={}
for a in k:
 assert a['old']['M']==a['next']['M']==k[0]['old']['M']
 o,n=tf(a['old']['P']),tf(a['next']['P'])
 def side(b):return np.abs(np.cross(b[:,1]-b[:,0],b[:,2]-b[:,0])[:,1])>.002
 sh0,sh1=side(o),side(n); assert [len(o),sh0.sum(),len(n),sh1.sum()]==[14,4,18,6]
 ID=a['i']; A[ID]=(o[sh0],n[sh1],o[~sh0],n[~sh1],o,n)
 p=np.unique(o.reshape(-1,3),axis=0);rn=np.unique(n[sh1].reshape(-1,3),axis=0);ro=np.unique(o[sh0].reshape(-1,3),axis=0)
 toe=p[p[:,1]<ro[:,1].min()-.1]; assert len(toe)==4
 seq=lambda rr:np.asarray([rr[np.all(rr[:,[0,2]]==v[[0,2]],axis=1)][0]for v in toe])
 rim[str(ID)]=(seq(rn)[:,1]-seq(ro)[:,1]).tolist()
b={tuple(z.ravel()):i for i,v in A.items() for z in v[4]}
hit={i:0 for i in ids}; near=[]
for t in whole:
 i=b.get(tuple(t.flatten()))
 if i is None: near.append(t)
 else:hit[i]+=1
assert hit==dict.fromkeys(ids,14)
adj=np.array(near); floor=tf(g['archivedActualFloor']['mesh'])
t=g['archivedTreeShade']; tabs=base64.b64decode(t['binary'],validate=True);assert H(tabs)==t['sha']
tt=np.frombuffer(tabs,'<f4').reshape(-1,11).astype('f8'); mm=np.asarray(g['cropXZ'])
rad=np.hypot(.52*np.maximum(tt[:,3],tt[:,4]),.52*tt[:,4]); org=tt[:,[0,2]]
tt=tt[((org+rad[:,None]>=mm[:2])&(org-rad[:,None]<=mm[2:])).all(1)]
def crowns(e):
 R=[]
 for row in tt:
  x,y,z,h,w=row[:5];base=np.array([x,y,z]);v=e-base-[0,h*.5,0];v/=np.linalg.norm(v)
  a=np.array([v[2]+.00001,0,-v[0]]);a/=np.linalg.norm(a);u=np.cross(v,a);u/=np.linalg.norm(u)
  t=np.clip((v[1]-.19)/.61,0,1);s=t*t*(3-2*t)
  c=base+[0,h*(.47+.18*s),0];a*=w*.5;u*=(h*1.04*(1-s)+w*s)*.5
  R.extend([(c-a-u,c-a+u,c+a+u),(c-a-u,c+a+u,c+a-u)])
 return np.array(R)
def rot(p,y,r):
 C,S=math.cos,math.sin
 return (np.array([[C(y),0,S(y)],[0,1,0],[-S(y),0,C(y)]])@
  np.array([[1,0,0],[0,C(p),-S(p)],[0,S(p),C(p)]])@
  np.array([[C(r),-S(r),0],[S(r),C(r),0],[0,0,1]]))
def air(p,cut):
 D=rot(p['pitch'],-p['heading'],-p['bank']);x=np.array([p[k]for k in 'xyz'])
 result=[]
 for v in g['aircraft']:
  if v['cut']!=cut:continue
  a=next(z for z in R['runs']if z['hz']==v['hz'])['checkpoints'][int(cut==285)];s=a['state']
  U=rot(s['pitch'],-s['heading'],-s['bank'])
  result.append((tf(v['worldXYZ'])-a['xyzh'][:3])@U@D.T+x)
 return np.concatenate(result)
W,Y=1200,760; dims=np.array([W/2,Y/2]); F4=lambda a:np.asarray(a,'f4'); LOGFAR=1/math.log1p(350000.)
plans=np.array(((1,0,0,1),(-1,0,0,1),(0,1,0,1),(0,-1,0,1),(0,0,1,1),(0,0,-1,1)),dtype='f8')
def clips(x,m,P,V,p,v):
 s=np.concatenate((x,np.ones_like(x[:,:,:1])),2)
 a=s if m is None else s@m.T
 b=F4(s) if m is None else F4(s)@F4(m).T
 return [a@V.T@P.T,a@v.T@p.T,F4(b@F4(v).T)@F4(p).T,b@F4(F4(p)@F4(v)).T]
def toscreen(Q):
 d=Q[:,:3]/Q[:,3,None]; d[:,:2]=(d[:,:2]*[1,-1]+1)*dims; d[:,2]=1/Q[:,3]
 return d
def polygon(t):
 for h in plans:
  w=t@h
  if np.all(w<0):return
  if np.all(w>=0):continue
  out=[]
  for i in range(len(t)):
   a,b=t[i],t[(i+1)%len(t)];u,v=w[i],w[(i+1)%len(t)]
   if u>=0:out.append(a)
   if (u>=0)!=(v>=0):out.append(a+(b-a)*u/(u-v))
  if len(out)<3:return
  t=np.asarray(out)
 if np.all(t[:,3]>0):return toscreen(t)
def bounds(cs):
 ps=[p[:,:2]for v in cs for t in v if (p:=polygon(t))is not None]
 if not ps:return
 Q=np.concatenate(ps);lo=np.maximum([0,0],np.ceil(Q.min(0)-1).astype(int));hi=np.minimum([W,Y],np.floor(Q.max(0)).astype(int)+1)
 return (*lo,*hi)
def screen_tri(C,box):
 # Apply rigorous shared clip halfspace and early screen bbox on the ones
 # fully in the clip volume, not a vertex-only or single-centre test.
 c=np.asarray(C,dtype='f8');u=c@plans.T;inside=(u>=0).all((1,2));take=(u>=0).any(1).all(1)
 a=c[inside,:,:3]/c[inside,:,3,None]
 a[:,:,:2]=(a[:,:,:2]*[1,-1]+1)*dims; a[:,:,2]=1/c[inside,:,3]
 lo=np.array(box[:2]);hi=np.array(box[2:])
 k=((a[:,:,:2].max(1)>=lo)&(a[:,:,:2].min(1)<=hi)).all(1)
 yield from a[k]
 for t in c[take&~inside]:
  p=polygon(t)
  if p is not None:yield p
def raster(c,box,inside=False):
 X,Y,U,V=box
 out=np.full((V-Y,U-X),np.inf)
 for q in screen_tri(c,box):
  pt=q[:,:2];sg=(pt[:,0]@np.roll(pt[:,1],-1)-pt[:,1]@np.roll(pt[:,0],-1))
  if abs(sg)<1e-8:continue
  # Exact old Buildings stock material is DoubleSide, and corrects downward cap normals only in the fragment (do not front-cull this historic shape).
  l=np.maximum(np.ceil(pt.min(0)-1).astype(int),[X,Y]); h=np.minimum(np.floor(pt.max(0)).astype(int)+1,[U,V])
  if np.any(l>=h):continue
  x=np.arange(l[0],h[0])[None,:]+.5;y=np.arange(l[1],h[1])[:,None]+.5
  b=np.ones((h[1]-l[1],h[0]-l[0]),bool)
  for u,v in zip(pt,np.roll(pt,-1,axis=0)):
   h0=(v-u)*(1 if sg>0 else -1);a,e=-h0[1],h0[0]
   b&=((x-u[0])*a+(y-u[1])*e>= (.5 if inside else -.5)*(abs(a)+abs(e)))
  if not b.any():continue
  for i in range(1,len(q)-1):
   a=q[[i,i+1]]-q[0]
   if abs(np.linalg.det(a[:,:2]))>1e-9:break
  else: continue
  # r = 1 / clip.w is affine on the projected primitive. The r187 log
  # shader writes log(1 + 1/r) / log(1+far) for a PerspectiveCamera;
  # monotonic inverse converts exact min/max square corner extrema.
  z=np.linalg.solve(a[:,:2],a[:,2])
  r=(x-q[0,0])*z[0]+(y-q[0,1])*z[1]+q[0,2]+(-.5 if inside else .5)*np.abs(z).sum()
  t=np.where(r>0., np.log1p(1/np.maximum(r,np.finfo(float).tiny))*LOGFAR,np.inf if inside else 0.)
  v=out[l[1]-Y:h[1]-Y,l[0]-X:h[0]-X]; np.minimum(v,np.where(b,t,np.inf),out=v)
 return out
def zslice(x,b,inside=False):return (np.maximum if inside else np.minimum).reduce([raster(c,b,inside)for c in x])
def metric(x,b):
 a,_=label(x,np.ones((3,3),'i1'));y,z=np.nonzero(x)
 return dict(pixels=int(x.sum()),largest=int(max(np.bincount(a.ravel())[1:],default=0)),
   box=None if not len(y)else [int(z.min()+b[0]),int(y.min()+b[1]),int(z.max()+b[0]),int(y.max()+b[1])])
stages=[]
for j,s in enumerate(d['stages']):
 p=s['pose'];v=s['native']; w,h=d['verifiedNative']['frames'][j][0],(220,285)[j]
 assert s['arm']==j and p['view']==3 and p['mode']=='flight' and p['status']=='flying' and p['route']=='cornwall-roof-low' and h<=p['d']<h+8
 assert abs(p['projection'][14]/(p['projection'][10]+1)-350000)<1e-3
 assert p['y']-p['ground']>60 and w['exact'] and w['sha']==owner and w['pixelCount']==[W,Y] and w['model']==F4(M).T.ravel().tolist()
 assert w['projection']==F4(p['projection']).tolist() and w['inverse']==F4(p['inverse']).tolist() and len(d['verifiedNative']['frames'][j])==1
 assert v['raster']==[W,Y,W,Y,1] and v['format']==[8,8,8,8,24,4] and v['trace'].count([0,4,0,31812])==1
 n=gzip.decompress((S/v['raw']).read_bytes()); assert H(n)==v['sha256'] and len(n)==W*Y*4 and n[3::4]==b'\xff'*(W*Y)
 f=lambda a,m=None: clips(a,m,mat(p['projection']),mat(p['inverse']),mat(w['projection']),mat(w['inverse']))
 B=f(adj,M);C=f(floor);card=f(crowns(np.asarray(p['eye'])));plane=f(air(p,h))
 expected={i:[f(z,M)for z in a] for i,a in A.items()};phase=[]
 for i,(a,b,c,e,orig,new)in expected.items():
  bx=bounds(a+b+c+e);assert bx
  ro,rn,wo,wn=[zslice(t,bx)for t in (a,b,c,e)]
  io,inn=[zslice(t,bx,True)for t in (a,b)]
  # D24 requires at least two fixed depth code separation (and square extrema).
  tau=2/16777215.; aeb=zslice(B,bx);floor0=zslice(C,bx)
  world=np.minimum(aeb,floor0); trees0=zslice(card,bx); plane0=zslice(plane,bx)
  old=np.minimum.reduce([world,wo]+[zslice(g[4],bx)for k,g in expected.items() if k!=i])
  cand=np.minimum.reduce([world,wn]+[zslice(g[5],bx)for k,g in expected.items() if k!=i])
  v0=np.isfinite(io)&(io+tau<old);v1=np.isfinite(inn)&(inn+tau<cand)
  o0=v0&(io+tau<np.minimum(trees0,plane0));o1=v1&(inn+tau<np.minimum(trees0,plane0))
  hull=np.minimum.reduce([ro,rn,wo,wn])
  overlap=np.isfinite(hull)&np.isfinite(aeb)
  # Do not compare two *lower* depth extrema to rule out a potential
  # foreground sample. This descriptive near-near score can undercount;
  # the entire closed planar collision is the strict original peer fence.
  nearhint=overlap&(aeb<=hull+tau)
  phase.append(dict(id=i,roofClosedOuter=metric(np.isfinite(np.minimum(ro,rn)),bx),wholeClosedOuter=metric(np.isfinite(hull),bx),
    untouchedAEBClosedEnvelopeOverlap=metric(overlap,bx),untouchedAEBClosedCapOverlap=metric(np.isfinite(np.minimum(ro,rn))&np.isfinite(aeb),bx),
    untouchedAEBNearNearDepthHintOnly=metric(nearhint,bx),oldPureRoofGeometry=metric(v0,bx),newPureRoofGeometry=metric(v1,bx),
    oldPureKnownPeers=metric(o0,bx),newPureKnownPeers=metric(o1,bx),samePixelWholeSquareBoth=metric(o0&o1,bx)))
 stages.append(dict(travel=p['d'],time=p['t'],agl=p['y']-p['ground'],raw=v['sha256'],ids=phase))
out=dict(scope='Directional geometry from two genuine stock native observations; not replacement, surveyed eaves or proof of visible per-sample ownership.',
 receipt=H(read.read_bytes()),nativeP=owner,faces=H(raw),held=H(held),coowners=H(co),
 method=['Conservative closed square SAT (no pad), signed GPU P/V/M plus JS and float32 sequential/composite arithmetic.',
 'Requires wholly enclosed single cap triangle from the original DoubleSide material. Continuous log depth via affine reciprocal clip W and archived stock far350000 model, with strict two D24 code margin over worst gray-model competitors.',
 'Other typed q031111 interiors and reconstructed archived N112 floor, opaque historical billboards and four reposed stock airframe geometry bounds. Actual current tree/shade/road/airframe parts and full material source not attested by native ledger.',
 'Protect all closed overlaps with untouched typed AEB as prospective geometric exclusion, then independently mark actual pure peers; near-near depth hint cannot rule out foreground. Behind-target overlap alone is not proof of altered co-owner.',
 'No exhaustive shader roundoff or distinct live marked roof coverage, no HUD DOM.'],
 modeledFourCornerTopDeltaM=rim,stages=stages)
O.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
