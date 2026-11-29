"""Decode actual pure MSAA old crown roles, not offered art or default behavior."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image
from scipy.ndimage import binary_dilation
import numpy as np
P,W,H=Path,1080,700
CODES={'unionA','unionB','i0A','i0B','i1A','i1B','i2A','i2B','neutral','restore','nativeOld'}
def sha(r):return hashlib.sha256(r).hexdigest()
def norm(x):return x/np.linalg.norm(x)
def ramp(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def photo(root,arm):
 p=root/arm['asset'];assert sha(p.read_bytes())==arm['pngSHA256']
 a=np.asarray(Image.open(p).convert('RGBA'))
 assert a.shape==(700,1080,4) and sha(a[::-1].tobytes())==arm['hash'] and np.all(a[:,:,3]==255)
 return a[:,:,:3]
def physical_support(c,f):
 x,y,z,h,w,*_=c
 eye=np.array(f['eye'],dtype=float);stem=np.array([x,y,z],dtype=float)
 ray=norm(eye-(stem+[0,h*.5,0.]));right=norm([ray[2]+.00001,0.,-ray[0]])
 up=norm(np.cross(ray,right));t=ramp(.19,.8,ray[1]);portrait=h*1.04*(1-t)+w*t
 centre=stem+[0,h*(.47*(1-t)+.65*t),0]
 B=np.array(f['cardPositions']).reshape(4,3)
 ps=np.array([centre+x*w*right+y*portrait*up for x,y,_ in B])
 P0,V0=[np.array(f[k]).reshape(4,4).T for k in ('P','V')]
 p=(P0@V0@np.c_[ps,np.ones(4)].T).T
 if np.any(p[:,3]<=0):
  raise ValueError('Signed foliage card behind authorized camera; no projection assertion.')
 uv=p[:,:2]/p[:,3,None];projected=np.c_[540*(1+uv[:,0]),350*(1-uv[:,1])]
 return projected
def rectangle_union(projected,cardidx):
 result=np.zeros((H,W),dtype=bool)
 for idx in np.array(cardidx).reshape(-1,3):
  pts=projected[idx];y=np.roll(pts,-1,axis=0);area2=np.sum(pts[:,0]*y[:,1]-pts[:,1]*y[:,0])
  if abs(area2)<1e-8:continue
  lo=np.maximum([0,0],np.floor(pts.min(axis=0)-1).astype(int));hi=np.minimum([W-1,H-1],np.ceil(pts.max(axis=0)).astype(int))
  if np.any(lo>hi):continue
  px,py=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5)
  left=np.c_[-(y-pts)[:,1],(y-pts)[:,0]]*np.sign(area2)
  edge=np.sum(pts*left,axis=1) - .5*np.sum(np.abs(left),axis=1)-1e-8
  inside=np.ones(px.shape,dtype=bool)
  for a,b in zip(left,edge):inside&=px*a[0]+py*a[1]>=b
  inside&=(px+.5>=pts[:,0].min())&(px-.5<=pts[:,0].max())&(py+.5>=pts[:,1].min())&(py-.5<=pts[:,1].max())
  result[lo[1]:hi[1]+1,lo[0]:hi[0]+1]|=inside
 return result
def main():
 p=argparse.ArgumentParser()
 p.add_argument('root',type=P);p.add_argument('out',type=P);a=p.parse_args()
 raw=(a.root/'receipt.json').read_bytes()
 registry=Path(__file__).with_name('west-original-crown-roots.ts')
 line=registry.read_text().splitlines()[0]
 roots=json.loads(line.removeprefix('export const ROOTS=').removesuffix(' as const;'))
 assert len(roots)==191 and len({r['key'] for r in roots})==191
 data=json.loads(raw)['routes']['west-signed-rise-audit']
 assert not data['errors'] and not data.get('hold') and set(data['frames'])=={'300','650'}
 cases={}
 for cut,f in data['frames'].items():
  base=photo(a.root,f['old']);src=f['arms'];assert set(src)==CODES
  arms={n:photo(a.root,z) for n,z in src.items()}
  strictNeutral=bool(np.array_equal(base,arms['neutral']));strictRestore=bool(np.array_equal(base,arms['restore']))
  assert np.array_equal(base,arms['nativeOld']) and all(f[k]==f['old'][k] for k in ('P','V','eye','queue'))
  old=f['old']['owner']; lanes={a['name']:a['sha'] for a in old['lanes']}
  known={s['key']:s for s in old['registered']};assert len(known)==191
  assert sha(np.asarray(f['cardPositions'],dtype='<f4').tobytes())==lanes['position']
  assert sha(np.asarray(f['cardIndices'],dtype='<u2').tobytes())==lanes['index']
  for k,v in src.items():
   m=v['nativeFirst'];same=k in ('nativeOld','restore')
   assert m['args']==old['args'] and m['keptNativeBuffers'] and m['atlas']
   mode=-2 if same else -1 if k=='neutral' else 3 if k.startswith('union') else int(k[1])
   assert m['mode']==mode and m['opposition']==int(k.endswith('B'))
   public={q[0]:q[2] for q in m['attrs'] if q[0]!='gl_InstanceID'}
   internal=[q for q in m['attrs'] if q[0]=='gl_InstanceID']
   assert public=={'position':35665,'stem':35665,'uv':35664,'shape':35666}
   assert internal==([] if same else [['gl_InstanceID',1,5124,-1]])
   assert m['which']==('old' if same else 'marked') and m['exactNativeOwnerLut']!=same
  assert all(f['old']['stats']==v['stats'] for v in src.values())
  assert len(f['physical'])==191 and {z['id'] for z in f['physical']}==set(range(1,192))
  order=np.zeros(((f['old']['owner']['total']+2047)//2048)*2048,dtype='u1')
  for z in f['physical']:
   w=roots[z['id']-1];prior=known[w['key']]
   assert prior['exact'] and 0<=z['slot']==prior['i']<old['original'] and z['row']==prior['row']==w['words']
   assert order[z['slot']]==0;order[z['slot']]=z['id']
  assert sha(order.tobytes())==f['exactLocalOwnerLutSHA256']
  ua=np.all(arms['unionA']==[255,0,255],axis=2);ub=np.all(arms['unionB']==[0,255,0],axis=2)
  pure=ua&ub
  code=np.zeros((H,W),dtype='i2')
  for i in range(3):
   b,d=(arms[f'i{i}A'],arms[f'i{i}B'])
   pure&=np.all(((b==0)|(b==255))&((d==0)|(d==255))&(b.astype('u2')+d.astype('u2')==255),axis=-1)
   code|=np.sum((b==255)*np.array([1,2,4]),axis=-1).astype('i2')<<(i*3)
  visible=sorted(set(code[pure].tolist()))
  assert set(visible)<=set(range(1,192))
  hull=np.zeros((H,W),bool);narrow=0;strictPhysical=0;counts={}
  for z in f['physical']:
   ones=pure&(code==z['id'])
   q=rectangle_union(physical_support(z['row'],f),f['cardIndices'])
   hull|=q;protected=binary_dilation(q,structure=np.ones((3,3),dtype=bool))
   strictPhysical+=int((ones&~q).sum())
   narrow+=int((ones&~protected).sum())
   if ones.any():counts[str(z['id'])]=int((ones&q).sum())
  outer=binary_dilation(hull,structure=np.ones((3,3),dtype=bool))
  max_unowned=max(int(np.count_nonzero(np.any(arms[x]!=base,axis=2)&~outer)) for x in arms if x not in ('neutral','restore'))
  cases[cut]={'d':f['old']['d'],'nativeStats':f['old']['stats'],'purePixels':int(pure.sum()),'pureDistinctRoles':len(visible),
    'rolesAtLeast40Pure':sum(n>=40 for n in counts.values()),'counts':counts,'exactNeutral':strictNeutral,'exactRestore':strictRestore,
    'closedIndividualExteriorNoPad':strictPhysical,'closedIndividualExteriorPlusOne':narrow,'closedAllExteriorPlusOne':max_unowned}
 passes=all(x['exactNeutral'] and x['exactRestore'] and not x['closedIndividualExteriorNoPad'] and not x['closedAllExteriorPlusOne'] and x['rolesAtLeast40Pure']>=10 for x in cases.values())
 result={'receiptSHA256':sha(raw),'scope':'Stock native role evidence only; per-owner counts require independent unpadded closed support; +1 counts are separately reported for global edge sanity.',
   'eligibleForNextStudyDiscussion':passes,'cuts':cases}
 a.out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
 return 0 if passes else 2
if __name__=='__main__':raise SystemExit(main())
