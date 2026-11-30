"""CPU pixel-centre upper/audited silhouette visibility, no graphics device."""
from pathlib import Path
import json,base64,hashlib,gzip,sys
import numpy as np
from scipy.ndimage import binary_erosion
R=json.loads(Path('ROUTE.json').read_bytes())
raw=Path(sys.argv[1]).read_bytes()
G=json.loads(gzip.decompress(raw) if str(sys.argv[1]).endswith('.gz')else raw)
Z=lambda a:np.array(a).reshape(-1,3,3)
old=np.concatenate([Z(s['typedWorldXYZ'])for s in G['currentOrdinaryAEB']]+[Z(G['archivedActualFloor']['mesh'])],axis=0)
sh=G['archivedTreeShade'];fb=base64.b64decode(sh['binary']);assert hashlib.sha256(fb).hexdigest()==sh['sha']
T=np.frombuffer(fb,'<f4').reshape(-1,11).astype('d');assert len(T)==sh['rows']
b=G['cropXZ'];X=T[:,[0,2]];rr=np.hypot(.52*np.maximum(T[:,3],T[:,4]),.52*T[:,4])
keep=((X+rr[:,None]>=b[:2])&(X-rr[:,None]<=b[2:])).all(axis=1)
T=T[keep]
def cards(e):
 # Exact old camera-facing stock vertex envelope, conservatively fully
 # filled (never infer texture silhouettes or actual later live residency).
 stems=T[:,:3];h,w=T[:,3:5].T
 ray=e[None]-stems-np.c_[h*0,h*.5,h*0]
 ray/=np.linalg.norm(ray,axis=1)[:,None]
 r=np.c_[ray[:,2]+.00001,ray[:,0]*0,-ray[:,0]]
 r/=np.linalg.norm(r,axis=1)[:,None];u=np.cross(ray,r)
 u/=np.linalg.norm(u,axis=1)[:,None]
 a=np.clip((ray[:,1]-.19)/(.80-.19),0,1);tile=a*a*(3-2*a)
 portrait=h*1.04*(1-tile)+w*tile
 p=stems+np.c_[h*0,h*(.47+(.65-.47)*tile),h*0]
 r*=w[:,None]*.5;u*=portrait[:,None]*.5
 Q=np.stack([p-r-u,p-r+u,p+r+u,p+r-u],axis=1)
 return np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
def proj(M,v):return (M@np.c_[v.reshape(-1,3),np.ones(v.size//3)].T).T.reshape(-1,3,4)
planes=np.array([[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]],dtype='d')
W,H=1200,760
def raster(M,v,box):
 x,y,t,b=box;d=np.full((b-y,t-x),np.inf)
 p=proj(M,v);w=p[:,:,3]
 later=(p@planes.T>=0).any(1).all(1)
 ws=np.where(w>0,w,1.)
 ndc=p[:,:,:3]/ws[:,:,None]
 ss=(ndc[:,:,:2]*[1,-1]+1)*[W/2,H/2]
 visible=((ss.max(1)>=[x,y])&(ss.min(1)<=[t,b])).all(1)&(w>.08).all(1)
 # Native frustum, not a near-bit camera guess. Skip any polygon fully
 # beyond the same exact homogeneous plane; clip any remainder.
 for i in np.flatnonzero(visible|((~(w>.08).all(1))&later)):
  s=ss[i];z=ndc[i,:,2]
  if not visible[i]:
   vv=p[i].tolist()
   for k in planes:
    pts=[]
    if not vv:break
    for j,B in enumerate(vv):
     A0=vv[j-1];f0,f1=np.dot(A0,k),np.dot(B,k)
     if (f0>=0)!=(f1>=0):
      c=f0/(f0-f1);pts.append((np.array(A0)+c*(np.array(B)-A0)).tolist())
     if f1>=0:pts.append(B)
    vv=pts
   if len(vv)<3:continue
   vv=np.asarray(vv);assert all(vv[:,3]>1e-6)
   q=vv[:,:3]/vv[:,3,None];s=(q[:,:2]*[1,-1]+1)*[600,380];z=q[:,2]
  for j in range(1,len(s)-1):
   sub=np.array([0,j,j+1]);a=s[sub];zz=z[sub]
   xo,yo=np.maximum(np.floor(a.min(0)).astype(int),[x,y]);xt,yt=np.minimum(np.ceil(a.max(0)).astype(int),[t,b])
   if xt<=xo or yt<=yo:continue
   D=(a[1,0]-a[0,0])*(a[2,1]-a[0,1])-(a[2,0]-a[0,0])*(a[1,1]-a[0,1])
   if abs(D)<1e-12:continue
   u=np.arange(xo,xt)[None,:]+.5-a[0,0];v=np.arange(yo,yt)[:,None]+.5-a[0,1]
   S=((a[2,1]-a[0,1])*u-(a[2,0]-a[0,0])*v)/D
   T=((a[1,0]-a[0,0])*v-(a[1,1]-a[0,1])*u)/D
   hit=(S>=-1e-9)&(T>=-1e-9)&(S+T<=1+1e-9)
   z0=zz[0]+S*(zz[1]-zz[0])+T*(zz[2]-zz[0])
   vv=d[yo-y:yt-y,xo-x:xt-x]
   vv[:]=np.minimum(vv,np.where(hit,z0,np.inf))
 return d
out=[];caps=R['roles']
for f in R['runs']:
 for j,c in enumerate(f['checkpoints']):
  hz=f['hz'];cut=c['window'][0];ac=next(z for z in G['aircraft']if z['hz']==hz and z['cut']==cut)
  A=Z(ac['worldXYZ']);trees=cards(np.asarray(c['eye']))
  M=np.asarray(c['P']).reshape(4,4).T@np.asarray(c['V']).reshape(4,4).T
  counts=[]
  for k,t in enumerate(caps):
   q=c['old'][k];x,y=np.floor(q['lo']).astype(int)-1;xx,yy=np.ceil(q['hi']).astype(int)+1
   area=[x,y,xx,yy]
   d=raster(M,Z(t['old']),area)
   d0=raster(M,old,area);d1=raster(M,A,area);d2=raster(M,trees,area)
   subject=np.isfinite(d)
   a=subject&(d<=d0+1e-9)
   b=a&(d<=d1+1e-9);c0=b&(d<=d2+1e-9)
   robust=binary_erosion(c0,iterations=1)
   counts.append({'id':t['id'],'sourceCentreHits':int(subject.sum()),
    'retainOverTypedOldAEBAndFloor':int(a.sum()),'retainPastStockAirframeOrPropSweepIncludingTransparent':int(b.sum()),
    'retainPastAllArchivedFullOldTreeCardRects':int(c0.sum()),'erodedOneCardinalPixelReserveOnlyNotMSAA':int(robust.sum())})
  out.append({'hz':hz,'cut':cut,'actualLaterMayDiffer':True,'data':counts})
print(json.dumps({'scope':'Old static typed world and stock airframe exact mesh forecast. Actual native and live crown/draw/admission unknown. No captured active candidate.',
 'rolesAndCoverRayBoxXZ':G['cropXZ'],'oldReceiver':[G['archivedActualFloor'][k]for k in ('P','E','seams')],
 'oldTreesArchiveSHA256':sh['sha'],'cropFullCards':len(T),
 'all':out,'eachCutMinimumRoughInteriorPixelReserve':[[min(z['data'][k]['erodedOneCardinalPixelReserveOnlyNotMSAA']for z in out if z['cut']==cut)
   for k in range(3)] for cut in [220,285]],'alphaOrColourNeverRead':True,'notNative':True},indent=2))
