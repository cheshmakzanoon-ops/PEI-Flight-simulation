"""Archive or independently rescore the small immutable optical proof, without publishing the full province viewport."""
from pathlib import Path
import tempfile,sys,json,hashlib
import numpy as np
from PIL import Image
from score import score,spatial
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def build(raw,packet,out):
 d=load(packet);j=load(raw/'receipt.json');out.mkdir(exist_ok=True,parents=True);keys=list(j['frames'][0]['frames'])
 for i,q in enumerate(j['frames']):
  img=np.asarray(Image.open(raw/f'{i}-real.png').convert('RGBA'));h,w=img.shape[:2];mask=spatial(q,d,(h,w));y,x=np.where(mask)
  # 108×78 context at exact native resolution, centered from geometry only, no artificial colour or sharpening.
  cx=int(np.floor((x.min()+x.max())*.5));cy=int(np.floor((y.min()+y.max())*.5))
  lx=max(0,min(w-108,cx-54));ly=max(0,min(h-78,cy-39));r=np.s_[ly:ly+78,lx:lx+108];cap={'shape':np.array(img.shape,'<u2'),'box':np.array([lx,ly,lx+108,ly+78],'<u2'),'nativeContext':img[r]}
  for k in keys:
   p=raw/f'{i}-{k}.png';a=np.asarray(Image.open(p).convert('RGBA'));assert sha(p.read_bytes())==q['frames'][k]['png'] and sha(a.tobytes())==q['frames'][k]['rgba']
   delta=a^img;idx=np.flatnonzero(delta.any(-1)).astype('<u4');cap[k+'_index']=idx;cap[k+'_xor']=delta.reshape(-1,4)[idx]
   assert not np.any((idx//w<ly)|(idx//w>=ly+78)|(idx%w<lx)|(idx%w>=lx+108))
  np.savez_compressed(out/f'native-{i}.npz',**cap)
 (out/'optical.json').write_text(json.dumps(j,indent=1)+'\n')
def recheck(data,packet):
 j=load(data/'optical.json');d=load(packet);assert len(j['frames'])==2
 with tempfile.TemporaryDirectory() as tmp:
  t=Path(tmp);scores=[]
  for i,q in enumerate(j['frames']):
   qz=np.load(data/f'native-{i}.npz',allow_pickle=False);h,w,k=map(int,qz['shape']);assert(w,h,k)==(1200,760,4);lx,ly,ux,uy=map(int,qz['box'])
   base=np.zeros((h,w,k),'u1');base[:,:,3]=255;base[ly:uy,lx:ux]=qz['nativeContext']
   for n in q['frames']:
    v=base.copy();ids=qz[n+'_index'];delta=qz[n+'_xor'];assert len(np.unique(ids))==len(ids) and (ids< h*w).all() and len(delta)==len(ids);v.reshape(-1,4)[ids]^=delta;Image.fromarray(v).save(t/f'{i}-{n}.png')
   one=score(t,i,q,d);assert one==q['score'];scores.append(one)
  print(json.dumps({'proof':'entire viewport sparse XOR and native crop; original unshipped exterior SHA-256 only','scores':scores},indent=2))
if __name__=='__main__':
 mode,*args=sys.argv[1:];paths=list(map(Path,args));(build if mode=='build' else recheck if mode=='check' else lambda *_:sys.exit('choose build or check'))(*paths)
