"""Source-only four-ray screen; no GL, browser, pixels, pose changes or terrain candidate."""
import json,sys, numpy as np
from pathlib import Path
from hashlib import sha256
N=Path(sys.argv[1]); raw=N.read_bytes(); D=json.loads(raw)
assert D['prelock']=='24d3280642ef0fef788e073f2a73058e4ca484578fc2c5710cee42e3aca6bb89'
q=np.array(D['q']); styles=np.array(D['style']); ids=np.arange(len(q)); porch=ids[(ids*3>=29136)&(ids*3<29196)]; hall=ids[styles==47];croft=ids[styles==48]; assert list(map(len,(hall,croft,porch)))==[645,1219,20]
W,H=1080,700
F=[np.array(x)for x in D['forest']]
assert np.array_equal(F[0][:,[0,1,2,5,6,7]],F[1][:,[0,1,2,5,6,7]])
bank=[q[hall],q[croft],q[porch]]
BARY=np.array([[1/3]*3,[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]])
pts=[(BARY@p).reshape(-1,3)for p in bank]
qlo=q.min(1);qhi=q.max(1); qh=np.c_[q.reshape(-1,3),np.ones(len(q)*3)].reshape(-1,3,4)
def normalize(m):
 return m/np.linalg.norm(m,axis=-1,keepdims=True)
def read_pose(p):
 eye=np.array(p['eye'])
 V=np.array(p['V']).reshape(4,4,order='F'); P=np.array(p['P']).reshape(4,4,order='F')
 pv=(P@V).T
 return eye,pv
def screen(eye,pv,world):
 c=np.c_[world.reshape(-1,3),np.ones(world.size//3)]@pv
 return (c[:,:2]/c[:,3,None]*[1,-1]+1)*[W/2,H/2]
def area(pv,world):
 p=screen(None,pv,world).reshape(-1,3,2)
 x=p[:,1]-p[:,0]; y=p[:,2]-p[:,0]
 return abs(x[:,0]*y[:,1]-x[:,1]*y[:,0])*.5
def card_basis(eye,xyz,x0,x1):
 a=xyz[(xyz[:,0]>=x0[0]-34)&(xyz[:,0]<=x1[0]+34)&(xyz[:,2]>=x0[2]-34)&(xyz[:,2]<=x1[2]+34)]
 s=a[:,:3]; h,w=a[:,3],a[:,4]
 ray=normalize(eye-s-np.c_[np.zeros(len(s)),h*.5,np.zeros(len(s))])
 R=normalize(np.c_[ray[:,2]+.00001,np.zeros(len(s)),-ray[:,0]])
 U=normalize(np.cross(ray,R))
 N=np.cross(R,U)
 t=np.clip((ray[:,1]-.19)/.61,0,1)
 t=t*t*(3-2*t); portrait=(1-t)*h*1.04+t*w
 ctr=s+np.c_[np.zeros(len(s)),h*(.47+.18*t),np.zeros(len(s))]
 return ctr,R,U,N,w,portrait
def card_hits(eye,p,cc):
 c,r,u,n,w,h=cc
 if not len(c) or not len(p):return np.full(len(p),False)
 base=np.sum((c-eye)*n,axis=1)[None,:]
 ray=p-eye;dv=ray@n.T
 t=np.divide(base,dv,out=np.full_like(dv,10),where=abs(dv)>1e-9)
 dR=np.sum((eye-c)*r,axis=1)[None,:]+(ray@r.T)*t
 dU=np.sum((eye-c)*u,axis=1)[None,:]+(ray@u.T)*t
 return ((t>0)&(t<1-1e-8)&(abs(dR)<=.5*w)&(abs(dU)<=.5*h)).any(1)
def bounds_for(p,eye):
 return np.minimum(p.min(0),eye),np.maximum(p.max(0),eye)
def score(eye,pv,g):
 p=pts[g];x0,x1=bounds_for(p,eye)
 f=[card_basis(eye,c,x0,x1)for c in F]
 C=[~card_hits(eye,p,v)for v in f]
 ar=area(pv,bank[g]); open0=[float(np.sum(ar*k.reshape(-1,4).mean(1)))for k in C]
 if max(open0)<(90 if g==2 else 180): return [open0,open0]
 ok=np.logical_or.reduce(C); candidate=(qlo<=x1).all(1)&(qhi>=x0).all(1)
 cand=np.where(candidate)[0]; Q=q[cand];a=Q[:,0];e1=Q[:,1]-a;e2=Q[:,2]-a
 S=eye-a;qv=np.cross(S,e1);r0=(qv*e2).sum(1); hits=np.zeros(len(p),bool); yy=np.where(ok)[0]
 for j in range(0,len(yy),160):
  y=yy[j:j+160];r=p[y]-eye
  cv=np.cross(r[:,None,:],e2[None,:,:]);det=(cv*e1[None,:,:]).sum(2)
  dx=np.divide(1.,det,out=np.zeros_like(det),where=abs(det)>1e-12)
  u=(cv*S[None,:,:]).sum(2)*dx;v=(r@qv.T)*dx;t=r0[None,:]*dx
  hit=(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(t>=1e-8)&(t<1-2e-8)
  hits[y]=hit.any(1)
 out=[float(np.sum(ar*(k&~hits).reshape(-1,4).mean(1)))for k in C]
 return [open0,out]
tracks=[]; alln=0; rawmax=(0,None,None); blockedmax=(0,None,None);passing=[]
for m in D['frames']:
 local=[]; vp=[]
 for p in m['poses']:
  eye,pv=read_pose(p)
  o,inside=score(eye,pv,2)
  p0={k:p[k]for k in ('k','d','agl')}
  row={**p0,'beforeQBlocks':o,'porch':inside}
  if min(o)>rawmax[0]:rawmax=(min(o),list(m['grid']),row)
  if min(inside)>blockedmax[0]:blockedmax=(min(inside),list(m['grid']),row)
  if min(inside)<90: continue
  Nh=score(eye,pv,0)[1]; Nc=score(eye,pv,1)[1]
  row.update(hall=Nh,croft=Nc)
  local.append(row)
  if min(Nh)>=180 and min(Nc)>=180:vp.append(row)
  alln+=1
 if not local:continue
 tracks.append(dict(grid=m['grid'],site=m['site'],primaries=vp,porchOnly=local,terrainMin=m['min']))
 for a,row in enumerate(vp):
  for b,x in enumerate(vp[a+1:],a+1):
   if x['k']-row['k']!=9*(b-a):break
   if x['k']-row['k']>=54 and x['d']-row['d']>=32 and row['k']<=675:
    passing.append(dict(grid=m['grid'],site=m['site'],span=[row,x],minimum=min(v for it in vp[a:b+1] for v in it['porch']),count=b-a+1,terrainMin=m['min']))
passing.sort(key=lambda p:(p['span'][0]['k'],-p['minimum'],p['grid']))
r={'scope':'Four-ray source screen only. Entire exact stock opaque cards without atlas alpha; exact native eligibility remains separate.',
 'inputSHA256':sha256(raw).hexdigest(),'gridCount':216,'poseEligibleSites':len(D['frames']),'poses':sum(len(m['poses'])for m in D['frames']),
 'forestCensus':[len(f)for f in F],'largestBothHeightPorchProxyBeforeQ':rawmax,'largestBothHeightPorchProxyAfterQ':blockedmax,
 'porchPassSites':len(tracks),'porchPassPoses':alln,'withBothBodies':sum(len(t['primaries'])for t in tracks),
 'sustained':len(passing),'lead':passing[0]if passing else None}
print(json.dumps(r,indent=2))
