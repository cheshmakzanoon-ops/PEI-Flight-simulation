import sys,json,math,numpy as np
from hashlib import sha256
d=json.load(open(sys.argv[1])); W,H=1080,700
print('CPU', {k:d[k]for k in ('home','centre','swept','atMin','unique','parts','hash')})
q=np.array(d['tri']);sty=np.array(d['style']);idx=np.arange(len(sty))*3
A=np.array(d['airTris'])
path=np.array(d['path']); points=q[:,:,[0,2]]
s0=path[0,[0,2]];s1=path[-1,[0,2]];dir=(s1-s0)/np.linalg.norm(s1-s0);cross=dir[[1,0]]*[1,-1]
lateral=(points-s0)@cross; forward=(points-s0)@dir
consider=(lateral.min(1)<=15)&(lateral.max(1)>=-15)&(forward.min(1)<=np.linalg.norm(s1-s0)+15)&(forward.max(1)>=-15)
r0=[float(q[consider,:,1].max()) if consider.any() else None,int(consider.sum()),float(path[:,1].min()),float(path[:,1].max())]
print('global swept ±15m q mesh AABB highest/count & global low/high y',r0)
lo,zs=101,102
others=np.where(sty==47,47,np.where((idx>=29136)&(idx<29196),58,np.where(sty==48,48,1)))
body={'Hall':47,'Croft-unless-porchback':48,'Croft-back':58}
def masks(out):
 return [int((out==v).sum())for v in [47,48,58,201,202,203]]
def project(pos,pv):
 sc=np.c_[pos.reshape(-1,3),np.ones(pos.size//3)].reshape(pos.shape[0],3,4)@pv.T
 return sc
def draw(clip,tag,z,out,roi):
 x0,y0,x1,y1=roi
 for k,c in enumerate(clip):
  if (c[:,3]<=0).any():
   if (c[:,3]<=.08).all():continue
   p=c
   r=[]
   for a,b in zip(p,np.roll(p,-1,axis=0)):
    aa,bb=a[3]-.08,b[3]-.08
    if aa>=0:r.append(a)
    if ((aa>=0)!=(bb>=0)):r.append(a+(b-a)*aa/(aa-bb))
   if len(r)>2:draw(np.array([[r[0],r[i],r[i+1]]for i in range(1,len(r)-1)]),np.repeat(tag[k],len(r)-2),z,out,roi)
   continue
  co=c[:,:3]/c[:,3,None]; xy=(co[:,:2]*[1,-1]+1)*[W/2,H/2]
  a,b,c=xy
  xLo=max(x0,int(np.ceil(xy[:,0].min()-.5)));xHi=min(x1,int(np.floor(xy[:,0].max()-.5)))
  yLo=max(y0,int(np.ceil(xy[:,1].min()-.5)));yHi=min(y1,int(np.floor(xy[:,1].max()-.5)))
  if xLo>xHi or yLo>yHi:continue
  den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if abs(den)<1e-11:continue
  Y,X=np.mgrid[yLo:yHi+1,xLo:xHi+1]
  u=((b[1]-c[1])*(X+.5-c[0])+(c[0]-b[0])*(Y+.5-c[1]))/den
  v=((c[1]-a[1])*(X+.5-c[0])+(a[0]-c[0])*(Y+.5-c[1]))/den
  w=1-u-v; depth=np.array([u,v,w]).transpose(1,2,0)@co[:,2]
  select=(u>=0)&(v>=0)&(w>=0)&(depth>=-1)&(depth<=1)&(depth<z[Y,X])
  z[Y[select],X[select]]=depth[select];out[Y[select],X[select]]=tag[k]
def eyeCard(b,eye,heightBound=False):
 x,y,z,h,w,_,_=b
 if heightBound:w=30*w/h;h=30
 stem=np.array([x,y,z]);ray=eye-(stem+[0,.5*h,0]);ray/=np.linalg.norm(ray)
 a=np.array([ray[2]+.00001,0,-ray[0]]);a/=np.linalg.norm(a);u=np.cross(ray,a);u/=np.linalg.norm(u)
 t=np.clip((ray[1]-.19)/(.80-.19),0,1);t=t*t*(3-2*t)
 p=stem+[0,h*(.47+.18*t),0]; hr=h*1.04*(1-t)+w*t
 corners=[p+A*w*a+B*hr*u for A,B in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))]
 return [[corners[i]for i in js]for js in ([0,1,3],[1,2,3])]
