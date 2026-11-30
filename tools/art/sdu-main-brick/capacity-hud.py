"""Read-only source-side per-row depth and exact-context projection, no renderer."""
from pathlib import Path
import hashlib,json,numpy as np,sys
w,h=1080,700
stock,root,output=sys.argv[1:]
g=json.loads(Path(stock).read_bytes());R=Path(root)
r=R.joinpath('receipt.json').read_bytes()
assert hashlib.sha256(r).hexdigest()=='b2630091c3952417529f9754c61075b35076a7091958e5a3f0639429303e8871'
frames=json.loads(r)['cuts']
viewpoints={
 '334':[[120,575],[119,518],[146,508],[230,525],[336,528],[640,575],[675,552],[720,541],[895,551],[950,413],[890,379],[279,332],[656,435],[1013,466],[400,422],[774,400]],
 '382':[[67,600],[123,572],[275,489],[253,525],[375,458],[543,497],[548,474],[546,449],[700,446],[752,548],[910,437],[993,463],[173,444],[286,328],[947,403],[626,460]],
}
def mat(a):return np.array(a).reshape((4,4),order='F')
def clip(t):
 P=[]
 for a,b in zip(t,np.roll(t,-1,axis=0)):
  av,bv=a[3]-.08,b[3]-.08
  if av>=0:P.append(a)
  if (av>=0)!=(bv>=0):P.append(a+(b-a)*(av/(av-bv)))
 return [np.array([P[0],P[i],P[i+1]]) for i in range(1,len(P)-1)]
