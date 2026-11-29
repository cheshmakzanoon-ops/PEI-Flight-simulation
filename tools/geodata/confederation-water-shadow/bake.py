"""Sun-to-water occlusion from exact bridge triangles. Bake a repeatable source-only coverage layer."""
import gzip,json,math,sys
from pathlib import Path
import numpy as np
from PIL import Image
d=Path(sys.argv[1]);p=json.loads((d/'projected.json').read_text()); W,H,K=8192,256,4
lo=np.floor(np.array(p['ext'][0]))-3; hi=np.ceil(np.array(p['ext'][1]))+3
extent=hi-lo; scale=np.array([W*K,H*K])/extent
hit=np.zeros((H*K,W*K),dtype=bool)
for r in p['rows']:
 a=(np.array(r['polygon'])-lo)*scale
 if len(a)<3 or not np.isfinite(a).all(): continue
 area=sum(x*v-y*u for (x,y),(u,v) in zip(a,np.roll(a,-1,axis=0)))
 if abs(area)<1e-8: continue
 if area<0: a=a[::-1]
 l=np.maximum(np.ceil(a.min(0)-.5).astype(int),0);h=np.minimum(np.floor(a.max(0)-.5).astype(int)+1,[W*K,H*K])
 if np.any(l>=h):continue
 x=(np.arange(l[0],h[0])+.5)[None,:];y=(np.arange(l[1],h[1])+.5)[:,None]
 ok=np.ones((len(y),x.size),dtype=bool)
 for (b,c),(e,f) in zip(a,np.roll(a,-1,axis=0)):
  ok&=((e-b)*(y-c)-(f-c)*(x-b))>=-1.e-10
 hit[l[1]:h[1],l[0]:h[0]]|=ok
pixels=np.rint(hit.reshape(H,K,W,K).mean(axis=(1,3))*255).astype(np.uint8)
assert not np.any(pixels[[0,-1]]) and not np.any(pixels[:,[0,-1]])
(d/'coverage.u8.gz').write_bytes(gzip.compress(pixels.tobytes(),mtime=0))
Image.fromarray(pixels).save(d/'coverage.png')
out={'sun':p['sun'],'seaY':p['sea'],'run':p['run'],'across':p['across'],'lo':lo.tolist(),'span':extent.tolist(),'size':[W,H],'subsamples':K,'texelMetres':(extent/np.array([W,H])).tolist(),'occupiedCells':int(np.count_nonzero(pixels)),'solidCells':int(np.count_nonzero(pixels==255)),'projectedAreaSquareM':float(hit.mean()*extent.prod())}
(d/'metadata.json').write_text(json.dumps(out,indent=2)+'\n')
print(out)
ids=np.flatnonzero((pixels>0)&(pixels<255)); rg=np.random.default_rng(549)
sample=np.concatenate([rg.choice(ids,128,replace=False),rg.choice(np.flatnonzero(pixels==255),128,replace=False),rg.choice(np.flatnonzero(pixels==0),128,replace=False)])
(d/'sample-ids.json').write_text(json.dumps(sample.tolist()))
