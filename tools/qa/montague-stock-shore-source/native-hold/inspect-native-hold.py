"""Forensic identity checks on a terminal first-cut HOLD, not an optic score."""
from pathlib import Path
import hashlib,json,sys
import numpy as np
r=Path(sys.argv[1]);out=Path(sys.argv[2]);W,H=1080,700
h=lambda b:hashlib.sha256(b).hexdigest()
f=r/'sealed-capture.json';raw=f.read_bytes();x=json.loads(raw)
assert x['state']['phase']=='hold' and len(x['frames'])==0 and len(x['arms'])==13 and x['errors']
rows={}
for e in x['arms']:
 assert e['cut']==0
 p=r/f"0-{e['arm']}.rgba"; b=p.read_bytes()
 assert len(b)==W*H*4 and h(b)==e['rawSHA'];rows[e['arm']]=np.frombuffer(b,dtype=np.uint8).reshape(H,W,4)[::-1]
a=rows['old']
def measure(k):
 b=rows[k];d=b.astype('int16')-a.astype('int16')
 r=np.max(np.abs(d[:,:,:3]),axis=2)
 hit=(r>0)|(d[:,:,3]!=0)
 Y,X=np.where(hit)
 vals,cnt=np.unique(r[r>0],return_counts=True)
 return {'exactWholeRGBA':not np.any(hit),'rgbPixels':int((r>0).sum()),'alphaPixels':int((d[:,:,3]!=0).sum()),
  'largestRGBCode':int(r.max()),'histogramRGBMaximum':dict(zip(vals.astype(int).tolist(),cnt.astype(int).tolist())),
  'topOriginBoundsInclusive':[int(X.min()),int(Y.min()),int(X.max()),int(Y.max())] if len(X) else None}
result={'scope':'Terminal native zero-complete-cut identity forensic; no authenticated live geometry/queue persisted, no sky role, no old pixel capacity/audio/art approval or retry.',
 'receiptSHA256':h(raw),'actualFirstTravel':x['state']['distance'],'actualFirstSeconds':x['state']['time'],
 'deviceTerminal':x['state']['why'],'numCompleteCuts':0,'numRawArms':13,'identityControlComparisons':{k:measure(k)for k in ('neutral','clearA','clearB','restore')}}
out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
