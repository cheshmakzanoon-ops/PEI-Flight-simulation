"""Independently check saved pixels and signed support, without a renderer."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image

p=argparse.ArgumentParser()
p.add_argument('folder',type=Path)
a=p.parse_args().folder
receipt=json.loads((a/'receipt.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
assert not receipt['errors']
def rgba(id_,kind,frames):
    path=a/f'{id_}-{kind}.png'
    b=path.read_bytes()
    assert sha(b)==frames[kind]['png'],path
    x=np.asarray(Image.open(path).convert('RGBA'))
    assert sha(x.tobytes())==frames[kind]['rgba'],path
    return x

for i,frame in enumerate(receipt['captures']):
    src,native=(rgba(i,k,frame['frames']) for k in ('stock','native'))
    # Check the raw bits independently of the browser marker count.
    changed=np.any(src!=native,axis=2)
    assert np.array_equal(src[:,:,3],native[:,:,3])
    assert not np.any(native[:,:,:3]>src[:,:,:3]),'occluding direct light cannot brighten a pixel'
    assert changed.sum()==frame['score']['rgbChanged']>0
    def support(name):
        obj=frame['support'][name]
        raw=gzip.decompress((a/obj['asset']).read_bytes())
        assert sha(raw)==obj['bytesSHA256'] and obj['bitOrder']=='little'
        return np.unpackbits(np.frombuffer(raw,dtype=np.uint8),bitorder='little',count=int(np.prod(obj['shape']))).reshape(obj['shape']).astype(bool)
    assert not np.any(changed&~support('originalOcean'))
    assert not np.any(changed&~support('shadow'))
    if 'coplanar' in frame['support']:
        covered=support('coplanar')
        base,art=(rgba(i,k,frame['frames']) for k in ('occludedStock','occluded'))
        effect=native.astype(np.int16)-src.astype(np.int16)
        later=art.astype(np.int16)-base.astype(np.int16)
        assert np.count_nonzero(covered&changed)>0 and not np.any(later[covered])
        assert np.array_equal(effect[~covered],later[~covered])
    print(frame['kind'],int(changed.sum()),'contained, alpha exact, visually darker only')
