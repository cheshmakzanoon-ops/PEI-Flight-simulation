"""Lossless accepted-pose visibility evidence. Ship replayable signed pixel changes, no tower-sized full frames."""
import hashlib,json,sys,tempfile
from pathlib import Path
from PIL import Image
import numpy as np
from score import score,spatial
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def build(raw,packet,out):
 j=read(raw/'receipt.json');d=read(packet);assert len(j['frames'])==2;out.mkdir(parents=True,exist_ok=True)
 for i,q in enumerate(j['frames']):
  old=np.asarray(Image.open(raw/f'{i}-real.png').convert('RGBA'));h,w,c=old.shape; assert(h,w,c)==(760,1200,4)
  yy,xx=np.where(spatial(q,d,(h,w)));cx=int((xx.min()+xx.max())//2);cy=int((yy.min()+yy.max())//2)
  # Constant artistic 260×112 context, centered mechanically on actual signed envelope; no shift for lighting.
  x=int(np.clip(cx-130,0,w-260));y=int(np.clip(cy-56,0,h-112));ctx=[x,y,x+260,y+112]
  assert x<=xx.min() and xx.max()<x+260 and y<=yy.min() and yy.max()<y+112
  r={'shape':np.array(old.shape,'<u2'),'box':np.array(ctx,'<u2'),'nativeContext':old[y:y+112,x:x+260]}
  for k in q['frames']:
   p=raw/f'{i}-{k}.png';a=np.asarray(Image.open(p).convert('RGBA'));f=q['frames'][k];assert sha(p.read_bytes())==f['png'] and sha(a.tobytes())==f['rgba']
   e=a^old;v=np.flatnonzero(e.any(-1)).astype('<u4');assert ((v//w>=y)&(v//w<y+112)&(v%w>=x)&(v%w<x+260)).all()
   r[k+'_index']=v;r[k+'_xor']=e.reshape(-1,4)[v]
  np.savez_compressed(out/f'pilot-{i}.npz',**r)
 (out/'optical.json').write_text(json.dumps(j,indent=1)+'\n')
def check(data,packet):
 j=read(data/'optical.json');d=read(packet);assert len(j['frames'])==2
 with tempfile.TemporaryDirectory() as td:
  raw=Path(td)
  for i,q in enumerate(j['frames']):
   z=np.load(data/f'pilot-{i}.npz',allow_pickle=False);h,w,c=map(int,z['shape']);assert (h,w,c)==(760,1200,4);x0,y0,x1,y1=map(int,z['box']);assert x1-x0==260 and y1-y0==112
   old=np.zeros((h,w,c),np.uint8);old[:,:,3]=255;old[y0:y1,x0:x1]=z['nativeContext']
   for k in q['frames']:
    a=old.copy();v=z[k+'_index'];e=z[k+'_xor'];assert len(v)==len(np.unique(v))==len(e) and np.all(v<h*w);a.reshape(-1,4)[v]^=e;Image.fromarray(a).save(raw/f'{i}-{k}.png')
   s=score(raw,i,q,d);assert s==q['score'];print(f'{i}: {s["changes"]} real RGB, {s["signedRoofRealStrong"]} signed strong roof, {s["trueChangesOutsideClosedTriangles"]} exterior')
if __name__=='__main__':
 mode,*args=sys.argv[1:];(build if mode=='build' else check if mode=='check' else sys.exit('build/check'))(*map(Path,args))
