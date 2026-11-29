"""Original-only actual stock endpoint material opportunity; never reads or renders a new game image."""
from pathlib import Path
import sys,json,hashlib,types,importlib.util
import numpy as np
from scipy.ndimage import maximum_filter,label,find_objects
from PIL import Image,ImageDraw
D=Path(__file__).resolve().parent;repo,docs=map(Path,sys.argv[1:]);sha=lambda b:hashlib.sha256(b).hexdigest();read=lambda n:json.loads((D/n).read_bytes());auth=read('ORIGINAL-STOCK-INPUTS.json');cert=read('SOURCE-SEMANTICS-AND-PLACEMENT.json');assert sha((D/'OLD-NATIVE-MATERIAL.sha256').read_bytes())=='bc6d030e47eeba0e47a5a729da38448af9dec845d7eb463aa3f1f46fb03e340a'
for z in (D/'OLD-NATIVE-MATERIAL.sha256').read_text().splitlines():
 h,p=z.split(None,1);assert sha((D/p).read_bytes())==h
sp=importlib.util.spec_from_file_location('author',repo/'tools/art/build_canopy.py');M=importlib.util.module_from_spec(sp);sp.loader.exec_module(M);old=np.asarray(Image.open(repo/'public/art/canopy.webp').convert('RGBA'));classes=[]
def ii(a):return np.pad(a.astype('i4').cumsum(0).cumsum(1),((1,0),(1,0)))
def rect(a,x0,x1,y0,y1):return a[y1+1,x1+1]-a[y0,x1+1]-a[y1+1,x0]+a[y0,x0]
for i,(seed,needles) in enumerate(auth['originalDeterministicFamilies']):
 w,f=M.tree(seed,needles);both=[]
 for j in(0,1):
  raw=Image.new('L',(384,384),0);draw=ImageDraw.Draw(raw)
  class Order:
   def __init__(self,x):pass
   def line(self,coords,fill,width):draw.line(coords,fill=1,width=width)
   def ellipse(self,coords,fill):draw.ellipse(coords,fill=2)
  g=dict(M.view.__globals__);g['ImageDraw']=types.SimpleNamespace(Draw=Order);types.FunctionType(M.view.__code__,g)(w,f,i*.61,j);assert sha(raw.tobytes())==cert['families'][i]['views'][j]['sourceOwner384']
  cen=1.5*(np.arange(256)+.5)-.5;l=np.maximum(0,np.ceil(cen-4.5).astype(int));h=np.minimum(383,np.floor(cen+4.5).astype(int));flags=np.zeros((256,256),np.uint8);r=np.asarray(raw)
  for b in (0,1,2):
   num=rect(ii(r==b),l,h,l[:,None],h[:,None]);flags|=np.uint8(1<<b)*maximum_filter(np.uint8(num>0),size=17,mode='constant',cval=1)
  assert sha(flags.tobytes())==cert['families'][i]['views'][j]['sourceSafe8'];A=old[j*256:(j+1)*256,i*256:(i+1)*256,3];both.append(((flags&6)*np.uint8(maximum_filter(A,size=17,mode='constant',cval=255)>0),A))
 joint=both[0][0]|both[1][0];assert sha(joint.tobytes())==cert['families'][i]['jointSHA256'];nonempty=(both[0][1]>0)|(both[1][1]>0);classes.append({k:ii((joint==klass)&nonempty)for k,klass in [('wood',2),('foliage',4)]})
def basic(p,m,native):
 dt=np.float32 if native else np.float64
 root=np.array(p[:3],dtype=dt);eye=np.array(m['pose'],dtype=dt);h,w=dt(p[3]),dt(p[4])
 def unit(z):return z/dt(np.sqrt(np.sum(z*z,dtype=dt)))
 n=unit(eye-(root+np.array([0,dt(.5)*h,0],dtype=dt)));right=unit(np.array([n[2]+dt(.00001),dt(0),-n[0]],dtype=dt));up=unit(np.cross(n,right));t=dt(np.clip((n[1]-dt(.19))/(dt(.80)-dt(.19)),dt(0),dt(1)));t=t*t*(dt(3)-dt(2)*t)
 v=h*dt(1.04)*(dt(1)-t)+w*t;center=root+np.array([0,h*(dt(.47)*(dt(1)-t)+dt(.65)*t),0],dtype=dt);points=np.array(m['metric']['position'],dtype=dt).reshape(-1,3);P=np.array(m['matrixP'],dtype=dt).reshape(4,4,order='F');V=np.array(m['matrixV'],dtype=dt).reshape(4,4,order='F')
 world=center+((points[:,0]*w)[:,None]*right);world+=((points[:,1]*v)[:,None]*up);pts=np.c_[world,np.ones(4,dtype=dt)].T
 def mul(a,b):
  # Explicit multiply and sequential addition; no BLAS authority implied.
  o=np.zeros((a.shape[0],b.shape[1]),dtype=dt)
  for i in range(a.shape[1]):o+=a[:,i,None]*b[i,None,:]
  return o
 hom=[mul(mul(P,V),pts).T];hom+=([mul(P,mul(V,pts)).T]if native else[])
 uv=np.array(m['metric']['uv']).reshape(4,2);tris=np.array(m['metric']['index']).reshape(2,3)
 return [np.c_[uv[j],np.ones(3)].T@np.linalg.inv(cv[j][:,[0,1,3]].astype(float).T)for cv in hom for j in tris]
