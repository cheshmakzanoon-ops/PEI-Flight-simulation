#!/usr/bin/env python3
"""Independent screen-triangle and geometric lower-wall QA.

Usage: python3 independent-score.py NATIVE_DIR REPO_ROOT
Requires Node 24, the checkout's installed Three.js, and Python Pillow/NumPy.
"""
from pathlib import Path
from collections import Counter
import hashlib,sys,json,os,subprocess
import numpy as np
from PIL import Image
D,R=(Path(x).resolve() for x in sys.argv[1:3])
file=D/'receipt.json'; raw=file.read_bytes(); J=json.loads(raw)
env={**os.environ,'PEI_CHECKOUT':str(R)}; env.pop('THREE_JS',None)
G=json.loads(subprocess.check_output(['node','--experimental-transform-types',str(Path(__file__).with_name('independent-source.mjs')),str(R)],cwd=R,env=env))
assert not J['errors'] and len(J['frames'])==3
assert J['delayed']['count']==11988 and J['delayed']['drawn']==1 and not J['delayed']['state']['promoted']
assert G['wire']==J['seals']['wire']
sha=lambda b:hashlib.sha256(b).hexdigest()
assert J['stock']['origin']==G['center'] and np.array_equal(J['stock']['sphere'], G['equalBoxAndSortSphere']['sphere'][0]+[G['equalBoxAndSortSphere']['sphere'][1]])
def polyclip(P,fn):
 o=[]
 for a,b in zip(P,P[1:]+P[:1]):
  u,v=fn(a),fn(b)
  if u>=0:o.append(a)
  if (u>=0)!=(v>=0):o.append(a+(b-a)*u/(u-v))
 return o
def area(P):
 if len(P)<3:return 0.
 q=np.array(P)-P[0]
 return .5*abs(sum(float(p[0]*b[1]-p[1]*b[0])for p,b in zip(q,np.roll(q,-1,axis=0))))
source=[]
solo=J['seals']['candidate']['position']=='05fa59bb7a8629552c1275246d7455f1adff8e0a521d79f884ecb7fa7ff80979'
assert solo
if solo:
 expect=G['attr']
 assert {k:v['candidateSHA'] for k,v in expect.items() if k!='townWallFit'}==J['seals']['candidate']
 assert all(J['seals']['unchanged'][k]==[v['prefixSHA'],v['suffixSHA']] for k,v in expect.items() if k!='townWallFit')
for i,t in enumerate(G['lanes']['position']['roles']):
 p=np.concatenate([np.asarray(t[k],dtype=float).reshape(-1,3,3) for k in (['old'] if solo and i==0 else ['old','candidate'])]) + np.array(G['center'])
 source.append(np.concatenate([p,np.ones(p.shape[:2]+(1,))],axis=-1))
def shapes(points,V,P,size):
 M=np.reshape(P,(4,4),order='F')@np.reshape(V,(4,4),order='F')
 W=points@M.T;a=[]
 for k in W:
  q=list(k)
  for fn in [lambda x:x[3]+x[0],lambda x:x[3]-x[0],lambda x:x[3]+x[1],lambda x:x[3]-x[1],lambda x:x[3]+x[2],lambda x:x[3]-x[2]]:
   q=polyclip(q,fn)
  if not q:continue
  q=np.array(q)
  assert (q[:,3]>0).all()
  t=(q[:,:2]/q[:,3,None]*[.5,-.5]+.5)*size
  if area(t)>1e-9:a.append(t)
 return a
def measure(queries,polys,res):
 B=np.zeros(len(queries),dtype=bool)
 for q in polys:
  a,b=q.min(0)-res;c,d=q.max(0)+res
  for i in np.where((~B)&(queries[:,1]+1>=a)&(queries[:,1]<=c)&(queries[:,0]+1>=b)&(queries[:,0]<=d))[0]:
   y,x=queries[i];v=list(q)
   for f in [lambda t:t[0]-x+res,lambda t:x+1+res-t[0],lambda t:t[1]-y+res,lambda t:y+1+res-t[1]]:
    v=polyclip(v,f)
   if area(v)>1e-12:B[i]=True
 return B
nw={}
for k in ['old','candidate']:
 p={l:np.asarray(G['lanes'][l]['roles'][1][k]).reshape(-1,3,n) for l,n in [('position',3),('uv',2),('normal',3),('topFlag',1)]}
 p['position']+=np.array(G['center'])
 nw[k]=p
def shoot(clipInv,p,eye,which,screen):
 D=nw[which];size=np.asarray(screen)
 rr=np.asarray(p)/size*2-1;rr[1]*=-1
 local=clipInv@np.r_[rr,-1.,1.];local=local[:3]/local[3]
 d=local-eye;d/=np.linalg.norm(d)
 hit=[]
 for i,(a,b,c) in enumerate(D['position']):
  v=np.column_stack([b-a,c-a,-d]);det=np.linalg.det(v)
  if abs(det)<1e-12:continue
  x,y,w=np.linalg.solve(v,eye-a)
  if not(min(1-x-y,x,y)>=-1e-8 and w>0):continue
  wts=np.array([1-x-y,x,y])
  hit.append((w,i,wts@D['uv'][i],D['normal'][i,0].tolist(),float(D['topFlag'][i,0,0])))
 return min(hit,key=lambda z:z[0]) if hit else None
