"""Single read-only replay of exact unmarked Route 245 evidence."""
from pathlib import Path
import json,hashlib,math,sys
import numpy as np
from PIL import Image
root=Path(sys.argv[1]); a=root/'authorized-stock'; old=Path(sys.argv[2]); read=lambda p:json.loads(p.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((root/'SOURCE.sha256').read_bytes())=='a8aea0390b91e57b43faa3e072d42b6cf34702761ab437ed2ff905da2e7dd5d6'
assert sha((root/'BUILD.sha256').read_bytes())=='c530ed0d9fb01336879db2b424c9dac428c61b2604cc419957aa42e52c26f385'
Lock=root/'STOCK-LOCK.json';L=read(Lock)
assert sha(Lock.read_bytes())=='a5ba0109a8eb431a92c57f809bc54c00b1ed56e21f3b0bd0284908cb7fbd8086'
R=read(a/'receipt.json')
assert R['frozenSpec']==sha(Lock.read_bytes())
assert R['errors']==[] and R['transport']['nrn-row']==L['owner']['packedSHA256']
for k,v in L['stockAssets'].items():assert R['transport'][k]['sha256']==v
d=read(old)
assert d['abi']['ground']['elements'][2]==L['offline']['groundIndex']
assert {k:v['sha']for k,v in d['abi']['road']['-3,5']['attrs'].items()}==L['offline']['roadWhole']
mat=lambda a:np.asarray(a,np.float64).reshape(4,4,order='F')
oldFloor={s['ebo']:np.asarray(s['p'],np.float64)for s in d['floorAll']}
xx,yy,H,W=820,828,700,1080
offsets=[[.5,.5],[3/8,1/8],[7/8,3/8],[1/8,5/8],[5/8,7/8]]
def substrate(r):
  w=r['canvas']; assert w==dict(zip(('w','h','dpr','samples','depth'),L['readout']))
  p=r['road']; q=r['ground']
  assert p['matrix'][12:15]==L['offline']['roadOrigin'] and np.allclose(q['matrix'],d['abi']['ground']['model'],rtol=0,atol=6e-12)
  for m in (p,q):
   assert m['visible'] and m['groups']==m['range']==0 and m['defaultCount'] and m['sceneLayers']==1
  assert [z['which']for z in r['hits']]==['ground','road']
  for h,u,c in zip(r['hits'],[5123,None],[75264,5400]):
   assert h['mode']==4 and h['count']==c and h['offset']==0 and h['nativeType']==u and h['program'] and h['vao'] and h['d24'] and h['depthWrite'] and h['defaultDraw'] and not h['group']
  assert r['hits'][0]['indexed'] and not r['hits'][1]['indexed'] and r['hits'][1]['classKey']==d['abi']['road']['-3,5']['pins'][0]
  def array(m,k):
   i=m['index']if k=='index' else m['attrs'][k]
   b=(a/i['file']).read_bytes()
   assert len(b)==i['bytes'] and sha(b)==i['sha256']
   z=np.frombuffer(b,{'Int8Array':'i1','Float32Array':'<f4','Uint16Array':'<u2'}[i['type']]);return z.reshape(-1,i['size'])
  road={k:array(p,k)for k in p['attrs']}
  for k,u in road.items():
   assert sha(u.tobytes())==L['offline']['roadWhole'][k] and sha(u[4584:4626].tobytes())==L['offline']['roadSelected'][k]
  assert not p['index']
  E=array(q,'index').reshape(-1); Q=array(q,'position')
  assert sha(E.tobytes())==L['offline']['groundIndex']
  assert sha(array(q,'normal').tobytes())==d['abi']['ground']['attrs']['normal']['sha']
  assert sha(array(q,'uv').tobytes())==d['abi']['ground']['attrs']['uv']['sha']
  P0=np.asarray(d['abi']['ground']['model'])[12:15]
  for ft in L['offline']['floorFacets']:
   i=ft['primitive']*3
   assert list(E[i:i+3])==ft['index'] and np.array_equal(Q[E[i:i+3]].view('<u4'),(oldFloor[i]-P0).astype('<f4').view('<u4'))
  return road['position'][4584:4626].reshape(14,3,3)
def clip(T):
   p=list(T)
   for k in range(6):
    if not p:break
    i=k//2;s=1-2*(k%2)
    out=[];a=p[-1];sa=a[3]+s*a[i]
    for b in p:
     sb=b[3]+s*b[i]
     if (sa>=0)!=(sb>=0):out.append(a+(b-a)*sa/(sa-sb))
     if sb>=0:out.append(b)
     a=b;sa=sb
    p=out
   return np.asarray(p)
def tests(r,P0):
  P=mat(r['P']);V=mat(r['V']);M=mat(r['road']['matrix'])
  pp=np.c_[P0.reshape(-1,3),np.ones(P0.size//3)].reshape(-1,3,4)
  pvs=P@(V@M)
  actual=pp@pvs.T
  n=sum(len(clip(t))>=3 for t in actual)
  outlines=[x for t in actual if (x:=clip(t)).size]
  out={'oldClippedTriangles':n}
  if outlines:
   s=np.concatenate(outlines); uv=s[:,:2]/s[:,3,None]*[540,-350]+[540,350]
   out['oldClippedBoundsPx']=[float(x)for x in (*uv.min(0),*uv.max(0))]
   # Geometric sample forecast analytical only, no pixel or transparent attribution.
   m=np.zeros((5,H,W),dtype=bool); quads=[]
   for oo in outlines:
    pts=oo[:,:2]/oo[:,3,None]*[540,-350]+[540,350]
    for i in range(1,len(pts)-1):
     Q=pts[[0,i,i+1]]
     a,b0,c=Q; e=a-c; g=b0-c
     def cross(u,v):return u[...,0]*v[...,1]-u[...,1]*v[...,0]
     d=cross(e,g)
     if abs(d)<1e-12:continue
     l,t=np.maximum([0,0],np.floor(Q.min(0)).astype(int))
     u,v=np.minimum([W-1,H-1],np.ceil(Q.max(0)).astype(int))
     YY,XX=np.mgrid[t:v+1,l:u+1]
     for j,(dx,dy)in enumerate(offsets):
      q=np.stack((XX+dx-c[0],YY+dy-c[1]),axis=-1)
      fs=cross(q,g)/d;sn=cross(e,q)/d
      m[j,YY,XX]|=(fs>=0)&(sn>=0)&(fs+sn<=1)
   me=m[1:].all(0); yy,xx=np.mgrid[0:H,0:W];bad=np.zeros((H,W),bool)
   for e in r['hud']:
      l,t,b,z=e['rect'];bad|=(xx<=b)&(xx+1>=l)&(yy<=z)&(yy+1>=t)
   out.update({'geometricCentresUnoccluded':int(m[0].sum()),'nominal4Unoccluded':int(me.sum()),'nominal4OutsideHUDRectsUnoccluded':int((me&~bad).sum())})
  # Full 1.10 m original-affine slab: each oriented original prism must be
  # outside a real same homogeneous plane, no epsilon. Use literal native
  # modelView uniform and shader multiplication F32 plus Float64.
  u=np.concatenate((pp.copy(),pp.copy()),axis=1);u[:,:3,1]-=1.10;u[:,3:,1]+=1.10
  probs=[]
  for x in [u@(P@(V@M)).T,(u.astype(np.float32)@(V@M).astype(np.float32).T)@P.astype(np.float32).T]:
   plane=np.concatenate([x[:,:,3:4]+x[:,:,:3], x[:,:,3:4]-x[:,:,:3]],axis=2)
   probs.append(float(np.max(np.min(np.max(plane,axis=1),axis=1))))
  out['prismWorstHomogeneousPlaneMax_F64_F32']=probs
  return out
home=R['dispatch'];substrate(home)
assert home['distance']==home['time']==home['flight']['time']==home['flight']['vertical']==0 and abs(home['flight']['agl']-55)<1e-7
assert set(R['cuts'])=={str(j)for j,k in L['windows']}
s={}
for i,j in L['windows']:
 y=R['cuts'][str(i)];p=substrate(y);im=y['image'];data=(a/im['name']).read_bytes();assert sha(data)==im['sha256']
 with Image.open(a/im['name']) as f:
   assert f.size==(W,H) and f.format=='PNG'; cooked=np.asarray(f.convert('RGBA'))
 assert y['flight']['authentic'] and y['flight']['begins']==1 and y['flight']['clean'] and y['flight']['sim']=='flight' and y['flight']['view']==0
 assert y['flight']['status']=='flying' and y['flight']['agl']>=32 and y['prior']['distance']<i<=y['distance']<j
 assert y['prior']['time']<y['time'] and math.isclose(y['distance'],math.hypot(y['flight']['x']-home['flight']['x'],y['flight']['z']-home['flight']['z']),rel_tol=1e-10)
 c0=tests(y,p)
 if i==820:assert c0['oldClippedTriangles']==0 and max(c0['prismWorstHomogeneousPlaneMax_F64_F32'])<0
 material=[y[m]['material']==home[m]['material'] for m in ('road','ground')]
 s[i]={'travel':y['distance'],'agl':y['flight']['agl'],'time':y['time'],'imageSHA':sha(data),'imageAlphaCodes':np.unique(cooked[:,:,3]).tolist(),'bounds':c0,
       'sameObjectGeometryAndMaterialToDispatch':[all(y[k][f]==home[k][f]for f in ('object','geo','material'))for k in ('road','ground')]}
print(json.dumps({'scope':'Validation of immutable original-only unmarked contextual route. Genuine paint/assembly/ranges and geometric clip, not retinal purity, optical feature or release.', 'sourceReceipt':sha((a/'receipt.json').read_bytes()),'cuts':s},indent=2))
