"""Unamplified native RGB/WebP. Both sides of each row share the same actual camera and crop."""
import sys,json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
D,OUT=map(Path,sys.argv[1:]);receipt=json.loads((D/'optical.json').read_bytes())
def font(sz,b=False):
 name='DejaVuSans-Bold.ttf'if b else'DejaVuSans.ttf'
 try:return ImageFont.truetype(name,sz)
 except OSError:return ImageFont.load_default(size=sz)
im=Image.new('RGB',(968,554),'#f5f4ee');d=ImageDraw.Draw(im)
def label(xy,text,s,col,b=False):d.text(xy,text,font=font(s,b),fill=col,stroke_width=0)
ink='#19312e';muted='#4e665d';d.rectangle((0,0,968,88),fill='#173631')
label((23,12),'PEI FLIGHT SIM  /  COASTAL SETTLEMENTS',12,'#a8ccb4',True)
label((22,31),'Seacow Head: reading the roof ridge',30,'#fffef4',True)
label((24,70),'Two genuine moving Chase views. Detached model comparison, not an installed scenery change.',13,'#e0e6d8')
for col,txt in enumerate(['ORIGINAL VIRTUAL GABLE','HISTORICAL SURVEY PLANES']):
 x=164+col*393;label((x,101),txt,13,ink,True);label((x,125),'1:1 context',11,muted);label((x+137,125),'4× native detail',11,muted)
for i,q in enumerate(receipt['frames']):
 cap=np.load(D/f'native-{i}.npz');h,w,_=cap['shape'];box=cap['box'];old=cap['nativeContext'];new=old.copy();xp=cap['new_index'];xx=xp%w-box[0];yy=xp//w-box[1];new[yy,xx]^=cap['new_xor'];top=150+i*155
 d.line((22,top-6,946,top-6),fill='#b6c3b5');label((22,top+13),f"VIEW 0{i+1}",12,muted,True);label((21,top+34),f"{q['pose']['t']:.2f} s",21,ink,True);label((22,top+69),f"{q['score']['changes']} pixels",13,ink);label((22,top+91),'changed locally',12,muted)
 for col,a in enumerate([old,new]):
  x=164+col*393;a=Image.fromarray(a[:,:,:3]);im.paste(a,(x,top+26));d.rectangle((x-1,top+25,x+108,top+104),outline='#849489')
  cc=a.crop((28,23,80,55)).resize((208,128),Image.Resampling.NEAREST);im.paste(cc,(x+137,top+2));d.rectangle((x+136,top+1,x+345,top+130),outline='#849489')
d.rectangle((0,465,968,554),fill='#e6eadf')
label((24,477),'WHAT CHANGED',12,muted,True);label((24,498),'The ridge shifts about 1.65–1.80 m at its ends. The original footprint, walls’ feet and roof colour stay put.',15,ink)
label((24,526),'No eye-level texture claim. Same-frame crops; nearest-neighbour detail only. No contrast adjustment or generated imagery.',12,muted)
im.save(OUT,'WEBP',lossless=True,method=6)
