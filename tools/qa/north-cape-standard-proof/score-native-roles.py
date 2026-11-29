"""Read-only North Cape native proof: two explicit draw roles and independently clipped screens."""
from pathlib import Path
from hashlib import sha256
from itertools import product
import math,json,sys
import numpy as np
from PIL import Image
p=Path(sys.argv[1]); raw=Path(sys.argv[2])
source=json.loads(p.read_bytes()); frames=json.loads((raw/'phases.json').read_bytes()); geo=json.loads((raw/'geometry.json').read_bytes())
w,h=1080,700
corners=np.array([[0,0],[0,1],[1,1],[1,0]])
sha=lambda b:sha256(b).hexdigest()
hashpath=lambda path:sha(path.read_bytes())
ph=[286,407,610]
assert list(map(int,frames))==ph
anchor=source['oldOrdinary'][0]['anchor']; Near=source['art']['variants'][0]['meshes']
data={}
for mesh in geo.values():
 k=['solid','pane'].index(mesh['role']); xyz=np.asarray(mesh['pos'],dtype='<f4').reshape(-1,3); assert len(xyz)==Near[k]['vertices'] and mesh['index'] is None
 position=np.column_stack([xyz,np.ones(len(xyz),dtype=np.float32)])
 assert sha(xyz.tobytes())==Near[k]['fields']['position']; data[mesh['role']]=position
assert set(data)=={'solid','pane'}
def clip(poly, coeff):
 # Each component of an exact homogeneous clip plane is one of -1,0,1.
 out=[]
 for a,b in zip(poly,np.roll(poly,-1,axis=0)):
  u=np.dot(coeff,a);v=np.dot(coeff,b)
  if u>=0:out.append(a)
  if u*v<0:out.append((a*v-b*u)/(v-u))
 return np.array(out)
def clipping(v, vertex, model, cast):
 p=np.asarray(v['prj'],dtype=cast).reshape(4,4).T;c=np.asarray(v['view'],dtype=cast).reshape(4,4).T
 m=np.asarray(model,dtype=cast).reshape(4,4).T
 ctl=np.array([[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]],dtype=np.int8)
 # r187 receives CPU-combined modelView (binary64) but uses two shader mat4*vec4s.
 mv=np.asarray(np.asarray(v['view']).reshape(4,4).T@np.asarray(model).reshape(4,4).T,dtype=cast)
 q=(vertex.astype(cast)@mv.T)@p.T
 win=np.zeros((h,w),bool)
 for t in q.astype(float).reshape(-1,3,4):
  if np.any((t@ctl.T).max(axis=0)<0):continue
  if np.any(t@ctl.T<0):
   for a in ctl:
    t=clip(t,a)
    if len(t)<3:break
   if len(t)<3:continue
  assert t[:,3].min()>0
  s=(t[:,:2]/t[:,3,None]+[1,-1])*[w/2,-h/2]
  x0,z0=np.maximum(np.ceil(s.min(axis=0)-1),0).astype(int);x1,z1=np.minimum(np.floor(s.max(axis=0))+1,[w,h]).astype(int)
  if x1<=x0 or z1<=z0:continue
  # Closed square intersection via convex half-space point/corner separating test.
  yy,xx=np.mgrid[z0:z1,x0:x1]
  loc=np.stack([xx,yy],axis=-1)[...,None,:] + corners
  edges=np.roll(s,-1,axis=0)-s
  turn=(edges[0,0]*edges[1,1]-edges[0,1]*edges[1,0])
  if turn==0:continue
  signs=loc[...,None,:]-s
  cross=signs[...,1]*edges[:,0]-signs[...,0]*edges[:,1]
  crossing=(np.sign(turn)*cross).max(axis=-2).min(axis=-1)>=0
  win[z0:z1,x0:x1]|=crossing
 return win
