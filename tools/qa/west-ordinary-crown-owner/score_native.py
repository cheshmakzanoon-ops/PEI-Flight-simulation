"""Read-only cross-check of the actual original GPU input prefix and V1 art rows."""
from hashlib import sha256
from pathlib import Path
import json,sys,collections,argparse
from PIL import Image
import numpy as np
p=argparse.ArgumentParser(description=__doc__)
for k in ('archive','reference','out'):p.add_argument(k,type=Path)
a=p.parse_args()
j=json.loads((a.archive/'receipt.json').read_bytes())['routes']['west-signed-rise-audit']
ref={r['key']:r['row'][:7] for r in json.loads(a.reference.read_bytes())['roots'] if r['eligible']}
assert len(ref)==191 and not j['errors'] and not j.get('hold')
assert set(j['frames'])=={'300','650'}
body={}
for k,f in j['frames'].items():
 p=a.archive/f['asset'];b=p.read_bytes()
 assert sha256(b).hexdigest()==f['pngSHA256']
 rgba=np.asarray(Image.open(p).convert('RGBA'))
 assert rgba.shape==(700,1080,4) and sha256(rgba[::-1].tobytes()).hexdigest()==f['rawHash']
 o=f['owner'];assert o['args']==[4,6,5123,0,o['total']] and o['total']>=o['original']>0
 expected={'index':12,'position':48,'uv':32,'stem':o['total']*12,'shape':o['total']*16}
 assert {r['name']:r['length'] for r in o['lanes']}==expected and all(len(r['sha'])==64 for r in o['lanes'])
 ids={r['key'] for r in o['registered']}
 assert len(ids)==len(o['registered']) and ids<=ref.keys()
 diffs=collections.Counter()
 for r in o['registered']:
  assert 0<=r['i']<o['original'] and r['row'] in o['inside']
  q=ref[r['key']];v=r['row']
  assert q[0]==v[0] and q[2]==v[2]
  assert [a-b for a,b in zip(v,q)]==r['delta'] and r['exact']==(q==v)
  for i,label in zip((1,3,4,5,6),('stem Y','height','width','family','tone')):
   if v[i]!=q[i]:diffs[label]+=1
 body[k]=dict(distance=f['d'],frameStats=f['stats'],inputRowsInOriginalCrown=o['original'],
   inputRowsInOriginalWithHedges=o['total'],actualRegularRowsInFocus=len(o['inside']),
   candidateRootsLocated=len(ids),rootsMatchingAllSeven=sum(r['exact'] for r in o['registered']),
   differingFields=dict(diffs),missingKeys=sorted(ref.keys()-ids),
   validAsCompleteAllScopeExactRoster=len(ids)==191 and not diffs)
out=dict(
  originalNativeReceiptSHA256=sha256((a.archive/'receipt.json').read_bytes()).hexdigest(),
  cuts=body,
  scope='Exact pre-raster original draw-input presence and byte equality. Not visible-pixel ownership, canopy change, lighting, terrain collision, or approval to mount art.')
a.out.write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out))
