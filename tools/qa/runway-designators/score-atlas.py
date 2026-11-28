from pathlib import Path
import json,sys,hashlib
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image
D=Path(sys.argv[1]);J=json.loads((D/'metadata.json').read_bytes());r=J['r']
old=np.array(Image.open(D/'old-atlas.png').convert('RGBA'));new=np.array(Image.open(D/'new-atlas.png').convert('RGBA'));assert old.shape==new.shape==(2048,384,4)
diff=(old!=new).any(2);outside=diff.copy();rows=[]
for i,strip in enumerate(r):
 for e,lbl in enumerate(strip['ends']):
  ref=np.asarray(Image.open(D/('expected-'+lbl+'.png')).convert('RGB'))[:,:,0];assert ref.shape==(96,128)
  y,x=np.mgrid[0:96,0:128];T=58*2048/strip['length'];ys=T+47-y if e==0 else 2048-T-48+y;xs=i*128+(x if e==0 else 127-x)
  along=(ys+.5 if e==0 else 2048-ys-.5); mask=(x>=25)&(x<103)&(y>=26)&(y<70)&(along>36*2048/strip['length']+1)&(along<110*2048/strip['length']-1);wanted=ref>127;wrong=ref[::-1]>127
  def iou(a,b):return float(np.sum(a&b&mask)/np.sum((a|b)&mask))
  def probe(im):
   a=map_coordinates(im[:,:,0].astype(float),np.array([ys,xs]),order=1,mode='nearest')>127
   # Browser text hinting and noninteger runway centres can move the coverage envelope one
   # device row; score either hypothesis with the SAME fixed one-pixel vertical phase allowance.
   f=lambda q:max(iou(a,np.roll(q,shift,axis=0))for shift in (-1,0,1))
   return {'uprightIoU':f(wanted),'upDownMirrorIoU':f(wrong)}
  a,b=probe(old),probe(new);assert a['uprightIoU']<a['upDownMirrorIoU'] and b['uprightIoU']>b['upDownMirrorIoU'] and a['upDownMirrorIoU']>.9 and b['uprightIoU']>.9,(lbl,a,b)
  cen=T if e==0 else 2048-T;lo=int(np.floor(cen))-24;hi=int(np.ceil(cen))+24;xx=i*128;box=[xx+26,max(0,lo),xx+102,min(2048,hi)];x0,y0,x1,y1=box;xchg=int(diff[y0:y1,x0:x1].sum());outside[y0:y1,x0:x1]=False
  rows.append(dict(strip=strip['id'],end=lbl,previous=a,proposed=b,nativeRGBAChanged=xchg,numberOnlyAtlasBox=box))
assert not outside.any() and diff.sum()==sum(k['nativeRGBAChanged'] for k in rows) and not (old[:,:,3]!=new[:,:,3]).any()
print(json.dumps({'scope':'Actual native CanvasTexture.image in the same browser/profile, 128 x 2048 atlas segment per installed runway. Independent upright reference string from native Canvas font; the terrain shader and approach-frame convention determine orientation, not a source photograph or a surveyed marking. Six threshold crops sampled in physical approach orientation. Binarized IoU on the number field clear of threshold stripes (identical ±1-row raster phase allowance for both candidate orientations).', 'three':J['revision'],'registeredRunways':len(r),'totalNativeAtlasPixels':int(diff.size),'changed':int(diff.sum()),'outsideSixNumberBoxes':int(outside.sum()),'oldRGBA':hashlib.sha256(old.tobytes()).hexdigest(),'newRGBA':hashlib.sha256(new.tobytes()).hexdigest(),'rows':rows},indent=2))
