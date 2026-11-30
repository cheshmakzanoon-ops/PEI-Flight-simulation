"""Reconstruct exact independent 4.2mm overlay from signed predecessor typed surface lanes.
Never imports application code or renders. Shape, projected bound, and saved native optical only."""
from hashlib import sha256
from pathlib import Path
import argparse, json, math, importlib.util, gzip
from scipy import ndimage
from PIL import Image
import numpy as np
p=argparse.ArgumentParser()
p.add_argument('artist',type=Path);p.add_argument('inputs',type=Path);p.add_argument('capsule',type=Path)
p.add_argument('--case',type=Path);p.add_argument('--out',type=Path,required=True)
a=p.parse_args();U,B=a.artist,a.inputs
D=lambda n:json.loads(n.read_bytes());H=lambda b:sha256(b).hexdigest()
locked='eb84ee03986d0d4bb873ae6e38fb363d420cbfa407373c06f9bca37de82b0a38'
assert H(a.capsule.read_bytes())==locked
caps=D(a.capsule);mm=D(U/'MESH.json');fit=D(U/'FIT.json');assoc=D(U/'ASSOCIATION.json')
assert H((U/'MESH.json').read_bytes())=='089a84eceab6efcd0b97f322cf414214404fad872fa43803937d78805d9b556b'
assert H((U/'FIT.json').read_bytes())=='9e37d9bdf4ba4755f917c06aa6aa8a3d900b0d5547fc19cbfb86f9b0a94a425f'
K=[12642,12643,12644]
def typed(kind,name,t,w):
 raw=(B/(kind+'-'+name+'.bin')).read_bytes();assert H(raw)==assoc['signedReceiver'][kind][name]['sha256']
 return np.frombuffer(raw,t).reshape(-1,w)
G=typed('ground','position','<f4',3);E=typed('ground','index','<u2',3)
R=typed('road','position','<f4',3).reshape(-1,3,3)[512:526]
WIDTHS=[('position',3),('uv',2),('normal',3),('mapleRoadbedChart',4)]
def lane(typ,n,w):
 k=typ+'-'+n+'.f32le'
 s=(U/'payload'/(k+'.gz')).read_bytes();f=mm['bits'][k];assert H(s)==f['sha']
 raw=gzip.decompress(s);assert H(raw)==f['rawSha'] and len(raw)==f['bytes']
 return np.frombuffer(raw,'<f4').reshape(-1,w)
# The signed issued export starts with 12769 literal old vertex rows followed
# by ordered original-chart and thereafter curtain triangle triples.
z=12769
base=lane('neutral','position',3)[z:].reshape(-1,3,3)
raised=np.concatenate([lane('raised',n,w)[z:] for n,w in WIDTHS],axis=1).astype('f8').reshape(-1,3,12)
N=len(base);assert N==461 and len(raised)==N+68
assert np.array_equal(raised[:N,:,:3].astype('f4'),np.asarray([r['raised']for r in mm['parts']],dtype='f4'))
assert np.array_equal(base,np.asarray([r['neutral']for r in mm['parts']],dtype='f4'))
anchors={}
for x,y,z0 in base.reshape(-1,3):anchors[x,z0]=max(float(y),anchors.get((x,z0),float('-inf')))
def triangle_clip(array,h):
 # Independently traverse the three directed source edges. The canonical
 # serialized fan starts from the first surviving original/crossing edge.
 result=[]
 for i,(r,s) in enumerate(zip(array,np.roll(array,-1,axis=0))):
  q,t=float(h[i]),float(h[(i+1)%3])
  if q>=.0042:result.append(r)
  if (q>=.0042)!=(t>=.0042):
   w=(.0042-q)/(t-q);assert 0<=w<=1
   result.append(r+(s-r)*w)
 if len(result)<3:return []
 return [np.stack([result[0],result[j],result[j+1]]) for j in range(1,len(result)-1)]
top=[];skirt=[];parents=[];sign=[]
for i,x in enumerate(raised):
 if i<N:
  arch=mm['parts'][i];side=arch['role']
  if not side or not np.any(x[:,10]>0):continue
  assert np.all(x[:,11]==side)
  h=x[:,1]-base[i,:,1].astype('f8')
  polys=triangle_clip(x,h);top.extend(polys)
  parents.extend([arch['face']]*len(polys));sign.extend([side]*len(polys))
 else:
  assert np.all(x[:,11]==0)
  h=np.asarray([y-anchors[u,v]for u,y,v in x[:,:3]])
  skirt.extend(triangle_clip(x,h))
