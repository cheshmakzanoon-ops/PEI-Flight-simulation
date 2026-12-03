"""Read-only same-acquisition spatial check, no mesh generation."""
import hashlib,json,math,sys
import numpy as np
from scipy.optimize import least_squares
from pathlib import Path
T=['flat','one-plane','ridge','hip']
def quant(z,p): return float(np.quantile(z,p))
def axis(X,a):
 c,s=np.cos(a),np.sin(a)
 return X@np.array([c,s]),X@np.array([-s,c])
def pred(f,X,p,branch=False):
 if f=='flat':return np.full(len(X),p[0])
 if f=='one-plane':return p[0]+X@p[1:]
 r,t=axis(X,p[0]);r-=p[2]
 sides=np.c_[p[3]*r,-p[4]*r]
 if f=='hip':
  sides=np.c_[sides,p[8]*(t-(p[6]+p[7])),p[9]*((p[6]-p[7])-t)]
 if branch:return np.argmax(sides,axis=1)
 return p[1]+p[5]*t-sides.max(axis=1)
def trial(f,X,Z,w):
 if f=='flat':
  initial=[np.median(Z)]
  return least_squares(lambda p:(pred(f,X,p)-Z)*w,initial,loss='soft_l1',f_scale=.12).x
 if f=='one-plane':
  v=np.linalg.lstsq(np.c_[np.ones(len(X)),X]*w[:,None],Z*w,rcond=None)[0]
  return least_squares(lambda p:(pred(f,X,p)-Z)*w,v,loss='soft_l1',f_scale=.12).x
 seeds=[];m=float(np.max(np.abs(X))*2+1)
 for a in np.arange(0,np.pi,np.pi/18):
  r,t=axis(X,a)
  for b in np.quantile(r,[.32,.5,.68]):
   mat=np.c_[np.ones(len(X)),-np.maximum(r-b,0),-np.maximum(b-r,0),t]
   z=np.linalg.lstsq(mat*w[:,None],Z*w,rcond=None)[0]
   z[1:3]=np.clip(z[1:3],.1201,1.3499);z[3]=np.clip(z[3],-.1399,.1399)
   initial=[a,z[0],b,z[1],z[2],z[3]]
   if f=='hip':
    for loq,hiq in ((.22,.78),(.30,.70),(.39,.61)):
     lo,hi=np.quantile(t,[loq,hiq])
     if hi-lo<.25:continue
     for fac in (.85,1.25):
      ss=float(np.clip((z[1]+z[2])*.5*fac,.13,1.34))
      i0=[*initial,float((lo+hi)*.5),float((hi-lo)*.5),ss,ss]
      i0[1]+=float(np.median(Z-pred(f,X,np.array(i0))))
      e=(pred(f,X,np.array(i0))-Z)*w
      seeds.append((float(np.mean(np.sqrt(.12**2+e*e))),i0))
   else:
    e=(pred(f,X,np.array(initial))-Z)*w;seeds.append((float(np.mean(np.sqrt(.12**2+e*e))),initial))
 c=[];last=[]
 for _,p in sorted(seeds,key=lambda a:a[0]):
  if any(abs(np.cos(p[0]-q[0]))>.9945 and (f!='hip' or abs(p[7]-q[7])<.7) for q in last):continue
  last.append(p)
  lower=[-math.pi,-m,-m,.12,.12,-.14];upper=[2*math.pi,m,m,1.35,1.35,.14]
  if f=='hip':lower.extend([-m,.125,.12,.12]);upper.extend([m,m,1.35,1.35])
  # Keep optimizer seeds strictly feasible; intercept excursions indicate no supported family.
  pp=np.clip(p,np.array(lower)+1.e-7,np.array(upper)-1.e-7)
  result=least_squares(lambda x:(pred(f,X,x)-Z)*w,pp,bounds=(lower,upper),f_scale=.12,loss='soft_l1',max_nfev=100)
  c.append((result.cost,result.x))
  if len(last)>=(8 if f=='hip'else 4):break
 if not c: return None
 return min(c,key=lambda u:u[0])[1]
def rows(obj):
 xx=np.array([[v[0],v[1],v[2]]for v in obj],dtype=float);g=np.array([str(v[3])for v in obj])
 assert xx.ndim==2 and xx.shape[1]==3 and np.isfinite(xx).all()
 return xx,g
def bw(g):
 vals,n=np.unique(g,return_counts=True)
 d=dict(zip(vals,n));w=np.array([1./math.sqrt(d[i])for i in g])
 return w/np.sqrt(np.mean(w*w))
def group_p90(res,g):
 return {str(q):quant(np.abs(res[g==q]),.9) for q in sorted(set(g))}
