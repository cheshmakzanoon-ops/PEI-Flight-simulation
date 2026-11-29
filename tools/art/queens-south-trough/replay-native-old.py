"""Independent replay of the fixed Queens q15-16 stock-only native observations."""
from pathlib import Path
from hashlib import sha256
from osgeo import ogr
from PIL import Image
import argparse,json,math
import numpy as np
P=argparse.ArgumentParser(description=__doc__);P.add_argument('raw',type=Path);P.add_argument('exact',type=Path);P.add_argument('out',type=Path);P.add_argument('--rim',type=Path);a=P.parse_args()
H=lambda b:sha256(b).hexdigest()
S=json.loads((a.exact/'INTACT-SOURCE.json').read_bytes());assert S['hashes']['old']['P']=='f453a617c0a55984c5455a9a9eba0376dc3cfc36c9e426693e5bfe7c41b5bd33'
exact=[1029,1030,1141,1142]
A=[k for k in ['old','disabledSplit','A','B']]+[c+str(i)for i in exact for c in ('pA','pB')]+['restore']
W,T=1200,760
planes=[[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]]
def clip(p,plane):
 nxt=[];u=p[-1];d=float(np.dot(u,plane))
 for v in p:
  f=float(np.dot(v,plane))
  if (d>=0)!=(f>=0):nxt.append(u+(v-u)*(d/(d-f)))
  if f>=0:nxt.append(v)
  u,d=v,f
 return nxt
def rect(points):
 r=ogr.Geometry(ogr.wkbLinearRing)
 for x,y in points:r.AddPoint_2D(float(x),float(y))
 r.CloseRings(); q=ogr.Geometry(ogr.wkbPolygon);q.AddGeometry(r);return q
def project(t,m):
 out=np.zeros((T,W),bool);polys=ogr.Geometry(ogr.wkbMultiPolygon)
 for xyz in t:
  c=list(np.column_stack((xyz,np.ones(3)))@m.T)
  for e in planes:
   if not c:break
   c=clip(c,e)
  if len(c)<3:continue
  p=np.array(c);v=p[:,:2]/p[:,3,None]*[W/2,-T/2]+[W/2,T/2]
  area=np.sum(v[:,0]*np.roll(v[:,1],-1)-v[:,1]*np.roll(v[:,0],-1))
  if abs(area)<=1e-12:continue
  g=rect(v)
  if g.GetArea()>1e-12 and g.IsValid():polys.AddGeometry(g)
  ax,bx=max(0,math.ceil(v[:,0].min()-1)),min(W-1,math.floor(v[:,0].max()))
  ay,by=max(0,math.ceil(v[:,1].min()-1)),min(T-1,math.floor(v[:,1].max()))
  if ax>bx or ay>by:continue
  i=np.arange(ay,by+1)[:,None];j=np.arange(ax,bx+1)[None,:]
  sat=np.ones((by-ay+1,bx-ax+1),bool)
  s=np.sign(area)
  for u,w in zip(v,np.roll(v,-1,axis=0)):
   k,l=(-(w-u)[1]*s,(w-u)[0]*s)
   sat&=(k*(j-u[0])+l*(i-u[1])+max(k,0.)+max(l,0.))>=-1e-8
  out[ay:by+1,ax:bx+1]|=sat
 q=polys.UnionCascaded();return out,q
def maximum_closed(M):
 u=M.CreatePreparedGeometry()
 ax,bx,ay,by=M.GetEnvelope()
 n=0
 for y in range(max(0,math.ceil(ay)),min(T,math.floor(by))):
  for x in range(max(0,math.ceil(ax)),min(W,math.floor(bx))):
   n+=int(u.Contains(rect(((x,y),(x+1,y),(x+1,y+1),(x,y+1)))))
 return n
