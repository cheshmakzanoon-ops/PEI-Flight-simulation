"""Exact stock-only evidence. No rendering or saved imagery in the study."""
import hashlib,json,sys,struct
from pathlib import Path
import numpy as np
from PIL import Image
def sha(x):return hashlib.sha256(x).hexdigest()
cp,raw=map(Path,sys.argv[1:])
docs=cp/'docs/qa/prince-woodland-depth'
def pin(p,h):
 v=p.read_bytes();assert sha(v)==h,(p,sha(v));return v
n0=pin(docs/'native.json','f6b5faa41bb15a5dacccdecd06fdf9c7af1f6e1a565837c711c34c3a0b60ebfa')
assert n0==(raw/'receipt.json').read_bytes()
i0=json.loads(pin(docs/'independent.json','636267c4e9bfc31cd630bc62784339aaef4513fcff2179dbe823f0581ca5ba99'))
a=json.loads(pin(cp/'tools/qa/prince-woodland-old-roles/approved.json','efbfe0a9529e03e42f0d09878dbcd3f1d799bbdf0c2a38ba37976b1ffdafa0fd'))
pin(docs/'signed-endpoints.npz','1ad582081285687cce20a8dffe74e43f6398f4f487a9631b0a0c95a3ad952688')
q=json.loads(n0);r=a['eligibleActualNativeListedSignedRows']
assert q['begin']=={'id':'start','trusted':True} and q['pass'] and not q['errors'] and i0['passReview']
modes=[]
with np.load(docs/'signed-endpoints.npz',allow_pickle=False) as mask:
 for i,f in enumerate(q['frames']):
  ff=f['native']['old'];assert ff==f['native']['off']==f['native']['restored'] and ff['crown']==ff['shade']==1
  good=[v for v in f['reg'] if v['admitted']]
  assert [v['id'] for v in good]==([2,3,5,6,8,10],[1,4,7,9,12,13])[i] and 11 not in [v['id'] for v in good]
  for j,k in enumerate(f['reg']):
   assert k['id']==j+1 and k['uid']==r[j]['id'] and np.array_equal(np.float32(k['tuple']),np.float32(r[j]['rootAndUnmodifiedH_WFamilyTone']))
  p=raw/f'{i}-old.png';pin(p,ff['png'])
  with Image.open(p) as o: rgba=np.asarray(o.convert('RGBA'))
  assert rgba.shape==(760,1200,4) and (rgba[:,:,3]==255).all() and sha(rgba.tobytes())==ff['RGBA']
  full=np.unpackbits(mask[f'{i}-unionFull'],bitorder='little').reshape(760,1200)!=0
  a,b=mask[f'{i}-code0'],mask[f'{i}-code1']; pure=full&(a!=255)&(b!=255); ids=np.where(pure,a.astype('u2')+b.astype('u2')*8,0)
  assert np.count_nonzero(ids)==(45227,29556)[i] and set(np.unique(ids))=={0}|{v['id'] for v in good}
  for k in ['near','far','aircraft']:
   p8=np.unpackbits(mask[f'{i}-{k}'],bitorder='little').reshape(760,1200)!=0
   assert p8.any() and not (p8&pure).any()
  samples=np.argwhere(ids!=0); data=b''.join(struct.pack('<HHBBBB',int(x),int(y),int(ids[y,x]),*(int(c) for c in rgba[y,x,:3])) for y,x in samples)
  out=Path(f'samples-{i}.bin')
  if out.is_symlink() or out.exists(): assert out.read_bytes()==data
  else: out.write_bytes(data)
  modes.append({'distance':f['distanceM'],'P':f['matrixP'],'V':f['matrixV'],'eye':f['pose'],'sun':f['sun'],'admitted':good,'rows':len(samples),'pointsSHA256':sha(data),
                'nativeOld':{'RGBA':ff['RGBA'],'png':ff['png'],'calls':ff['calls'],'triangles':ff['triangles'],'revision':f['revision'],'original':f['original'],'total':f['total']}})
out=Path('EXACT-BASELINE.json')
info=json.dumps({'scope':'Original true stock registered 13 and two real neutral camera. Historic proof only, no live permission. Art effect is a separate numerical probe.', 'frozen_roster':[{'id':k['id'],'tuple':k['rootAndUnmodifiedH_WFamilyTone']} for k in r], 'wasRole11':False,'views':modes},indent=2)+'\n'
if out.exists() or out.is_symlink(): assert out.read_text()==info
else: out.write_text(info)
