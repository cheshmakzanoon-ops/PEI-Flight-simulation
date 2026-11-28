"""Read archived lossless images and compare a full independent local replay."""
from pathlib import Path
import json,sys,hashlib
from PIL import Image
import numpy as np

def inspect(root):
 d=json.loads((root/'receipt.json').read_text());outputs={}
 assert d['logarithmicDepthBuffer'] and d['ownerDrawsBeforeAndAfter']==1 and d['ownerTriangles']==12
 assert d['selectedSpan']=={'first':12,'end':24}
 for w in d['windows']:
  assert w['pureBelowSeaInExposedNegative']>20 and min(w['protectedPure'].values())>10
  names={f['file']:f['sha256'] for f in w['files']}
  for n,sha in names.items():
   p=root/n;assert hashlib.sha256(p.read_bytes()).hexdigest()==sha
   outputs[n]=np.asarray(Image.open(p))
  v=w['view']['id'];m=outputs[v+'-selected.png']
  rgb1=outputs[v+'-after.webp'];rgb0=outputs[v+'-before.webp']
  df=np.max(np.abs(rgb1.astype(np.int16)-rgb0.astype(np.int16)),axis=2)
  assert not df[m==0].any()
  assert int((m==255).sum())==w['pureSelected']
  assert int((m>0).sum())==w['anySelectedBankAtPositiveY']
  active=w['profiles']['plain']
  assert int(((m==255)&(df>1)).sum())==active['pureSelectedRGBOver1']
  assert active['sameActualResolvedDepth'] and w['profiles']['aerial']['sameActualResolvedDepth']
 return d,outputs
assert 2<=len(sys.argv)<=3
a,f=inspect(Path(sys.argv[1]))
if len(sys.argv)==3:
 b,g=inspect(Path(sys.argv[2]));assert a==b
 assert f.keys()==g.keys()
 for n in f:assert np.array_equal(f[n],g[n]),n
print('PASS: exact visual isolation; resolved depth digest and frame replay when provided')