out={}
for k,f in frames.items():
 assert f['native']['viewport']==[w,h] and f['native']['samples']==4 and f['view']==0
 assert hashlib.sha256((R/f['asset']).read_bytes()).hexdigest()==f['sha256']
 p,v=mat(f['P']),mat(f['V']);vp=(p@v).T;eye=np.linalg.inv(v)[:3,3]
 z=np.full((h,w),np.inf)
 owner=np.full((h,w),-1,dtype=np.int16)
 face=np.full((h,w),-1,dtype=np.int32)
 roles=np.full((h,w),-1,dtype=np.int8)
 def raster(t,o,role,j):
  q=t[:,:3]/t[:,3,None];s=(q[:,:2]*[1,-1]+1)*[w/2,h/2]
  i0,j0=np.maximum(np.floor(s.min(axis=0)),[0,0]).astype('int')
  i1,j1=np.minimum(np.ceil(s.max(axis=0)),[w,h]).astype('int')
  if i0>=i1 or j0>=j1:return
  X,Y=np.meshgrid(np.arange(i0,i1)+.5,np.arange(j0,j1)+.5)
  A,B,C=s;den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1])
  if abs(den)<1e-12:return
  a=((B[1]-C[1])*(X-C[0])+(C[0]-B[0])*(Y-C[1]))/den
  b=((C[1]-A[1])*(X-C[0])+(A[0]-C[0])*(Y-C[1]))/den
  c=1-a-b
  depth=a*q[0,2]+b*q[1,2]+c*q[2,2]
  pydx=z[j0:j1,i0:i1]
  mask=(a>=0)&(b>=0)&(c>=0)&(depth>=-1)&(depth<pydx)
  pydx[mask]=depth[mask]
  owner[j0:j1,i0:i1][mask]=o;face[j0:j1,i0:i1][mask]=j;roles[j0:j1,i0:i1][mask]=role
 for o,q in enumerate(g['rows']):
  for l in q['triangles']:
   b=np.array(l['p'],float)
   if not g['stock'][q['tile']]['side'] and np.dot(np.cross(b[1]-b[0],b[2]-b[0]),eye-b[0])<=0:continue
   s=np.append(b,np.ones((3,1)),axis=1)@vp
   if np.all(s[:,3]<.08):continue
   for t in [s] if np.all(s[:,3]>=.08) else clip(s):raster(t,o,l['role'],l['index'])
 hits=[]
 def label(q):return q['tile']+'/'+str(q['row'])
 for ch in [0,1,2]:
  counts=np.bincount(owner[(owner>=0)&((roles>=0) if ch==0 else (roles==ch-1))],minlength=len(g['rows']))
  top=np.argsort(counts)[::-1][:16]
  found=[]
  for t in top:
   q=g['rows'][t]; hit=owner==t;wall=(hit&(roles==0)).sum();roof=(hit&(roles==1)).sum()
   yi,xi=np.where(hit);ys,ye=int(yi.min()),int(yi.max()) if len(yi) else 0
   found.append({'id':label(q),'wall':int(wall),'roof':int(roof),'bbox':[int(xi.min()),ys,int(xi.max()),ye],
    'coordinates':q['coordinate'],'X_Z':q['world'],'stock_height_max_min':[q['stockHeight'],q['stockMinimum']],
    'material_style':q['fa'],'old_2025_tone_already_drawn':q['roofTone'],'vertex_span':[q['first'],q['stop']]})
  hits.append(found)
 points=[]
 for x,y in viewpoints[k]:
  i=int(owner[y,x]);points.append([x,y,label(g['rows'][i]) if i>=0 else None,int(roles[y,x]),int(face[y,x])])
 dal=[i for i,q in enumerate(g['rows']) if label(q)=='q1200031/112'][0]
 qq=owner==dal
 ys,xs=np.where(qq)
 qr={'wall':int((qq&(roles==0)).sum()),'roof':int((qq&(roles==1)).sum()),'box':[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())]}
 target=next(i for i,o in enumerate(g['rows']) if o['tile']=='q1200031' and o['row']==100)
 subject=[t for t in g['rows'][target]['triangles'] if 8664<=t['index']<8676]
 def noMask(u,fx,v,fy):
  def bandBounds(x,w,a,b):
   def area(x):return np.floor(x)*(b-a)+np.clip(x-np.floor(x)-a,0,b-a)
   return area(x+w/2)-area(x-w/2)
  u=u/2.62;fx=np.maximum(fx/2.62,.001)
  v=v/3.08;fy=np.maximum(fy/3.08,.001)
  masks=[(.17,.79,.23,.82),(.145,.815,.19,.24),(.135,.84,.81,.86),(.465,.495,.25,.80)]
  return np.logical_and.reduce([(bandBounds(u,fx,a,b)==0)|(bandBounds(v,fy,c,d)==0) for a,b,c,d in masks])
 byFace=[]
 xx=np.arange(w)[None,:]
 yy=np.arange(h)[:,None]
 displayed=np.ones((h,w),bool)
 for x0,y0,x1,y1 in [x['rect'] for x in f['hud']]:
  displayed&=~((xx<=x1)&(xx+1>=x0)&(yy<=y1)&(yy+1>=y0))
 disallowed=[1.0,1.25,1.5]
 for t in subject:
  pix=(face==t['index'])&(owner==target)&(roles==0)&displayed
  yi,xi=np.where(pix)
  keys=['i','geoNearestCentre','geoClosed','infinitesimalCenterUpper','physicalQuadCenter','guardedClosedTypedModel','guardedWide125','guardedWide150']
  if not len(xi):
   byFace.append(dict(zip(keys,[t['index'],0,0,0,0,0,0,0])));continue
  p=np.append(t['p'],np.ones((3,1)),axis=1)@vp
  assert (p[:,3]>.08).all()
  uvs=np.array(t['uv']);d1=1/p[:,3]
  q=p[:,:3]*d1[:,None]
  A,B,C=(q[:,:2]*[1,-1]+1)*[w/2,h/2]
  denom=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1])
  X=xi+.5;Y=yi+.5
  def calc(X,Y):
   a=((B[1]-C[1])*(X-C[0])+(C[0]-B[0])*(Y-C[1]))/denom
   b=((C[1]-A[1])*(X-C[0])+(A[0]-C[0])*(Y-C[1]))/denom
   c=1-a-b
   k=np.stack((a,b,c),axis=-1)
   weights=k*d1
   return (weights@uvs)/weights.sum(axis=1)[:,None], np.all(k>0,axis=1)
  UV,_=calc(X,Y)
  def delta(AX,AY):
   uv=calc(AX,AY)[0]
   return np.maximum(abs(calc(AX+1,AY)[0]-uv),abs(calc(AX-1,AY)[0]-uv)) + np.maximum(abs(calc(AX,AY+1)[0]-uv),abs(calc(AX,AY-1)[0]-uv))
  cx=(xi//2)*2+.5
  cy=(yi//2)*2+.5
  C0=calc(cx,cy)[0];CQ=np.maximum(abs(calc(cx+1,cy)[0]-C0),abs(calc(cx+1,cy+1)[0]-calc(cx,cy+1)[0]))+np.maximum(abs(calc(cx,cy+1)[0]-C0),abs(calc(cx+1,cy+1)[0]-calc(cx+1,cy)[0]))
  noShaderWidth=noMask(UV[:,0],np.zeros(len(X)),UV[:,1],np.zeros(len(X)))
  nominal=noMask(UV[:,0],CQ[:,0],UV[:,1],CQ[:,1])
  projected=np.ones(len(X),bool)
  G=delta(X,Y);certs=[noMask(UV[:,0],G[:,0]*weight,UV[:,1],G[:,1]*weight) for weight in disallowed]
  for u in (-.5,.5):
   for v in (-.5,.5):
    uv,inside=calc(X+u,Y+v);diff=delta(X+u,Y+v);projected&=inside
    for i,weight in enumerate(disallowed):
     certs[i]&=inside&noMask(uv[:,0],diff[:,0]*weight,uv[:,1],diff[:,1]*weight)
  byFace.append(dict(zip(keys,[t['index'],int(len(X)),int(projected.sum()),int(noShaderWidth.sum()),int(nominal.sum()),*[int(a.sum()) for a in certs]])))
 out[k]={'poseTravel':f['d'],
  'basis':'Exact archived camera and HUD rectangles, current four triangles and original other q triangle depth. No forearm/hull/canopy/active shader proof. Closed uses 4 corners same primitive; widening is CPU sensitivity, not native pure bound.',
  'historicTwoFace':byFace,
  'total':{x:sum(q[x] for q in byFace) for x in byFace[0].keys() if x!='i'}}
b={'scope':'CPU center-ray ownership among exact old signed geometry selected around campus, before trees/other scene/depth/HUD; not a native marker or positive eligible pool.', 'receiptSha':hashlib.sha256(r).hexdigest(),'stockEmitterSha':hashlib.sha256(Path(stock).read_bytes()).hexdigest(),'cuts':out}
Path(output).write_text(json.dumps(b,indent=2)+'\n')
for k,info in out.items():
 print(k,info['historicTwoFace'],info['total'])
