"""Compute exact current roof projection, NOT old visible-pixel roles or fit release."""
from pathlib import Path
from hashlib import sha256
import numpy as np
from PIL import Image
import json,sys
root,out=map(Path,sys.argv[1:]);raw=(root/'receipt.json').read_bytes()
t=json.loads(raw)['routes']['souris-waterfront-pass']
assert not t['errors'] and not t.get('hold') and set(t['frames'])=={'536','561'}
output={}
for name,f in t['frames'].items():
 p=root/f['asset'];assert sha256(p.read_bytes()).hexdigest()==f['pngSHA256']
 raw_=np.asarray(Image.open(p).convert('RGBA'));assert sha256(raw_[::-1].tobytes()).hexdigest()==f['originalFrameHash']
 assert f['native']['args'] in ([4,0,34251],[4,34203,5123,0]) and f['owner']=='q130331/72'
 assert len(f['xyz'])==36 and len(f['rows'])==4 and len({f['xyz'][i] for i in range(1,36,3)})==1
 assert [v['name'] for v in f['native']['lanes']]==(['position','topFlag'] if len(f['native']['args'])==3 else ['index','position','topFlag'])
 mats=[np.array(f[m]).reshape(4,4).T for m in ('P','V','world')]
 x=np.array(f['xyz']).reshape(12,3);h=(mats[0]@mats[1]@mats[2]@np.c_[x,np.ones(len(x))].T).T
 assert np.all(h[:,3]>0)
 c=h[:,:2]/h[:,3,None];screen=np.c_[540*(1+c[:,0]),350*(1-c[:,1])];lo=screen.min(axis=0);hi=screen.max(axis=0)
 assert np.all(lo>=0) and hi[0]<1080 and hi[1]<700
 tris=screen.reshape(4,3,2)
 dif=tris[:,1]-tris[:,0];last=tris[:,2]-tris[:,0];areas=.5*np.abs(dif[:,0]*last[:,1]-dif[:,1]*last[:,0])
 output[name]={'checkpoint':f['d'],'oldFlatWorldRoofM':f['xyz'][1],
  'roofProjectedTriangleAreaNotVisibility':float(areas.sum()),'unclippedOldRoofBoxXY':[float(v) for v in (*lo,*hi)],
  'oldOwnerRows':f['rows'],'fullOriginalNativePrimitiveNoEffect':f['native']['args']}
 data=out.write_text(json.dumps({'scope':'Exact real roof geometry projected using the actual original same-frame Chase matrices; not visible foreground custody or clearance.',
 'receiptSHA256':sha256(raw).hexdigest(),'cuts':output},indent=2)+'\n')
print(json.dumps(output))
