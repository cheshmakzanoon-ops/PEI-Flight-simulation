"""Reuse only exact archived OLD marks and renderer matrices; no browser, art, or per-face native claims."""
import importlib.util,sys,io,hashlib,json
from pathlib import Path
import numpy as np
from PIL import Image
base=Path(__file__).resolve().parent
old=Path(sys.argv[1])/'authorized-atomic-finish'
H=lambda x:hashlib.sha256(x).hexdigest()
def file(place,key,sha):
 u=(place/key).read_bytes();assert H(u)==sha, key
 return u
src=(base/'input')
w=json.loads(file(src,'OLD-WALL-WORDS.json','1a267100a1a030d30fe971943c21e52fe508ea54d9bbf295dcce5e0af8ab36a2'))
orig=np.frombuffer(file(src,'original-P.f32','e29f0026b2347bf1e8a0f8aee7531119263d361b827ce20e4dcf9f6fc5c51fdd'),'<f4').reshape(-1,3)
z=json.loads(file(old,'receipt.json','a3a514a4ab76591604a93d63dcc82f58249f698bf62d99e84ff1b1520e54e98b'))
assert z['nativeCompleted'] and z['errors']==[] and len(orig)==33276
assert H((src/'score.py').read_bytes())=='bb7464939952acf2fd7b3ff9c2c9c18ed47d1ce6224e6b5d679d134e324818a1'
assert H((src/'OLD-SCOPE.json').read_bytes())=='bce899c3aaa77e2ca08455eeb9e0c3838441937a0042c20fb522e95fdc18cb3c'
spec=importlib.util.spec_from_file_location('readonly_mask',src/'score.py')
api=importlib.util.module_from_spec(spec);spec.loader.exec_module(api)
whole=np.c_[orig,np.ones(len(orig))]
def side(P,V,M,p):
 p=np.c_[p,np.ones(len(p))]
 sides=[]
 for k in ('f64','right','left'):
  t=np.float64 if k=='f64'else np.float32
  P0,V0,M0,A=(q.astype(t)for q in (P,V,M,p))
  W=(M0@A.T).T
  h=((P0@V0)@W.T).T if k=='left'else (P0@(V0@W.T)).T
  U,F=np.zeros(api.LAYOUT,dtype=bool),np.zeros(api.LAYOUT,dtype=bool)
  h=api.frustum(h)
  if len(h)>=3:api.raster(api.viewport(h),U,F)
  sides.append((U,F))
 return np.logical_or.reduce([a for a,b in sides]),np.logical_and.reduce([b for a,b in sides])
fcs={(r['ordinal'],f['span'][0]):[r,f,[]]for r in w['roles']for f in r['faces']}
cuts=[]
for cut in (280,308,476):
 q=z['cuts'][str(cut)]
 p,meta=q['phases'],api.byrole(q['phases']['original'],'held-wall')['proof']
 P,V,M=(api.col(meta[k])for k in ('P','V','M'));eye=np.linalg.inv(V)[:3,3]
 assert api.byrole(p['original'],'held-wall')['params']==[0,4,0,33276]
 def mark(k):
  a=np.asarray(Image.open(io.BytesIO(api.f(old,p[k]))).convert('RGBA'))
  assert H(a.tobytes())==p[k]['rgbaSha256'] and a.shape==(760,1200,4)
  return a
 A,B=mark('roleA'),mark('roleB');role=api.endpoint(A,B)
 _,full,far=api.target_plan(P,V,M,whole,api.LOCK['faces'])
 target=np.logical_or.reduce([(role==i)&full[i-1]for i in range(1,api.N+1)])
 hud=np.zeros((760,1200),dtype=bool)
 for ll,tt,rr,bb in q['hud']+[[0,737,1200,760]]:
  l,t,r,b=max(0,int(np.floor(ll))),max(0,int(np.floor(tt))),min(1200,int(np.ceil(rr))),min(760,int(np.ceil(bb)))
  hud[t:b,l:r]=True
 safe=target&~(hud|api.shadow_bound(P,V,p['original'],q['forest'],target,far,old)|api.air_bound(P,V,p['original']['calls']))
 by_owner={}
 for key,(r,f,obs) in fcs.items():
  a,b=f['span']
  p0=orig[a:b]
  assert np.array_equal(p0,np.array([x[0]for x in f['localVertices']],dtype=np.float32))
  vp=(M@np.c_[p0,np.ones(6)].T).T[:,:3];d=eye-vp.mean(0);n=np.asarray(f['normal'])
  cosine=float(np.dot(d,n)/np.linalg.norm(d))
  possible,strict=side(P,V,M,p0[[0,1,2,5]])
  by_owner.setdefault(key[0],[]).append((key,cosine,possible,strict,int(r['originalSlot'])))
 for rows in by_owner.values():
  for key,cosine,any_cover,strict,slot in rows:
   competing=np.logical_or.reduce([o[2]for o in rows if o[0]!=key and o[1]>0])
   Y,X=np.where(safe&strict&~competing&(role==slot)) if cosine>0 else (np.empty(0,dtype=int),np.empty(0,dtype=int))
   box=[int(X.min()),int(Y.min()),int(X.max())+1,int(Y.max())+1]if len(X)else None
   fcs[key][2].append({'cut':cut,'pixels':int(len(X)),'uniqueCols':int(np.unique(X).size),'uniqueRows':int(np.unique(Y).size),
    'screenAABB':box,'outwardCosine':cosine})
 cuts.append({'cut':cut,'distance':q['flight']['distance'],'P':q['P'],'V':q['V'],'M':q['actualQModel'],
  'linked':{k:meta[k]for k in ('P','V','M')},'priorFrameIsNotAuthorization':True})
screened=[]
for (ordinal,lo),(r,f,a) in fcs.items():
 ok=f['width']>=5.5 and min(f['heightRange'])>=3.6 and all(x['pixels']>=64 and x['uniqueCols']>=12 and x['uniqueRows']>=7 and x['outwardCosine']>=.35 for x in a[:2])
 screened.append({'owner':ordinal,'shape':r['shape'],'span':[lo,lo+6],'widthM':f['width'],'heightRangeM':f['heightRange'],'oldSolid':a,'eligible':ok})
pick=[]
for i in (48,237,262,354,573):
 o=[q for q in screened if q['owner']==i and q['eligible']]
 if o:pick.append(sorted(o,key=lambda q:(-min(x['pixels']for x in q['oldSolid'][:2]),q['span'][0]))[0])
r={'scope':'Prospective wall side derivation from old genuine role plus three exact projection kernels; no per-face native mark or new optics.',
 'originalReceipt':H((old/'receipt.json').read_bytes()),'prelock':H((base/'SCOPE-LOCK.md').read_bytes()),'cuts':cuts,'all':screened,'selected':pick}
print(json.dumps(r,indent=2,allow_nan=False))
