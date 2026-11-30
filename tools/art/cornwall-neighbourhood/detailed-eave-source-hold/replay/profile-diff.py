"""Compare two independently exact CPU/browser numeric emission profiles; no render."""
import gzip,json,hashlib
from pathlib import Path
import numpy as np
def read(n):return json.loads(Path(n).read_bytes())
A,B=map(read,['EMITTED.json','EMITTED-BROWSER.json'])
assert not A['earlierNativeUVWordEquality'] and B['earlierNativeUVWordEquality']
assert B['exactProfile']['allEarlierNativeLaneDigestsEqual']
def pull(side,_,q):
 raw=gzip.decompress((Path(side)/q['file']).read_bytes())
 assert hashlib.sha256(raw).hexdigest()==q['rawSHA256']and len(raw)==q['bytes']
 return raw
data={}
for group in ['old','candidate']:
 same=[];maxUV=0;u=0;per={}
 for k in A['lanes'][group]:
  q,w=A['lanes'][group][k],B['lanes'][group][k]
  p,z=pull('payload',k,q),pull('payload-browser',k,w)
  if k!='uv':assert p==z,k;same.append(k);continue
  p,z=[np.frombuffer(a,'<f4')for a in [p,z]]
  c=p.view('<u4')!=z.view('<u4');u=int(c.sum());maxUV=float(abs(p.astype('d')-z).max())
  for i,r in enumerate(A['affectedRoles']):
   assert B['affectedRoles'][i][group]['row']==r[group]['row']
   lo,hi=r[group]['row'];per[r['i']]=int(c[lo*2:hi*2].sum())
 data[group]={'otherFiveLanesIdentical':same,'uvDifferentTypedWords':u,'maxAbsUV':maxUV,'ownUVWordChanges':per}
assert A['oldVertexCount']==B['oldVertexCount']==31812 and A['newVertexCount']==B['newVertexCount']==31848
print(json.dumps(data,indent=2))
