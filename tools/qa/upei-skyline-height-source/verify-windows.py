"""Offline packed-source integrity check; no network or imagery read."""
from hashlib import sha256
from pathlib import Path
from gzip import decompress
import json
import struct
import math

d=Path(__file__).resolve().parent/'windows'
r=json.loads((d/'receipt.json').read_bytes())
a=json.loads((d/'archive.json').read_bytes())
h=lambda b:sha256(b).hexdigest()
assert set(a)==set(r['windows'])=={'100','93'}
assert r['originMetadata']['stockDaltonSourceControl']=='f5cbbe87ca40208610d72d54d9c4d47c543062d3be22ab123420f8acf9391e6e'
for k,p in a.items():
    w=r['windows'][k];packed=(d/p['name']).read_bytes()
    assert h(packed)==p['packedSha256'] and len(packed)==p['packedBytes']
    raw=decompress(packed)
    assert h(raw)==p['rawSha256']==w['pairedSha256'] and len(raw)==p['rawBytes']
    rows,cols=w['shape']
    assert len(raw)==rows*cols*8
    gt=r['originMetadata']['wholeRasterGT'];x0,y0,x1,y1=w['grid']
    assert (y1-y0,x1-x0)==(rows,cols)
    assert w['firstCell']==[gt[0]+x0+.5,gt[3]-y0-.5]
    v=list(x for x, in struct.iter_unpack('<f',raw))
    assert all(math.isfinite(x) for x in v)
    assert min(v)>-100 and max(v)<180
    print('q1200031/'+k,rows,cols,w['cells']['strictInterior'],h(raw))
