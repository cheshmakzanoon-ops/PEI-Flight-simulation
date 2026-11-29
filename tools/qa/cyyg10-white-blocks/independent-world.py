#!/usr/bin/env python3
"""Independent CYYG10 aperture proof: raw captures + actual stock Three ground; no browser. Run with RAW_DIR and optional CHECKOUT (default cwd)."""
import hashlib,json,sys,math,subprocess
from pathlib import Path
import numpy as np
from PIL import Image
D=Path(sys.argv[1]); raw=(D/'native.json').read_bytes(); r=json.loads(raw)
# Pin of actual source PerspectiveCamera(53,innerWidth/innerHeight,.08,350000), unchanged zoom.
fy=1/math.tan(math.radians(53/2)); near=.08; far=350000
A=(far+near)/(far-near); B=2*far*near/(far-near)
site={'p':{'x':5452.609202538738,'z':22909.99715933596},
      'dx':.9814564439824888,'dz':-.1916852852079365,'width':45.72}
orig=np.array([site['p']['x'],site['p']['z']]);axis=np.array([site['dx'],site['dz']]); v=np.array([-axis[1],axis[0]])
metric=np.stack([axis,v])
bounds=[[(a/128-.5)*site['width'],(b/128-.5)*site['width'],225,261] for a,b in [(27,35),(94,102)]]+[[-18.75,-9.75,299,344],[8,17,299,344]]
results=[]
for fidx,f in enumerate(r['captures']):
    ffiles={}
    for k,inf in f['files'].items():
        n=D/f'{fidx}-{k}.png'
        assert hashlib.sha256(n.read_bytes()).hexdigest()==inf['png']
        ffiles[k]=np.asarray(Image.open(n).convert('RGBA'))
    diff=np.max(abs(ffiles['source'][:,:,:3].astype('i2')-ffiles['old'][:,:,:3].astype('i2')),axis=2)
    mark=(ffiles['markA'][:,:,:3]!=ffiles['markB'][:,:,:3]).any(2)
    H,W=mark.shape; wh=np.array([W,H]); fx=fy/(W/H); F=np.array([fx,fy])
    Eye=np.asarray(f['eye'])
    S=np.asarray(f['projected']).reshape((-1,2,3))
    ndc=S.copy();ndc[:,:,:2]=(ndc[:,:,:2]/wh-.5)*np.array([2,-2])
    depth=B/(A-ndc[:,:,2]);Q=np.dstack([depth[...,None]*ndc[:,:,:2]/F,-depth])
    by=(Q[:,1]-Q[:,0])/1.8;yAxis=by.mean(0)
    assert np.linalg.norm(by-yAxis,axis=1).max()<2e-9 and abs(np.linalg.norm(yAxis)-1)<1e-9
    yAxis/=np.linalg.norm(yAxis)
    mids=Q.mean(axis=1)
    Horizontal=mids-(mids@yAxis[:,None])*yAxis
    samples=[]
    for w0,w1,s0,s1 in bounds:samples.extend((s,w) for w in (w0-6,w1+6) for s in (s0-8,(s0+s1)/2,s1+8))
    xz=orig+np.asarray(samples)@metric
    coefficients=np.linalg.lstsq(xz-Eye[[0,2]], Horizontal, rcond=None)[0]
    V=np.array([*[coefficients[0]],yAxis,coefficients[1]])
    assert np.max(abs(V@V.T-np.eye(3)))<4e-10 and np.linalg.det(V)>.99999999
    assert np.max(abs((xz-Eye[[0,2]])@coefficients-Horizontal))<4e-8
    wy=mids@yAxis+Eye[1]
    pt=np.c_[xz[:,0],wy,xz[:,1]]
    pred=(pt[:,None,:]+np.array([[0,-.9,0],[0,.9,0]])-Eye)@V
    assert abs((pred-Q)).max()<8e-8
    results.append({'index':fidx,'eye':Eye.tolist(),'VWorldToCamera':V.tolist(),'targetProjectionGroundXYZ':pt.tolist()})
assert len(results)==2 and not r['errors']
mat=Path(__file__).resolve().with_name('independent-receiver.mjs')
repo=Path(sys.argv[2] if len(sys.argv)>2 else '.').resolve()
R=json.loads(subprocess.run(['node','--disable-warning=ExperimentalWarning','--experimental-transform-types',
 str(mat),str(repo)],input=json.dumps({'results':results}),text=True,check=True,stdout=subprocess.PIPE).stdout)
def cross(P):
 if len(P)<3:return 0.
 x,y=P[0];return abs(sum((a[0]-x)*(b[1]-y)-(a[1]-y)*(b[0]-x)for a,b in zip(P,P[1:]+P[:1])))*.5
def clip(P,key):
 Q=[]
 for a,b in zip(P,P[1:]+P[:1]):
  aa,bb=key(a),key(b)
  if aa>=0:Q.append(a)
  if (aa>=0)!=(bb>=0):Q.append(a+(b-a)*aa/(aa-bb))
 return Q
def cover(im,rows,reserve):
 h,w=im.shape; V=np.zeros((h,w),bool)
 for p in rows:
  l,t=np.floor(p.min(0)-reserve).astype(int); r,b=np.ceil(p.max(0)+reserve).astype(int)
  for y,x in np.argwhere(im[max(0,t):min(h,b),max(l,0):min(w,r)]):
   y,x=int(y)+max(0,t),int(x)+max(0,l)
   if V[y,x]:continue
   p1=list(p)
   for f in [lambda v:v[0]-x+reserve,lambda v:x+1+reserve-v[0],lambda v:v[1]-y+reserve,lambda v:y+1+reserve-v[1]]:
    p1=clip(p1,f)
   if cross(p1)>1e-12:V[y,x]=True
 return V
out=[]
for f in R['receipts']:
 d=f['frame'];a={k:np.asarray(Image.open(D/f'{d}-{k}.png').convert('RGBA'))for k in r['captures'][d]['files']}
 P=[np.array(v,np.float64)for r in f['support']for v in r['polys']]
 x=(a['source'][:,:,:3]!=a['old'][:,:,:3]).any(2);m=(a['markA'][:,:,:3]!=a['markB'][:,:,:3]).any(2)
 score=[]
 for reserve in [0,.125,.5,1,2]:
  bounded=cover(x|m,P,reserve)
  score.append({'pixelSquareExtraRadius':reserve,'outsideDelta':int((x&~bounded).sum()),'outsideMarker':int((m&~bounded).sum()),
   'outsideExamplesXY':[list(map(int,v[::-1]))for v in np.argwhere((x|m)&~bounded)[:12]]})
 out.append({'frame':d,'changes':int(x.sum()),'marker':int(m.sum()),'stockEmittedPMatchM':f['elevationFitMaxM'],'score':score})
print(json.dumps(out,indent=2))
