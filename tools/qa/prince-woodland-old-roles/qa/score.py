"""Original Prince 4× MSAA geometric authority; ambiguous samples do not vote for a root."""
from pathlib import Path
import hashlib,json,numpy as np
from PIL import Image
from scipy.ndimage import label
from endpoints import decode
roles=['old','off','unionA','unionB','id0A','id0B','id1A','id1B','nearA','nearB','farA','farB','aircraftA','aircraftB','restored'];H=lambda v:hashlib.sha256(v).hexdigest()
def bound(points,sigma):
 out=[]
 for i,b in enumerate(points):
  a=points[i-1];x,y=sigma(a),sigma(b)
  if (x>=0)!=(y>=0):out.append(a+(b-a)*(x/(x-y)))
  if y>=0:out.append(b)
 return out
def card(q,row):
 _,_,_,h,w,_,_=row;root=np.asarray(row[:3]);c=np.asarray(q['pose']);ray=c-(root+[0,.5*h,0]);ray/=np.linalg.norm(ray);right=np.array([ray[2]+.00001,0.,-ray[0]]);right/=np.linalg.norm(right);up=np.cross(ray,right);up/=np.linalg.norm(up)
 t=np.clip((ray[1]-.19)/(.80-.19),0,1);t=t*t*(3-2*t);p=h*1.04*(1-t)+w*t;ctr=root+[0,h*(.47+.18*t),0]
 par=np.array(q['metric']['position']).reshape(-1,3);vert=ctr+par[:,0,None]*w*right+par[:,1,None]*p*up;M=np.array(q['matrixP']).reshape(4,4).T@np.array(q['matrixV']).reshape(4,4).T
 clip=np.c_[vert,np.ones(len(vert))]@M.T;edges=np.asarray(q['metric']['index']).reshape(-1,3);mask=np.zeros((760,1200),bool)
 for ix in edges:
  poly=list(clip[ix])
  for ax in range(3):
   for s in [1,-1]:poly=bound(poly,lambda a:a[3]+s*a[ax])if poly else []
  if len(poly)<3:continue
  z=np.array([[600*(1+u[0]/u[3]),380*(1-u[1]/u[3])]for u in poly])
  area=sum(a[0]*b[1]-a[1]*b[0]for a,b in zip(z,np.roll(z,-1,axis=0)))
  if area<0:z=z[::-1]
  lo=np.maximum([0,0],np.ceil(z.min(0)-1.).astype(int));hi=np.minimum([1199,759],np.floor(z.max(0)).astype(int))
  if np.any(lo>hi):continue
  x,y=lo;sx,sy=hi;Y,X=np.ogrid[y:sy+1,x:sx+1];hit=np.ones((sy-y+1,sx-x+1),dtype=bool)
  for a,b in zip(z,np.roll(z,-1,axis=0)):
   dx,dy=b-a;hit&=dx*(Y+.5-a[1])-dy*(X+.5-a[0])>=-(abs(dx)+abs(dy))*.5
  mask[y:sy+1,x:sx+1]|=hit
 return mask
def apply(raw,q,index,master):
 orig=Image.open(raw/f'{index}-old.png').convert('RGBA');alpha=np.asarray(orig)[:,:,3];assert orig.size==(1200,760)and np.all(alpha==255)
 frames={k:np.asarray(Image.open(raw/f'{index}-{k}.png').convert('RGBA'))for k in roles}
 assert all(np.array_equal(v[:,:,3],alpha)for v in frames.values())
 rec=q['native'];assert rec['old']==rec['off']==rec['restored']
 for k in roles:
  for h in ('queue','calls','triangles','crown','shade','planeDraws','planeRefs','planeRoster'):assert rec[k][h]==rec['old'][h]
  assert H((raw/f'{index}-{k}.png').read_bytes())==rec[k]['png']and H(frames[k].tobytes())==rec[k]['RGBA']
 def sv(k):return frames[k+'A'][:,:,:3].astype('i2')-frames[k+'B'][:,:,:3].astype('i2')
 def full(k):return (sv(k)==[255,-255,255]).all(2)
 union=(sv('union')!=0).any(2);ufull=full('union')
 reg=q['reg'];eligible=[r['id']for r in reg if r['admitted']];assert all(r['tuple']==z['rootAndUnmodifiedH_WFamilyTone']and z['id']==r['uid'] and r['id']==n+1 for n,(r,z)in enumerate(zip(reg,master['eligibleActualNativeListedSignedRows'])))
 ids,pure=decode([(frames[p+'A'],frames[p+'B'])for p in ('id0','id1')],alpha,allowed=eligible,bits=4);assert not np.any(pure&~ufull);ids=np.where(ufull,ids,0)
 support=np.zeros_like(pure);stats=[];leaders=0
 for r in reg:
  allowed=card(q,r['tuple']) if r['admitted']else np.zeros_like(pure);support|=allowed
  mask=ids==r['id'];yy,xx=np.nonzero(mask);t,n=label(mask,np.ones((3,3),np.uint8));big=0 if not n else int(np.bincount(t.ravel())[1:].max())
  extent=[int(np.ptp(xx)+1),int(np.ptp(yy)+1)]if len(yy)else[0,0];spill=int((mask&~allowed).sum());passes=len(xx)>=64 and big>=24 and min(extent)>=9 and not spill
  stats.append({'role':r['id'],'expected':r['expected'],'admitted':r['admitted'],'purePixels':len(xx),'largest8Connected':big,'extent':extent,'outsideOwnClosedCard':spill,'legible':bool(passes)});leaders+=int(passes)
 allchanges=np.logical_or.reduce([np.any(frames[k]!=frames['old'],axis=2)for k in ['unionA','unionB','id0A','id0B','id1A','id1B']])
 controls={k:[int(full(k).sum()),int((full(k)&union).sum())]for k in ('near','far','aircraft')}
 out={'unionAny':int(union.sum()),'unionFull':int(ufull.sum()),'pureRoleTotal':int((ids>0).sum()),'allSignedChangesOutsideOriginalCardUnion':int((allchanges&~support).sum()),'unionOutsideOriginalCardUnion':int((union&~support).sum()),'protectedPureAndSignedIntersections':controls,'legibleCount':leaders,'roles':stats,'pass':False}
 out['pass']=bool(leaders>=4 and not out['allSignedChangesOutsideOriginalCardUnion']and not out['unionOutsideOriginalCardUnion']and all(n>0 and overlap==0 for n,overlap in controls.values())and not any(v['outsideOwnClosedCard']for v in stats));return out
