"""Independent older native P/F/E byte and reconstructed wall vertex pin."""
from pathlib import Path
import sys,json,hashlib
import numpy as np
p,r,o=map(Path,sys.argv[1:])
raw=p.read_bytes();e=json.loads(raw);src=r.read_bytes()
x=json.loads(src)['routes']['souris-waterfront-pass']
assert not x['errors'] and not x.get('hold') and set(x['frames'])=={'536','561'}
for frame in x['frames'].values():
 s=frame['old'];assert all(v['sha']==e[v['name']] for v in s['native']['lanes'])
 assert s['world']==e['bodyMatrix'] and frame['ranges']==e['bodyBounds']
 # Compare real Float32 local P; removing/reapplying the large tile translation
 # only changes the serialised double addition, never the actual signed input.
 origin=np.array(e['bodyMatrix'][12:15])
 a=np.asarray(frame['frontWorld']);b=np.asarray(e['orderedWorldPositions'])
 assert a.shape==b.shape==(6,3)
 assert (a-origin).astype('<f4').tobytes()==(b-origin).astype('<f4').tobytes()
 assert float(np.abs(a-b).max())<2e-8
o.write_text(json.dumps({'receiver':'q130331/72 exact ordered 4890:4896',
 'sourceReplaySHA256':e['sourceReplaySHA256'],'bothRealFramesSignedPFEAndWorldPositionsExact':True,
 'pinsSHA256':hashlib.sha256(raw).hexdigest(),'nativeReceiptSHA256':hashlib.sha256(src).hexdigest()},indent=2)+'\n')
print(o.read_text())
