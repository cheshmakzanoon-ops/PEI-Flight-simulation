"""Frozen deterministic source/pose-only selection. Never reads PNG, g-buffer or any donor. No alternative view or replacement."""
import math,sys,json,hashlib
from pathlib import Path
import numpy as np
D=Path(sys.argv[1]);E=Path(sys.argv[2]);H=lambda x:hashlib.sha256(x).hexdigest();r=json.loads((D/'receipt.json').read_bytes());assert r['complete']and not r['errors']and len(r['frames'])==4
def unit(q):
 n=np.linalg.norm(q);assert n>1e-9;return q/n
def lens(q,a):
 x=np.array(a['xyz']);e=np.array(q['pose']);h=a['H'];w=a['W'];r=unit(e-x-[0,.5*h,0]);u=unit(np.array([r[2]+.00001,0,-r[0]]));v=unit(np.cross(r,u));s=max(0,min(1,(r[1]-.19)/(.80-.19)));s=s*s*(3-2*s)
 c=x+np.array([0,h*((1-s)*.47+s*.65),0]);rx=.5*w*u;ry=.5*((1-s)*1.04*h+s*w)*v;m=np.array(q['P']).reshape(4,4,order='F')@np.array(q['V']).reshape(4,4,order='F');poly=[m@np.r_[p,1.]for p in(c-rx-ry,c+rx-ry,c+rx+ry,c-rx+ry)]
 for ax in range(3):
  for sign in(-1.,1.):
   p=[];last=poly[-1] if poly else None
   for this in poly:
    f=last[3]+sign*last[ax];g=this[3]+sign*this[ax]
    if(f>=0)!=(g>=0):p.append(last+(this-last)*(f/(f-g)))
    if g>=0:p.append(this)
    last=this
   poly=p
 if len(poly)<3:return
 clip=np.array(poly);assert np.all(clip[:,3]>0);xy=(.5+.5*clip[:,:2]/clip[:,3,None]*[1.,-1.])*[1200.,760.];span=np.ptp(xy,axis=0);area=.5*abs(float(np.dot(xy[:,0],np.roll(xy[:,1],1))-np.dot(xy[:,1],np.roll(xy[:,0],1))));slant=float(np.linalg.norm(e-x-[0,.63*h,0]));horizontal=float(np.linalg.norm(e[[0,2]]-x[[0,2]]))
 if min(span)<9 or not(55.5<=slant<=84.5)or horizontal<55.5:return
 return dict(slant=slant,horizontal=horizontal,bounds=[*xy.min(axis=0),*xy.max(axis=0)],closedProjectedArea=area)
f=[]
for s in r['frames']:
 raw=(D/(s['name']+'.json')).read_bytes();assert H(raw)==s['meta'];q=json.loads(raw);f.append(q)
def split(a):
 b={tuple(i['words']):i for i in a['roots']if i['strictSource'] and not i['protectedHedge']};assert len(b)==sum(i['strictSource'] and not i['protectedHedge']for i in a['roots']);return b
pair=[]
for i in(0,2):
 x,y=f[i:i+2];a,b=map(split,(x,y));candidates=[]
 for k in sorted(a.keys()&b.keys()):
  left=lens(x,a[k]);right=lens(y,b[k])
  if left and right:
   candidates.append(dict(words=list(k),slot=[a[k]['slot'],b[k]['slot']],xyz=a[k]['xyz'],H=a[k]['H'],W=a[k]['W'],family=a[k]['fam'],tone=a[k]['tone'],tile=a[k]['sourceTile'],left=left,right=right,worstArea=min(left['closedProjectedArea'],right['closedProjectedArea'])))
 candidates.sort(key=lambda q:(-q['worstArea'],*q['words']));pair.append(dict(pair=[x['name'],y['name']],strictAtBoth=len(a.keys()&b.keys()),satisfySourceAndProjection=len(candidates),chosen=candidates[:6]))
out={'phase':'Original source + geometry only; no PNG was opened. Ranking from both poses, never a canopy/depth visibility claim.','nativeReceipt':H((D/'receipt.json').read_bytes()),'sourcePrelock':H((Path(__file__).parent.parent/'PHASE-II-SELECTION.md').read_bytes()),'pairs':pair,'canRequestSeparateMarker':all(len(a['chosen'])>=4 for a in pair)};E.write_text(json.dumps(out,indent=2,allow_nan=False)+'\n')