m=lambda q:np.asarray(q,float).reshape(4,4,order='F')
reports=[]
for j,t in enumerate((127.65,129.50)):
 d=a.raw/str(j);p=d/'native.json'
 if not p.exists():continue
 r=json.loads(p.read_bytes()); f=r['f'];t0=f['time']
 assert t<=t0<=t+.16 and abs(t0*90-round(t0*90))<5e-7
 assert r['neutral'] and r['trust'] and r['skipped']>1000 and r['drew']>=50 and f['status']=='flying'
 oo=np.fromfile(a.exact/'old-P.bin','<f4').reshape(113,113,3);p1=np.fromfile(d/'position.bin','<f4').reshape(113,113,3);e=np.fromfile(d/'index.bin','<u2').reshape(-1,3)
 hashes=dict(r['authentic']);assert set(hashes)=={'normal','position','uv','index'}
 for k,v in [('normal','N'),('uv','UV'),('index','E')]:
  raw=(d/(k+'.bin')).read_bytes();assert H(raw)==hashes[k]==S['hashes']['old'][v]
 assert hashes['position']==H((d/'position.bin').read_bytes())
 assert np.array_equal(p1[:,:,[0,2]],oo[:,:,[0,2]])and np.array_equal(p1[1:-1,1:-1,1],oo[1:-1,1:-1,1])
 n=int((p1[:,:,1]!=oo[:,:,1]).sum())
 law={}
 if n and a.rim:
  r0=json.loads(a.rim.read_bytes());side=[p1[0,:,1],p1[:,-1,1],p1[-1,:,1],p1[:,0,1]]
  for k,z in enumerate(side):
   law[str(k)]=[L for L,v in r0['registered'][k].items()if np.array_equal(np.asarray(v,'<f4'),z)]
 X={}; ctl=r['reads'];assert list(ctl)==A
 for k in A:
  p0=d/(k+'.png');b=p0.read_bytes();X[k]=x=np.asarray(Image.open(p0).convert('RGBA'))
  assert H(b)==ctl[k]['pngSHA256'] and H(x[::-1].tobytes())==ctl[k]['nativeBottom'] and x.shape==(T,W,4)
  assert np.array_equal(x[:,:,3],X['old'][:,:,3])
  z=ctl[k]['submissions'];assert len(z)==1 and z[0]['range']==[4,75264,5123,0] and z[0]['depth'] and z[0]['write']
  assert z[0]['elements']==ctl['old']['submissions'][0]['elements']
  assert [v[:4]for v in z[0]['stamps']]==[v[:4]for v in ctl['old']['submissions'][0]['stamps']]
  assert all(ctl[k][key]==ctl['old'][key]for key in ('orderHash','calls','tris'))
 assert np.array_equal(X['old'],X['disabledSplit'])and np.array_equal(X['old'],X['restore'])
 assert [u[0]for u in ctl['old']['submissions'][0]['stamps']]==['coverMap','imageMap','detailMap']
 selected=S['words']
 w=0; actual=[];assert all(q['tag'] or q['count']%6==0 for q in r['runs'])
 for q in r['runs']:
  assert w==q['first'];w+=q['count']
  if q['tag']:assert q['count']==6 and q['cell']==q['first']//6;actual.append(q['cell'])
 assert w==75264 and actual==selected
 mm=m(r['world'])
 assert np.array_equal(mm[:3,:3],np.eye(3))and np.linalg.norm(mm[:3,3][[0,2]]-S['origin'])<1e-9 and mm[1,3]==0
 v=m(r['camera']['p'])@m(r['camera']['v'])@mm; pos=p1.reshape(-1,3)
 local=np.concatenate([e[2*k:2*k+2]for k in selected]);U,Z=project(pos[local],v);whole=maximum_closed(Z)
 def mask(x,y):
  dif=(X[x][:,:,:3].astype('i2')-X[y][:,:,:3])*[1,-1,1]
  assert dif.min()==0 and dif.max()==255
  return (dif>0).any(-1),(dif==255).all(-1)
 sc,pure=mask('A','B')
 roles={}
 for i in exact:
  rmask,rpure=mask('pA'+str(i),'pB'+str(i))
  Q,_=project(pos[e[2*i:2*i+2]],v)
  roles[str(i)]={'pure':int(rpure.sum()),'outsideIndependentClosed':int((rmask&~Q).sum()),'outsideNative19':int((rmask&~sc).sum())}
 spill=int((sc&~U).sum())
 report=dict(time=t0,distanceFromFirstActive=math.hypot(f['x']-r['initial']['x'],f['z']-r['initial']['z']),
   actualGeometry=hashes,nativeFrameSHA256=H(p.read_bytes()),oldPNuvESupportedExceptPerimeterY=n,
   perimeterLegalProfiles=law,pure=int(pure.sum()),nativeAny=int(sc.sum()),wholeOldProjectedPixelSquares=whole,
   projectedClosed=int(U.sum()),nativeBeyondExactPhysical=spill,perRole=roles,alphaAndOffAndRestoreNative=True)
 report['pass']=bool(not spill and not (n and (not law or any(not w for w in law.values()))) and whole>=12000 and pure.sum()>=12000 and
      all(q['pure']>=64 and not q['outsideIndependentClosed']and not q['outsideNative19']for q in roles.values()))
 reports.append(report)
out={'scope':'Independent signed current stock raw QA only. Closed whole-pixel union is old exact terrain source coverage before real occlusion; separate actual opposite RGB marker pure proves ordinary mixed/outside visibility roles. No renderer, source-body or candidate judgement.','frames':reports,
  'complete':len(reports)==2,'pass':len(reports)==2 and all(q['pass']for q in reports)}
a.out.write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))