def P(p, t):
 Y=t['heading'];X=t['pitch']; RY=np.array([[np.cos(-Y),0,np.sin(-Y)],[0,1,0],[-np.sin(-Y),0,np.cos(-Y)]])
 RX=np.array([[1,0,0],[0,np.cos(X),-np.sin(X)],[0,np.sin(X),np.cos(X)]])
 return p@(RY@RX).T+[t['x'],t['y'],t['z']]

part=d['parts'][1]; ax=np.array(part['outward']); dep=-(q[:,:,[0,2]]-part['origin'])@ax
pane=np.where((sty==47)&(np.asarray(d['faceRole'])==45)&(np.abs(dep-.29)<.0002).all(1))[0]
assert pane.tolist()==[6197,6198,6233,6234,6269,6270]
print('literal pane vertex ranges',[(int(pane[i]*3),int((pane[i+1]+1)*3)) for i in (0,2,4)])
base=np.where(sty==47,47,1)
for j,x in enumerate(pane):base[x]=11+j//2
native=json.load(open(sys.argv[2])) if len(sys.argv)>2 else None
def counts(out):return [int((out==v).sum()) for v in (11,12,13)]
for rank,basePose in enumerate(d['selected']):
 src=[('first CPU',basePose),('last CPU',basePose['clips'][1])]
 if native:
  n=native.get('cuts',{}).get(str(basePose['k']))
  if n:
   src.append(('actual PRJ',{'d':n['d'],'eye':n['camera'],'P':n['cameraP'],'V':n['cameraV'],'f':dict(basePose['f'],x=n['position'][0],y=n['position'][1],z=n['position'][2])}))
 for name,f in src:
  pv=np.array(f['P']).reshape(4,4,order='F')@np.array(f['V']).reshape(4,4,order='F')
  c=project(q,pv); p0=c[pane]; assert (p0[:,:,3]>0).all()
  plat=(p0[:,:,:2]/p0[:,:,3,None]*[1,-1]+1)*[W/2,H/2]
  L=np.maximum([0,0],np.floor(plat.min(axis=(0,1))).astype(int));U=np.minimum([W-1,H-1],np.ceil(plat.max(axis=(0,1))).astype(int));roi=(*L,*U)
  v=plat[:,1]-plat[:,0];w=plat[:,2]-plat[:,0];geom=(abs(v[:,0]*w[:,1]-v[:,1]*w[:,0])*.5).reshape(3,2).sum(1)
  z=np.full((H,W),np.inf);o=np.zeros((H,W),np.uint8)
  draw(c[pane],base[pane],z,o,roi)
  glass=counts(o)
  draw(c[base==47],base[base==47],z,o,roi)
  house=counts(o)
  draw(c[base==1],base[base==1],z,o,roi)
  town=counts(o)
  draw(project(P(A,f['f']),pv),np.full(len(A),201),z,o,roi)
  air=counts(o)
  # Record real geometry proxy, not exact native fragmentation.
  for tall,tag in ((False,202),(True,203)):
   z0=z.copy();o0=o.copy()
   ve=np.array([t for b in d['currentCanopy'][rank] for t in eyeCard(b,np.array(f['eye']),tall)])
   if len(ve):draw(project(ve,pv),np.full(len(ve),tag),z0,o0,roi)
   if tall:tallM=counts(o0)
   else:tree=counts(o0)
  print(rank,name,round(f['d'],6),'projected face area',np.round(geom,2).tolist(),'ROI',tuple(map(int,roi)),
    'glass only/with trim + self/other q/aircraft/fallback cards/30m cards',glass,house,town,air,tree,tallM)