assert len(top)==408 and len(skirt)==100
z=np.asarray(top+skirt,'<f4')
pins={}
l0=0
for name,n in WIDTHS:
 lane0=z[:,:,l0:l0+n].copy();l0+=n;pins[name]=H(lane0.tobytes())
assert pins==caps['lanes'] and z.nbytes==73152
raw=z[:,:,:3]
nt=len(top);op=raw[:nt]
M,RM=fit['typedGroundMatrix'],fit['typedRoadMatrix']
def eps_corr(dt):
 shift=np.asarray(M[12:15],dtype=dt)
 a=(op.astype(dt)+shift).astype('f8');near=(G[E[K]].astype(dt)+shift).astype('f8')
 origin=shift.astype('f8')
 basis=lambda q:np.c_[q[:,[0,2]]-origin[[0,2]],np.ones(len(q))]
 F={k:np.linalg.solve(basis(v),v[:,1])for k,v in zip(K,near)}
 clearance=[q[:,1]-basis(q)@F[k]for q,k in zip(a,parents)]
 m=np.concatenate(clearance)
 rr=(R.astype(dt)+np.asarray(RM[12:15],dtype=dt)).astype('f8')
 cr=lambda a,b:a[0]*b[1]-a[1]*b[0]
 def clip_polygon(poly,t):
  if cr(t[1]-t[0],t[2]-t[0])<0:t=t[[0,2,1]]
  for j in range(3):
   if len(poly)==0:break
   p0,p1=t[j],t[(j+1)%3];direction=p1-p0;out=[]
   for x,y in zip(poly,np.roll(poly,-1,axis=0)):
    h0,h1=cr(direction,x-p0),cr(direction,y-p0)
    if h0>=0:out.append(x)
    if (h0>=0)!=(h1>=0):out.append(x+(y-x)*(h0/(h0-h1)))
   poly=np.array(out)
  return poly
 mn=1e3;inter=0.
 for q in a:
  ba=basis(q);qa=ba[:,:2];floor=np.linalg.solve(ba,q[:,1])
  for r in rr:
   bb=basis(r);rb=bb[:,:2]
   if np.any(qa.min(0)>rb.max(0))or np.any(qa.max(0)<rb.min(0)):continue
   poly=clip_polygon(qa,rb)
   if len(poly)<3:continue
   u=poly-poly[0];area=.5*abs(sum(cr(x,y)for x,y in zip(u[:-1],u[1:])))
   if area<1e-12:continue
   road=np.linalg.solve(bb,r[:,1])
   mn=min(mn,float(np.min(np.c_[poly,np.ones(len(poly))]@(road-floor))))
   inter+=area
 y=np.cross((a[:,1]-a[:,0]),(a[:,2]-a[:,0]))[:,1]
 assert (y>0).all(),'non-upward authored typed upper roof'
 return dict(sameSubstrateMin=float(m.min()),sameSubstrateMax=float(m.max()),unchangedRoadIntersectionM2=inter,
             minContinueWorldDeckReserveM=mn)
geometry={t:eps_corr(t)for t in ('f8','f4')}
assert min(x['sameSubstrateMin']for x in geometry.values())>=.0039 and min(x['minContinueWorldDeckReserveM']for x in geometry.values())>.0114
# Independently evaluate same current optical plane from receipt, never prior retimed to find a new pose.
spec=importlib.util.spec_from_file_location('sat',Path(__file__).resolve().parents[2]/'score-236-pilot.py')
sat=importlib.util.module_from_spec(spec);spec.loader.exec_module(sat)
case=D(a.case)if a.case else None
if case:
 pose=case['pause'];assert pose['side']=='port' and pose['mode']=='paused' and 235<=pose['d']<=255 and pose['view']==3
 P,V=pose['projection'],pose['inverse']
