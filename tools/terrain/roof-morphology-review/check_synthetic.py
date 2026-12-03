from check_roof_morphology import author_only, score
import numpy as np
rng=np.random.default_rng(1717)
def check(f):
 def art(x,y):
  if f=='flat':return 18
  if f=='one-plane':return 18+.43*x-.085*y
  if f=='ridge':return 18-max(.53*x,-.61*x)+.025*y
  return 18-max(.48*x,-.54*x,.72*(y-1.2),.65*(-y-1.3))
 blocks=[(x,y)for x in range(-5,5)for y in range(-6,6)]
 train=[];held=[]
 for i,(x,y) in enumerate(blocks):
  a,b=(np.array([x,y])+.50+rng.uniform(-.37,.37,(5,2))).T
  zz=np.array([art(a0,b0)for a0,b0 in zip(a,b)])+rng.normal(0,.012,5)
  t=train if i%5 else held
  t.extend([[a0+488700,b0+5122700,c,f'{i:03d}']for a0,b0,c in zip(a,b,zz)])
 p=author_only({'id':'synthetic-'+f,'train':train})
 r=score(p,{'id':'synthetic-'+f,'held':held})
 assert p['model']==f,(f,p['model'],p['trainCVMeanBlockP90'])
 assert r['status']==('HOLD'if f=='flat'else'INTERIOR-SAME-ACQUISITION-SUPPORT'),r
 print(f,r['status'],r['heldP90'])
for f in ('flat','one-plane','ridge','hip'):check(f)
