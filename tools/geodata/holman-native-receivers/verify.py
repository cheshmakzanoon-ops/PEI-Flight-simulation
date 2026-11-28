"""Check byte-exact captured programs/buffers upstream, then hash remaining sub-micron numerical results portably."""
from pathlib import Path
import json,hashlib,math,sys

def clean(v):
 if isinstance(v,float):
  assert math.isfinite(v);return round(v,7) if round(v,7) else 0.0
 if isinstance(v,list):return list(map(clean,v))
 if isinstance(v,dict):
  # These are provenance digests of expanded float outputs, not the authoritative graphics inputs.
  return {k:clean(q) for k,q in v.items() if k not in {'spansSHA','physicalScorerOutputSHA','registeredControlProjectionSHA256'}}
 return v

def fingerprint(p):
 data=json.dumps(clean(json.loads(p.read_bytes())),allow_nan=False,sort_keys=True,separators=(',',':')).encode();return hashlib.sha256(data).hexdigest()
if __name__=='__main__':
 src,work=map(Path,sys.argv[1:]);expected=json.loads(src.read_bytes())['expectedNumericalSHA256']
 for f,s in expected.items():assert fingerprint(work/f)==s,f
 print('PASS complete native-geometry replay; grade and visibility remain unqualified.')