else:P,V=assoc['project'],assoc['view']
def mask(q,m,t):
 s=np.zeros((760,1200),bool)
 for m1 in sat.shaped(P,V,m,np.asarray(q).reshape(-1,3),t):sat.raster(m1,s)
 return s
def square(s):
 z=sat.clips(s)
 if len(z)<3 or np.any(np.asarray(z)[:,3]<=0):return None
 q=np.asarray(z);p=(q[:,:2]/q[:,3,None]*[1,-1]+1)*[600,380]
 l=np.maximum([0,0],np.ceil(p.min(0)).astype(int));u=np.minimum([1199,759],np.floor(p.max(0)-1).astype(int))
 if (l>u).any():return None
 xs=np.arange(l[0],u[0]+1)[None,:]+.5;ys=np.arange(l[1],u[1]+1)[:,None]+.5
 ok=np.ones((int(u[1]-l[1]+1),int(u[0]-l[0]+1)),bool)
 for a,b in zip(p,np.roll(p,-1,axis=0)):
  d=b-a;n=np.array([-d[1],d[0]]);k=n@a
  if n@p.mean(0)<k:n,k=-n,-k
  ok &= n[0]*xs+n[1]*ys-.5*np.abs(n).sum()>=k
 return ok,l,u
full=mask(raw,M,'stock');topmask=mask(op,M,'stock');lower=mask(raw[nt:],M,'stock')
roadmask=mask(R,RM,'model');core=np.ones_like(full)
for v in sat.shaped(P,V,RM,R.reshape(-1,3),'model'):
 mm0=np.zeros_like(full)
 for tri in v:
  a1=square(tri)
  if a1 is None:continue
  ok,(x0,y0),(x1,y1)=a1;mm0[y0:y1+1,x0:x1+1]|=ok
 core&=mm0
side=np.array(sign);X,Y=np.meshgrid(np.arange(1200),np.arange(760))
g=(X>=32)&(X<1168)&(Y>=135)&(Y<635)&~roadmask
both={i:mask(op[side==i],M,'stock')&g for i in (1,-1)}
summary=lambda b:dict(pixels=int(b.sum()),box=sat.bbox(b))
result=dict(scope='No-pad typed projected overlay bound only. Old three complete floor parents are deliberately excluded; they remain stock.',
 capsule=locked,pins=pins,case=H(a.case.read_bytes())if case else None,geometry=geometry,
 masks={'overlay':summary(full),'top':summary(topmask),'innerCurtain':summary(lower),'pavedCore':summary(core),
 'sideMinusBroadHudAndRoadExclusion':summary(both[-1]),'sidePlusBroadHudAndRoadExclusion':summary(both[1])})
if case:
 def raw_phase(phase):
  p=a.case.parent/phase['raw'];raw=gzip.decompress(p.read_bytes())
  assert H(raw)==phase['sha256'] and len(raw)==3648000 and raw[3::4]==b'\xff'*912000
  return np.frombuffer(raw,'u1').reshape(760,1200,4)[::-1]
 A=case.get('active',{}); A=dict(A,zero=A['neutral']) if 'neutral' in A else A;required=['original','zero','raised','finished','repeat','restore']
 if all(k in A for k in required):
  p0,zero,raise1,fin,re,rest=map(lambda k:raw_phase(A[k]),required)
  assert np.array_equal(p0,zero) and np.array_equal(p0,rest) and np.array_equal(fin,re)
  def calc(a0,b0,eligible):
   d=np.abs(a0.astype('i2')-b0.astype('i2'));r=d[:,:,:3].max(2);mask=r>0
   sides={}
   for i,b in both.items():
    bb=(r>=4)&b;label,_=ndimage.label(bb,np.ones((3,3),'i1'))
    sides[str(i)]=dict(strong=int(bb.sum()),biggest=int(max(np.bincount(label.ravel())[1:],default=0)))
   return dict(RGB=int(mask.sum()),alpha=int((d[:,:,3]!=0).sum()),exterior=int((mask&~eligible).sum()),
      protectedRoad=int((mask&core).sum()),bbox=sat.bbox(mask),peak=int(r.max()),regionStrong=sides)
  result['effect']={'raised':calc(p0,raise1,full),'pigment':calc(raise1,fin,topmask),'finished':calc(p0,fin,full)}
a.out.write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
