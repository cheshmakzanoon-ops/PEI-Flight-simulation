"""Renderer-bench ray replay only, comparing signed road and virtual N112."""
from pathlib import Path
import json,sys,hashlib
import numpy as np
d,a=map(Path,sys.argv[1:])
H=lambda b:hashlib.sha256(b).hexdigest()
r=(a/'receipt.json').read_bytes()
assert H(r)=='a33d464129cabeb766607f4413a9ec2332f29eb26182aa5d57345252761cbe32'
o=json.loads(r)
q=o['views']['desk-lateral']['stages']; assert o['status']=='complete-detached-geometry-only'
bak=d/'virtual-source';f=d/'single-draw-cpu-exact'
p=json.loads((bak/'OCCUPANCY-INPUTS.json').read_text())
ask=lambda e,n:np.asarray(e).reshape((n,n),order='F')
def pull(path,k,pin):
 b=path.read_bytes();assert H(b)==pin
 return np.frombuffer(b,k).copy()
gg=p['groundRoles'][0];assert gg['id']=='16-16'
g=np.asarray(pull(bak/'16-16-pos.bin','<f4',gg['layout']['position']['sha256']).reshape(-1,3),dtype=float)
g+=np.asarray(gg['matrix'][12:15])
e=pull(bak/'16-16-idx.bin','<u2',gg['layout']['index']['sha256'])
floor=g[e].reshape(-1,3,3)
motor=np.asarray(p['oldRoadMatrix'][12:15])
stock=pull(bak/'road-position.bin','<f4',p['roadAttributes']['position']['sha256']).reshape(-1,3).astype(float)+motor
nb=json.loads((f/'DETACHED-ONE-DRAW-PLAN.json').read_text())
np0=nb['combination']['position']['published']
np1=nb['nativeElements']
c=pull(f/np0['file'],'<f4',np0['sha256']).reshape(-1,3).astype(float)+motor
i=pull(f/np1['file'],'<u2',np1['sha256'])
old=stock.reshape(-1,3,3);fit=c[i].reshape(-1,3,3)
def ray(t,o,direction):
 a,b,c=t[:,0],t[:,1],t[:,2]
 d=b-a;e=c-a
 h=np.cross(direction,e);den=np.einsum('ij,ij->i',d,h)
 g=den>1e-12
 S=o-a;f=np.divide(1,den,out=np.zeros_like(den),where=g)
 u=np.einsum('ij,ij->i',S,h)*f
 m=np.cross(S,d);v=m@direction*f
 w=np.einsum('ij,ij->i',e,m)*f
 keep=g&(u>=-1e-10)&(v>=-1e-10)&(u+v<=1+1e-10)&(w>0)
 if not np.any(keep):return None
 ids=np.flatnonzero(keep);key=ids[np.argmin(w[ids])]
 return dict(triangle=int(key),rayM=float(w[key]),point=(o+direction*w[key]).tolist())
v=q['old']; P,V=ask(v['P'],4),ask(v['V'],4);G=np.linalg.inv(P@V)
W,Y=1200,760
eye=np.asarray(v['eye'])
ret={}
for k,mesh in [('old',old),('candidate',fit)]:
 meta=q[k]
 px=pull(a/meta['file'],'u1',meta['rgbaSHA']).reshape(Y,W,4)
 spans={}
 for x in (740,750,755,760,765,770,775,780,785,795,805):
  g=np.flatnonzero(px[350:430,x,0]<145)+350
  g=tuple(map(int,g)); spans[x]=[min(g),max(g),len(g)]if g else []
 rows={}
 for x,y0 in ((749,389),(758,389),(765,389),(770,391),(775,393),(780,395),(788,396),(770,398)):
  y=y0+(7 if k=='candidate'else 0)
  ray_far=G@np.array([2*(x+.5)/W-1,1-2*(y+.5)/Y,.8,1]);p0=ray_far[:3]/ray_far[3];r0=p0-eye;r0/=np.linalg.norm(r0)
  hit=ray(mesh,eye,r0);gh=ray(floor,eye,r0)
  if hit:
   hit['originalOrAppendedRows']=([hit['triangle']*3,hit['triangle']*3+1,hit['triangle']*3+2] if k=='old' else [int(n) for n in i[hit['triangle']*3:hit['triangle']*3+3]])
  g=(hit is None or gh and gh['rayM']<hit['rayM'])
  rows[f'{x},{y}']={'pixelRGB':[int(n)for n in px[y,x,:3]],'planePredGroundOrSky':bool(g),'groundHit':gh,'roadHit':hit}
 ret[k]={'columnDarkYSpan':spans,'raySamples':rows}
print(json.dumps({'scope':'Literal desk-lateral test only. Critical samples trace exact modeled front-facing road and signed N112 terrain; center rays do not resolve antialiasing. This is not full game, real road or access design.','nativeReceipt':H(r),'views':ret},indent=2,allow_nan=False))
