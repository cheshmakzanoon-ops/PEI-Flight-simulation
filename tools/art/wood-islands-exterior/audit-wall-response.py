"""Audit the detached cladding response against a same-plan previous studio renderer."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

a=argparse.ArgumentParser(description=__doc__)
a.add_argument('previous',type=Path,help='fresh previous studio capture, before the wall material change')
a.add_argument('current',type=Path,help='fresh current studio capture; includes native wall role')
p=a.parse_args()

def z(folder,name,mode):
    return np.asarray(Image.open(folder/name).convert(mode))

r,s=(json.loads((x/'receipt.json').read_text()) for x in (p.previous,p.current))
for k in ('actualSubmissionDigests','planSHA','modelTriangles','modelDraws','artTextureCount','frame','sampleCount'):
    if r[k]!=s[k]:
        raise ValueError('unmatched studio receipts: '+k)

def sha(b):
    return hashlib.sha256(b).hexdigest()

reviews=[]
for row in s['views']:
    name=row['image'].split('.')[0]; subject=name+'-role.png'
    old,now=(z(d,row['image'],'RGB')for d in (p.previous,p.current))
    if not np.array_equal(z(p.previous,subject,'L'),z(p.current,subject,'L')):
        raise ValueError(name+' changed native subject coverage')
    marked=z(p.current,name+'-wall-role.png','L')
    if old.shape!=(760,1200,3) or now.shape!=old.shape or not np.count_nonzero(marked==255):
        raise ValueError(name+' does not contain useful native evidence')
    delta=now.astype(float)-old
    changed=np.any(delta!=0,axis=2)
    if (changed&(marked==0)).any():
        raise ValueError(name+' changed RGB outside the wall role')
    d=np.abs(delta[marked==255]@np.array([.2126,.7152,.0722]))
    q=np.quantile(d,[.50,.90])
    if name.endswith('-1x') and q[1]>2:
        raise ValueError(name+' overly bright distant wall modulation')
    if name.endswith('-structure') and not (3<=q[1]<=13):
        raise ValueError(name+' close material response absent or abrupt')
    reviews.append({'view':name,'changedRGBOnlyInWallRole':int(changed.sum()),
                    'fullWallPixels':int((marked==255).sum()),'absDisplayLumaCodesP50P90':q.tolist(),
                    'decodedWallRoleSha256':sha(marked.tobytes()),
                    'originalDecodedRGBSha256':sha(old.tobytes()),'authoredDecodedRGBSha256':sha(now.tobytes())})
print(json.dumps({'scope':'Same original detached authored model, isolation not an in-game lighting or survey claim.',
                 'geometryAndNativeSubjectCoverageExact':True,'views':reviews},indent=2))
