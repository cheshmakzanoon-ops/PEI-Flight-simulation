"""Exact unscaled studio comparison crops, with headings outside the imagery."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np

def main():
 p=argparse.ArgumentParser(description=__doc__)
 for n in ('raw','crops','out'):p.add_argument(n,type=Path)
 a=p.parse_args()
 assert not a.out.exists()
 evidence=json.loads((a.raw/'receipt.json').read_text())
 prelock=json.loads(a.crops.read_text())
 a.out.mkdir()
 out={}
 for cut in ('300','650'):
  x0,y0,x1,y1=prelock[cut]
  assert 0<=x0<x1<=1080 and 0<=y0<y1<=700
  w,h=x1-x0,y1-y0
  floor=24;sep=6
  panel=Image.new('RGB',(3*w+2*sep,h+floor),(21,29,29))
  label=ImageDraw.Draw(panel)
  local=[]
  for j,k,title in ((0,'reference','Neutral studio reference'),(1,'crown','Original 3D crowns'),(2,'finish','Crowns + forest floor')):
   r=evidence['frames'][cut][k];q=a.raw/r['asset'];b=q.read_bytes()
   assert hashlib.sha256(b).hexdigest()==r['pngSHA256']
   im=Image.open(q).convert('RGBA')
   assert hashlib.sha256(np.asarray(im)[::-1].tobytes()).hexdigest()==r['sha']
   src=im.crop((x0,y0,x1,y1)).convert('RGB')
   destx=j*(w+sep)
   panel.paste(src,(destx,floor))
   label.text((destx+5,6),title,fill='#e0eee7',font=ImageFont.load_default())
   local.append(np.array(src,dtype=np.int16))
  score={}
  for n,i,j in (('sculpture',0,1),('receiver_finish',1,2)):
   delta=np.max(np.abs(local[i]-local[j]),axis=2)
   score[n]={'pixels':int(delta.size),'changedRGB':int(np.count_nonzero(delta)),
     'rgbDifferenceAtLeast4':int(np.count_nonzero(delta>=4)),
     'rgbDifferenceAtLeast12':int(np.count_nonzero(delta>=12))}
  file=a.out/f'{cut}-unscaled.png';panel.save(file)
  out[cut]={'scope':'Visual review only: crops, not native old scope or quality threshold',
    'bounds':prelock[cut],'score':score,'plateSHA256':hashlib.sha256(file.read_bytes()).hexdigest()}
 (a.out/'review-plates.json').write_text(json.dumps(out,indent=2)+'\n')
if __name__=='__main__':main()