def collect(f,k):
 assert f['viewport']==[w,h,1] and f['coverage']==4 and f['phase']=='active' and f['err']==0 and not f['errors']
 assert k<=f['d']<=k+6.5
 assert abs(math.hypot(f['pose'][0]+60641.94124825952,f['pose'][2]+61909.001129262324)-f['d'])<1e-9
 stack={a:np.asarray(Image.open(raw/f'{k}-{a}.png').convert('RGBA'),dtype=np.int16) for a in f['a']}
 act=stack['actual'];old=stack['stock']
 assert all(b.shape==(h,w,4) for b in stack.values())
 assert all(np.array_equal(v[...,3],old[...,3]) for v in stack.values())
 assert all(np.array_equal(act,stack[b]) for b in ('normal','normalRestore'))
 assert np.array_equal(old,stack['stockRestore'])
 eligible=['solid','pane'] if k!=610 else []
 assert f['a']['actual']['stats']==f['a']['normal']['stats']==f['a']['normalRestore']['stats']
 assert f['a']['stock']['stats']==f['a']['stockRestore']['stats']
 ground=set()
 for a,b in f['a'].items():
  own=[i['role'] for i in b['calls'] if i['role']!='ground']
  assert own==(eligible if a not in ('stock','stockRestore','occluderStock','occluderRestore') else []),[a,own]
  seen=[i['id'] for i in b['calls'] if i['role']=='ground']
  assert len(seen)==1,(k,a,seen)
  ground.add(seen[0])
 assert len(ground)==1
 occ=None
 if 'occluderStock' in stack:
  assert k==407 and np.array_equal(stack['occluderStock'],stack['occluderCandidate']) and np.array_equal(stack['occluderStock'],stack['occluderRestore'])
  counts=lambda name:np.asarray(f['a'][name]['stats'])
  assert (counts('occluderStock')-counts('stock')).tolist()==[1,2]
  assert (counts('occluderCandidate')-counts('occluderStock')).tolist()==[2,3924]
 M={i['role']:i for i in f['a']['actual']['calls'] if i['role']!='ground'}
 rawdiff=(act-old)[...,:3]; delta=np.max(np.abs(rawdiff),axis=-1)
 assert list(np.asarray(f['a']['actual']['stats'])-f['a']['stock']['stats'])==([2,3924] if eligible else [0,0])
 changed=delta>0
 pure={r:np.any(stack[r+'W']!=stack[r+'B'],axis=-1) for r in ('solid','pane')}
 union=pure['solid']|pure['pane']
 assert np.sum(changed&~union)==0
 outside_all=np.zeros_like(changed) if not eligible else changed.copy()
 role={}
 for r in ('solid','pane'):
  if r in M:
   a=M[r]; mat=a['matrix']
   assert mat==[1,0,0,0,0,1,0,0,0,0,1,0,*anchor,1] # Literal browser pose, not CPU interpolation artefact.
   assert a['draw']==[0,None] and a['orig'] and a['linked'] and a['depthTest'] and a['side']==0 and a['blend']==1
   assert (a['opacity'],a['depthWrite'],a['transparent'])==((1,True,False)if r=='solid' else (.49,False,True))
   B,M32=[clipping(f,data[r],mat,t) for t in (np.float64,np.float32)]
   assert not (pure[r]&~B).any() and not (pure[r]&~M32).any()
   outside_all &= ~B
   role[r]={'rolePixels':int(pure[r].sum()),'physicalF64Support':int(B.sum()),'physicalF32Support':int(M32.sum()),'nativePid':a['pid'],'warmMatches':a.get('warmMatches',None),
          'markerRGBA_WB_deltas':int(np.count_nonzero(stack[r+'W']-stack[r+'B']))}
  else:assert not pure[r].any()
 if not eligible:assert not changed.any()
 strong=int((delta>2).sum())
 assert not outside_all.any() and strong>=({286:700,407:2500,610:0}[k])
 y,x=np.nonzero(changed)
 if 'occluderStock' in stack:
  # Independent standard perspective projection: x/y axis-aligned camera-facing
  # rectangle, at the literal midfield position in the frozen fixture.
  V=np.asarray(f['view']).reshape(4,4).T
  P=np.asarray(f['prj']).reshape(4,4).T
  E=np.asarray(f['camera']);aim=np.array([-61171.941248259456,14.959488561540124,-61997.00112926205])
  C=V@np.r_[(E+aim)/2,1]
  Q=np.array([C+np.array([a,b,0,0])for a,b in product([-8,8],[-9,9])])@P.T
  xy=(Q[:,:2]/Q[:,3,None]+[1,-1])*[w/2,-h/2]
  artWorld=np.vstack(list(data.values())).astype(float)+np.array([*anchor,0])
  arts=(artWorld@V.T)[:,2]
  nearestAhead=float(-arts.max()+C[2])
  assert nearestAhead>10
  sy,sx=np.nonzero(union)
  extrema=np.r_[xy.min(axis=0),xy.max(axis=0)]
  margin=min(sx.min()-extrema[0],sy.min()-extrema[1],extrema[2]-(sx.max()+1),extrema[3]-(sy.max()+1))
  assert margin>5
  Δ=np.any(stack['occluderStock'][:,:,:3]!=old[:,:,:3],axis=2)
  assert (Δ&union).sum()==union.sum()
  occ={'allRGBAExact':True,'stockDrawsTriangles':counts('occluderStock').tolist(),
       'candidateDrawsTriangles':counts('occluderCandidate').tolist(),'landmarkRolePxBlocked':int(union.sum()),
       'blockerEdgeMinimumScreenMarginPx':float(margin),'landmarkNearestDepthBehindBlockerM':nearestAhead,
       'blockerScope':'controlled present synthetic opaque proxy, not new scene source'}
 return {'travelM':f['d'],'groundNativeReceiverID':next(iter(ground)),'drawsTriangles':f['a']['actual']['stats'],'stockDrawsTriangles':f['a']['stock']['stats'],
  'changingRGB':int(changed.sum()),'strong':strong,'maxRGB':int(delta.max()),'signedRoleOverlap':int((pure['solid']&pure['pane']).sum()),'alphaDiff':0,
  'signedExterior':0,'physicalExterior':int(outside_all.sum()),'roles':role,'foreground':occ,
  'boundsHalfOpen':None if not len(x) else [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)],
  'shaArms':{a:hashpath(raw/f'{k}-{a}.png') for a in stack}}
report={k:collect(frames[str(k)],k) for k in ph}
assert len({a['groundNativeReceiverID']for a in report.values()})==1
assert all(report[286]['roles'][r]['nativePid']==report[407]['roles'][r]['nativePid']for r in data)
print(json.dumps({'schema':'independent-north-cape-actual-successor-raw-1','source':hashpath(p),'native':hashpath(raw/'phases.json'),'browserGeometry':hashpath(raw/'geometry.json'),
 'method':'Independent bbox/closed pixel-corner edge half space clipped primitive support with both real f64 and native-oriented f32; exact generated P, owner flags+RGBA/restore, sampled GL program handles. Does not certify full unrelated queue, linked preflight-program identity, lifecycle counterfactuals, or middle LOD.','frames':report},indent=2))
