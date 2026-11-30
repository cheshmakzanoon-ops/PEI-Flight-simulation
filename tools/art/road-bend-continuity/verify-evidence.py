"""Audit existing detached road bench RGB buffers without any browser."""
import argparse,hashlib,json,math
from pathlib import Path
import numpy as np
from PIL import Image
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def exact_png(p):
 with Image.open(p) as a:
  assert a.size==(960,640) and a.mode=='RGBA' and a.format=='PNG' and getattr(a,'n_frames',1)==1
  return np.array(a)
def footprint(vertices,pixels):
 xy=np.array(vertices); y,x=pixels.T; cents=np.column_stack((x+.5,y+.5))
 # Separation theorem for closed unit pixel vs triangle: both pixel axes and
 # each triangle outward normal. A .05px numerical margin acknowledges F32 projection.
 c=cents>=np.min(xy,axis=0)-.55;d=cents<=np.max(xy,axis=0)+.55
 ok=c.all(axis=1)&d.all(axis=1);e=xy[1:]-xy[0];orient=np.sign(np.linalg.det(e))
 basis=np.roll(xy,-1,axis=0)-xy
 for j,a in enumerate(basis):
  n=orient*np.array([-a[1],a[0]])
  ok&=(cents-xy[j])@n>=-.5*(abs(n[0])+abs(n[1]))-.05*np.linalg.norm(n)
 return ok
def c4(A):
 remain={tuple(t)for t in np.argwhere(A)};peak=0
 while remain:
  todo=[remain.pop()]
  for p,q in todo:
   for s in ((p-1,q),(p+1,q),(p,q-1),(p,q+1)):
    if s in remain:remain.remove(s);todo.append(s)
  peak=max(peak,len(todo))
 return peak
def main():
 a=argparse.ArgumentParser();a.add_argument('raw_replay',type=Path);q=a.parse_args().raw_replay
 s=q/'input.json';lock=json.loads(s.read_text())
 assert lock['scope']=='detached base road shader on synthetic flat grade' and len(lock['dist'])==2
 p=q/'results.json';results=json.loads(p.read_text())
 assert len(results)==8 and { (x['road'],x['point'],x['pose']) for x in results}=={(row,num,pose)for row,num in((23,1),(17130,1),(12905,2),(3764,2))for pose in ('near','pass')}
 obs=[]
 for t in results:
  name=f"{t['road']}-{t['point']}-{t['pose']}"
  a,b=q/(name+'-stock.png'),q/(name+'-bevel.png')
  assert (h(a),h(b))==(t['old'],t['bevel'])
  x,y=map(exact_png,[a,b]);assert np.array_equal(x[:,:,3],y[:,:,3])
  peak=np.abs(x[:,:,:3].astype(np.int16)-y[:,:,:3]).max(2)
  changed=peak>0; strong=peak>12; C4=c4(strong)
  assert int(changed.sum())==t['changed'] and int(strong.sum())==t['strong']and C4==t['connectedStrong']>=4
  pxy=np.argwhere(changed); ok=footprint(t['geometry']['footprint'],pxy)
  extras=pxy[~ok]
  obs.append(dict(town=t['town'],pose=t['pose'],exact8BitChanged=int(changed.sum()),strongConnected=C4,
    outsideConservativePixelIntersection=len(extras),worstOutsideChannelDelta=max((int(peak[y,x])for y,x in extras),default=0)))
 print(json.dumps({'benchInputSHA':h(s),'renderedBenchReceiptSHA':h(p),'optical':obs,
  'claim':'Detached actual WebGL RGB only in fixed stand-in environment. No actual simulator evidence, driving safety, grade, or release. Alpha matches; same-frame duplicate/restore asserted in sealed runner, not separately exported.'},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
