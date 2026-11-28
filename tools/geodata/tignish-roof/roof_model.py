import numpy as np
from scipy.optimize import least_squares
def features(xy,phi,b):
 u=np.array([np.cos(phi),np.sin(phi)]);v=np.array([-np.sin(phi),np.cos(phi)])
 s=xy@u-b;t=xy@v
 return s,t
def roof(xy,v):
 p,h,b,k1,k2,l=v;s,t=features(xy,p,b)
 return h-k1*np.maximum(s,0)-k2*np.maximum(-s,0)+l*t
def summary(res):
 return [float(v) for v in (np.median(abs(res)),np.quantile(abs(res),.90),np.quantile(abs(res),.97),np.median(res))]
def fit(xyz,o):
 X=xyz[:,:2]-o;z=xyz[:,2];z0=np.median(z);Y=z-z0
 H=np.c_[np.ones(len(X)),X]
 p=least_squares(lambda a:H@a-Y,np.linalg.lstsq(H,Y,rcond=None)[0],loss='soft_l1',f_scale=.15).x;p[0]+=z0
 seeds=[]
 for phi in np.arange(0,np.pi,np.pi/30):
  s0=X@np.array([np.cos(phi),np.sin(phi)])
  for b in np.quantile(s0,[.22,.36,.5,.64,.78]):
   s,t=features(X,phi,b)
   M=np.c_[np.ones(len(s)),-np.maximum(s,0),-np.maximum(-s,0),t]
   a=np.linalg.lstsq(M,Y,rcond=None)[0];a[1:3]=np.clip(a[1:3],.1201,1.3499);a[3]=np.clip(a[3],-.1399,.1399)
   a[0]+=np.median(Y-M@a)
   v=np.array([phi,a[0],b,a[1],a[2],a[3]])
   e=abs(roof(X,v)-Y);cost=np.mean(np.sqrt(.15**2+e**2))
   seeds.append((cost,v))
 candidates=[]
 for _,v in sorted(seeds,key=lambda t:t[0]):
  # Unoriented normal-angle suppression.
  if all(abs(np.cos(v[0]-q[0]))<.992 for q in candidates):candidates.append(v)
  if len(candidates)>=4:break
 L=2*np.max(np.linalg.norm(X,axis=1));c=[]
 for v in candidates:
  m=least_squares(lambda a:roof(X,a)-Y,v,bounds=([-4,-100,-L,.12,.12,-.14],[8,100,L,1.35,1.35,.14]),loss='soft_l1',f_scale=.15,max_nfev=180)
  c.append((m.cost,m.x))
 a=min(c,key=lambda v:v[0])[1];a[1]+=z0
 flat=float(np.median(z));res=roof(X,a)-z;s,_=features(X,*[a[0],a[2]])
 return dict(roof=a.tolist(),flat=flat,single=p.tolist(),train=dict(roof=summary(res),single=summary(H@p-z),flat=summary(flat-z),counts=[int((s<0).sum()),int((s>=0).sum())]))
