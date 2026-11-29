"""Original Kings 4× MSAA geometric authority; ambiguous samples do not vote for a root."""
from pathlib import Path
import hashlib,json,numpy as np
from PIL import Image
from scipy.ndimage import label
from endpoints import decode
roles=['old','off','unionA','unionB','id0A','id0B','nearA','nearB','farA','farB','aircraftA','aircraftB','restored'];H=lambda v:hashlib.sha256(v).hexdigest()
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
 reg=q['register'];expected=master['immutableWords'][index//2];assert [z['words']for z in reg]==expected
 views={k:np.asarray(Image.open(raw/f'{index}-{k}.png').convert('RGBA'))for k in roles};old=views['old'];a=old[:,:,3];assert old.shape==(760,1200,4);assert all(np.array_equal(v[:,:,3],a)for v in views.values())
 proof=q['native'];assert all(H((raw/f'{index}-{k}.png').read_bytes())==proof[k]['png']and H(views[k].tobytes())==proof[k]['RGBA']and H(views[k][::-1].tobytes())==proof[k]['pixels']for k in roles)
 def same(a,b):
  return np.array_equal(a,b)
 ref=proof['old'];states={};
 for name in roles:
  z=proof[name];assert all(z[slot]==ref[slot]for slot in ('queueSHA','calls','triangles','crown','shade','planeDraws','airRoster'));assert len(z['physical'])==2 and z['crown']==z['shade']==1 and len(z['airRoster'])>0
  ph={p['role']:p for p in z['physical']};assert set(ph)=={'crown','shadow'}and all(x['samples']==4 and x['depthTest']for x in ph.values());assert ph['crown']['a2c']and ph['crown']['depthWrite']and not ph['shadow']['depthWrite'];states[name]=ph
 for name,ph in states.items():
  assert ph['shadow']==states['old']['shadow']
  assert {k:v for k,v in ph['crown'].items()if k not in('program','vao')}=={k:v for k,v in states['old']['crown'].items()if k not in('program','vao')}
  assert ph['crown']==states['off' if name not in('old','restored','aircraftA','aircraftB')else 'old']['crown']
 assert same(views['off'],old)and same(views['restored'],old)and proof['old']['png']==proof['restored']['png']==proof['off']['png']
 def sv(k):return views[k+'A'][:,:,:3].astype(np.int16)-views[k+'B'][:,:,:3].astype(np.int16)
 def full(k):return (sv(k)==[255,-255,255]).all(axis=2)
 union=(sv('union')!=0).any(2);f=full('union');allowed=[z['id']for z in reg if z['admitted']]
 if allowed: ids,pure=decode([(views['id0A'],views['id0B'])],a,allowed=allowed,bits=3)
 else: ids=np.zeros_like(a,dtype=np.uint32);pure=np.zeros_like(f,dtype=bool)
 ids=np.where(f,ids,0);wrong=int((pure&~f).sum());stats=[];foot=np.zeros_like(f);allchg=np.logical_or.reduce([np.any(views[z]!=old,axis=2)for z in('unionA','unionB','id0A','id0B')])
 for r in reg:
  p=card(q,r['tuple'])if r['admitted']else np.zeros_like(f);foot|=p;mask=ids==r['id'];yy,xx=np.nonzero(mask);cc,n=label(mask,np.ones((3,3),np.uint8));largest=0 if not n else int(np.bincount(cc.ravel())[1:].max());extent=[int(np.ptp(xx)+1),int(np.ptp(yy)+1)]if len(xx)else[0,0];spill=int((mask&~p).sum());legible=len(xx)>=64 and largest>=24 and min(extent)>=9 and not spill;stats.append(dict(id=r['id'],admitted=r['admitted'],pure=len(xx),largest8=largest,extent=extent,outsideOwn=spill,legible=bool(legible)))
 controls={k:[int(full(k).sum()),int((full(k)&union).sum())]for k in('near','far','aircraft')}
 members=[s['id']for s in stats if s['legible']];outside=int((allchg&~foot).sum());scope=int((union&~foot).sum())
 return dict(register=stats,legible=members,purePixels=int((ids>0).sum()),unionPixels=int(union.sum()),unionFull=int(f.sum()),partialOrUnassignable=int((union&(ids==0)).sum()),allSignedOutside=outside,unionOutside=scope,pureNotUnion=wrong,protected=controls,correctScope=bool(not any([wrong,outside,scope])and all(z[0]>0 and not z[1]for z in controls.values())and not any(s['outsideOwn']for s in stats)))