def region(m,p,ys,xs):
 mn=np.full((2,len(xs)),np.inf);mx=-mn.copy()
 for H in basic(p,m,False)+basic(p,m,True):
  for cx,cy in ((0,0),(1,0),(0,1),(1,1)):
   n=np.stack(((xs+cx)/600.-1.,1.-(ys+cy)/380.,np.ones(len(xs))));v=H@n;assert np.all(v[2]>0)and np.all(np.isfinite(v));U=np.clip(v[:2]/v[2],.004,.996);U[1]=1.-U[1];w=U*256.-.5;mn=np.minimum(mn,w);mx=np.maximum(mx,w)
 lo=np.floor(mn-1.).astype(int);hi=np.ceil(mx+1.).astype(int);valid=(lo>=0).all(0)&(hi<=255).all(0)
 return np.clip(lo,0,255),np.clip(hi,0,255),valid
def comp(pix):
 cc,n=label(pix,np.ones((3,3),np.uint8));counts=np.bincount(cc.ravel(),minlength=n+1);lst=[]
 for k,bb in enumerate(find_objects(cc),1):
  dy,dx=[b.stop-b.start for b in bb];lst.append((int(counts[k]),int(dx),int(dy)))
 return dict(biggest=max(lst,default=(0,0,0)),numberOfValidConnectedPatches=sum(c>=12 and min(dx,dy)>=3 and max(dx,dy)>=6 for c,dx,dy in lst))
r=json.loads((docs/'optical-flight.json').read_bytes());assert r['pass'] and sha((docs/'optical-flight.json').read_bytes())==auth['marker'];meta=json.loads((docs/'native-meta.json').read_bytes());fixed=[];bucket={'possible':[],'certain':[]}
with np.load(docs/'signed-endpoints.npz',allow_pickle=False) as npz:
 for i,(m,f) in enumerate(zip(meta,r['frames'])):
  full=np.unpackbits(npz[f'{i}/unionFull'],count=760*1200,bitorder='little').reshape(760,1200).astype(bool);ids=npz[f'{i}/binaryEndpoint'];rows=[]
  for src in auth['roots'][i//2]:
   z=m['register'][src['id']-1];assert z['id']==src['id']and z['words']==src['words']and z['admitted'];mask=full&(ids==z['id']);y,x=np.where(mask);assert len(y)==f['score']['register'][z['id']-1]['pure'];L,H,valid=region(m,z['tuple'],y,x);num=(H[0]-L[0]+1)*(H[1]-L[1]+1);sums={c:rect(pre,L[0],H[0],L[1],H[1])for c,pre in classes[src['shapeFamily']].items()};v={'id':src['id'],'family':src['shapeFamily'],'oldPure':len(x)}
   for band in bucket:
    which=lambda n:sums[n]>0 if band=='possible' else valid&(sums[n]==num)
    ww=np.zeros((760,1200),bool);ww[y,x]=which('wood');c=comp(ww);wo=int(ww.sum());fo=int(which('foliage').sum());leg=bool(wo>=24 and fo>=48 and c['numberOfValidConnectedPatches']>0);v[band]=dict(wood=wo,foliage=fo,woodComponents=c,possibleOrCertainGate=leg)
   rows.append(v)
  for band in bucket:bucket[band].append([z['id']for z in rows if z[band]['possibleOrCertainGate']])
  fixed.append(dict(pose=f['name'],d=f['d'],roots=rows))
decision={}
for band,vis in bucket.items():
 both=[sorted(set(vis[i])&set(vis[i+1]))for i in(0,2)];passed=all(len(vis[i])>=2 and len(both[i//2])>=1 for i in(0,2));decision[band]={'views':vis,'pairs':both,'pass':passed}
out=dict(scope='No new candidate image. Only previously marked and restored real old tree pixels, exact old source painter and analytic finite original texture-coordinate intervals. Upper/lower bounds only under the prelocked qualification (not arbitrary hardware filtering).',prelock=sha((D/'OLD-NATIVE-MATERIAL.sha256').read_bytes()),stockReceipt=auth['marker'],source=sha((D/'SOURCE-SEMANTICS-AND-PLACEMENT.json').read_bytes()),rows=fixed,eligibility=decision,result='eligible for separate evaluation only'if decision['certain']['pass']else'HOLD: wholly unambiguous original replacement opportunity insufficient')
(D/'OLD-NATIVE-MATERIAL-RESULT.json').write_text(json.dumps(out,indent=2,allow_nan=False)+'\n');print(out['result'],decision);print([[(a['id'],a['possible']['wood'],a['certain']['wood'])for a in f['roots']]for f in fixed])