def author_only(j):
 train,Tg=rows(j['train'])
 blocks=sorted(set(Tg))
 if len(train)<40 or len(blocks)<6:return {'owner':j['id'],'status':'HOLD training support','trainingRows':len(train),'trainingBlocks':blocks}
 z0=float(np.median(train[:,2]));xy0=np.median(train[:,:2],axis=0)
 X=train[:,:2]-xy0;Z=train[:,2]-z0
 cross={}
 for fam in T:
  allg={}
  for k in range(3):
   test=np.isin(Tg,blocks[k::3]);p=trial(fam,X[~test],Z[~test],bw(Tg[~test]))
   if p is None:
    allg={};break
   allg.update(group_p90(pred(fam,X[test],p)-Z[test],Tg[test]))
  if allg:cross[fam]=float(np.mean(list(allg.values())))
 assert 'flat'in cross
 selected='flat'
 for f in T[1:]:
  if f in cross and cross[f]<=cross[selected]*.85 and cross[selected]-cross[f]>=.035:selected=f
 p=trial(selected,X,Z,bw(Tg));pflat=trial('flat',X,Z,bw(Tg))
 if p is None:
  return {'owner':j['id'],'status':'HOLD constrained chosen model not stable after full fit','trainCV':cross,'model':selected,'trainingRows':len(train),'trainingBlocks':blocks}

 return {'owner':j['id'],'status':'AUTHOR-ONLY','model':selected,'trainingRows':len(train),'trainingBlocks':blocks,
  'fitOriginXY':xy0.tolist(),'fitOriginZ':z0,'fitParameters':p.tolist(),'flatParameters':pflat.tolist(),'trainCVMeanBlockP90':cross}
def score(frozen,j):
 assert frozen['owner']==j['id']
 if frozen['status']!='AUTHOR-ONLY':
  return {'owner':j['id'],'status':frozen['status'],'authorOnly':frozen}
 held,Hg=rows(j['held'])
 assert not set(frozen['trainingBlocks'])&set(Hg)
 if len(held)<24 or len(set(Hg))<4:return {'owner':j['id'],'status':'HOLD held spatial support','heldRows':len(held)}
 selected=frozen['model'];xy0=np.array(frozen['fitOriginXY']);z0=frozen['fitOriginZ']
 p=np.array(frozen['fitParameters']);pflat=np.array(frozen['flatParameters'])
 cross=frozen['trainCVMeanBlockP90']
 Y=held[:,:2]-xy0;hz=held[:,2]-z0;err=pred(selected,Y,p)-hz;flat=pred('flat',Y,pflat)-hz
 ae=np.abs(err);af=np.abs(flat);by=group_p90(err,Hg);byf=group_p90(flat,Hg)
 wins=sum(by[k]<byf[k] for k in by)/len(by)
 classSupport=None
 if selected in ('ridge','hip'):
  n=2 if selected=='ridge'else 4
  classSupport=np.bincount(pred(selected,Y,p,True),minlength=n).tolist()
 enough=classSupport is None or min(classSupport)>=(8 if selected=='ridge'else 6)
 strong=selected!='flat' and quant(ae,.9)<=.2 and quant(ae,.5)<=.09 and quant(ae,.9)<=.8*quant(af,.9)and quant(af,.9)-quant(ae,.9)>=.05 and wins>=.7 and enough
 return {'owner':j['id'],'status':'INTERIOR-SAME-ACQUISITION-SUPPORT'if strong else'HOLD','model':selected,'limited':True,'trainingRows':frozen['trainingRows'],'heldRows':len(held),
   'fitOriginXY':xy0.tolist(),'fitOriginZ':z0,'fitParameters':p.tolist(),'trainCVMeanBlockP90':cross,'heldSupportCountPerActiveFace':classSupport,
   'heldMedian':quant(ae,.5),'heldP90':quant(ae,.9),'heldFlatP90':quant(af,.9),'heldBlockWinFraction':wins}

def load(path):
 raw=Path(path).read_bytes();return json.loads(raw),hashlib.sha256(raw).hexdigest()
if __name__=='__main__':
 mode=sys.argv[1]
 if mode=='author':
  a,h=load(sys.argv[2]);assert a['scope']=='qualified-roof-interior-training-only'
  assert all('held' not in j for j in a['owners'])
  out={'sourceTrainingSha256':h,'scope':'author-only morphology selection, before opening held values','fits':[author_only(j)for j in a['owners']]}
 elif mode=='check':
  f,fh=load(sys.argv[2]);a,h=load(sys.argv[3])
  assert f['scope']=='author-only morphology selection, before opening held values' and a['scope']=='qualified-roof-interior-held-only'
  by={x['owner']:x for x in f['fits']};assert set(by)=={x['id']for x in a['owners']}
  out={'frozenAuthorFitSha256':fh,'sourceHeldSha256':h,'scope':'same-acquisition held roof interiors, no renderer or as-built claim','reports':[score(by[j['id']],j)for j in a['owners']]}
 else:raise SystemExit('author TRAIN.json or check FROZEN-AUTHOR.json HELD.json')
 print(json.dumps(out,indent=1))