results=[]
for i,f in enumerate(J['frames']):
 img={};rows=f['frames']
 for name,n in rows.items():
  if name in ['oldRestore','newRestore']:continue
  p=D/f'{i}-{name}.png';data=p.read_bytes(); a=np.asarray(Image.open(p).convert('RGBA'))
  assert sha(data)==n['png'] and sha(a.tobytes())==n['rgba']
  img[name]=a
 assert rows['old']['rgba']==rows['oldRestore']['rgba'] and rows['new']['rgba']==rows['newRestore']['rgba']==f['ordinary']['rgba']
 assert len({(rows[k]['q'],rows[k]['draws'],rows[k]['n']) for k in rows})==1
 assert rows['new']['tri']-rows['old']['tri']==34
 assert f['pose']['count']==12090 and f['pose']['site']=='east-light' and f['pose']['mode']=='flight' and f['pose']['view']=='Chase'
 delta=np.max(abs(img['old'][:,:,:3].astype(int)-img['new'][:,:,:3].astype(int)),axis=-1)
 obs=(img['oldA'][:,:,:3]!=img['oldB'][:,:,:3]).any(-1)|(img['newA'][:,:,:3]!=img['newB'][:,:,:3]).any(-1)
 assert np.all((delta==0)|obs) and (img['old'][:,:,3]==img['new'][:,:,3]).all()
 xy=np.argwhere((delta>0)|obs)
 K=[shapes(w,f['V'],f['P'],f['sizes']) for w in source]; q=[]
 for res in [0.,.125,.5,1.]:
  a,b=[measure(xy,t,res)for t in K]; pixels=tuple(xy.T)
  x=delta[pixels]; m=obs[pixels]
  q.append({'additionalPixelReserve':res,'outsideRGB':int(np.sum((x!=0)&~(b if solo else (a|b)))),'outsideIndependentRoleMarker':int(np.sum(m&~(a|b))),
    'strongUniquelySupportRow48':int(np.sum((x>2)&a&~b)),'strongUniquelySupportRow49':int(np.sum((x>2)&b&~a))})
 lowerWitness=[]; low=[]
 for r,(a,b)in enumerate([([255,0,255],[0,255,0]),([255,255,0],[0,0,255])]):
  fully=np.logical_and.reduce([(img[p+'LowA'][:,:,:3]==a).all(2)&(img[p+'LowB'][:,:,:3]==b).all(2) for p in ['old','new']])
  bad=fully&(delta>2); coords=np.argwhere(bad)
  if r==1:
   inv=np.linalg.inv(np.reshape(f['P'],(4,4),order='F')@np.reshape(f['V'],(4,4),order='F'))
   samples=[(.5,.5),(.375,.125),(.875,.375),(.125,.625),(.625,.875)]
   errs,uvs=[],[]
   for py,px in coords:
    for xd,yd in samples:
     a=shoot(inv,(px+xd,py+yd),np.asarray(f['eye']),'old',f['sizes'])
     b=shoot(inv,(px+xd,py+yd),np.asarray(f['eye']),'candidate',f['sizes'])
     assert a and b and not a[4] and not b[4] and a[3]==b[3]
     errs.append(abs(a[0]-b[0]));uvs.append(float(np.linalg.norm(a[2]-b[2])))
   lowerWitness={'referenceRaysSameOldWallNormal':len(errs),'maxRayDistanceDifferenceMetres':max(errs,default=0.),'maxInterpolatedUVDifference':max(uvs,default=0.)}
   assert lowerWitness['maxRayDistanceDifferenceMetres']<.0003 and lowerWitness['maxInterpolatedUVDifference']<.00008
  low.append({'row':r+48,'mutualOpaque':int(np.sum(fully)),'differingChannels_1Or2':int(np.sum(fully&(delta>0)&(delta<=2))),
    'differingPixels_Above2':int(np.sum(bad)),'mostChanged':int(np.max(delta[fully])) if fully.any() else None,
    'above2LocationsXY':[tuple(map(int,v[::-1])) for v in coords[:50]]})
 assert q[0]['outsideRGB']==q[0]['outsideIndependentRoleMarker']==q[0]['strongUniquelySupportRow48']==0
 assert int(np.sum(delta>2))>20 if i<2 else not np.any(delta)
 results.append({'travelM':f['travel'],'simulatedSeconds':f['pose']['t'],'positionDelta':int(np.count_nonzero(delta)),'strongRGB':int(np.sum(delta>2)), 'oldTris':rows['old']['tri'],'newTris':rows['new']['tri'],'sameDraws':rows['old']['draws'], 'geoProjection':q[0],'matchedNativeLowerWall':low[1],'lowerWallReference':lowerWitness})
print(json.dumps({'scope':'Independent raw native pixel replay, geometric support through camera P/V, and mathematical lower-wall rays. Ray sample positions are reference quadrature, not claimed hardware MSAA sample coordinates.',
 'nativeSHA':sha(raw),'row49Only':solo,'frames':results},indent=2))
