"""Direct unaltered native-pixel crops; nearest-neighbour for the labelled 2× detail."""
from pathlib import Path
import json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
data,out=map(Path,sys.argv[1:]);j=json.loads((data/'optical.json').read_bytes());W,H=1104,580
im=Image.new('RGB',(W,H),'#f7f6ef');d=ImageDraw.Draw(im)
def lab(x,y,s,sz=12,c='#284337',bold=False):
 try:f=ImageFont.truetype('DejaVuSans-Bold.ttf'if bold else'DejaVuSans.ttf',sz)
 except OSError:f=ImageFont.load_default(size=sz)
 d.text((x,y),s,fill=c,font=f)
d.rectangle((0,0,W,94),fill='#17372f');lab(24,13,'PEI FLIGHT SIM   /   COASTAL SETTLEMENTS',13,'#aeccb8',True);lab(23,33,'An ordinary bank brings the Seacow roof into view',30,'#fffdf4',True)
lab(24,75,'Real flight inputs and the normal Chase camera. Same historical gable as the longer-range comparison; no new surface material.',13,'#e3eadd')
for col,title in enumerate(('ORIGINAL GAME GABLE','HISTORICAL ROOF PLANES')):
 x=158+col*465;lab(x,110,title,14,'#233b30',True);lab(x,136,'1:1 native context',12);lab(x+278,136,'2× ridge detail',12)
for i,q in enumerate(j['frames']):
 c=np.load(data/f'pilot-{i}.npz',allow_pickle=False);w=int(c['shape'][1]);x0,y0,x1,y1=map(int,c['box']);old=c['nativeContext'];new=old.copy();v=c['new_index'];new[v//w-y0,v%w-x0]^=c['new_xor']
 top=158+i*155;d.line((23,top-4,W-23,top-4),fill='#b9c6b9');lab(23,top+12,'APPROACH 0'+str(i+1),12,'#566c5c',True);lab(22,top+35,f'{q["pose"]["t"]:.2f} s',23,'#223c31',True)
 lab(23,top+78,f'{q["score"]["changes"]:,} local pixels',12);lab(23,top+98,'change colour',12)
 for col,a in enumerate((old,new)):
  x=158+col*465;y=top+11;o=Image.fromarray(a[:,:,:3]);im.paste(o,(x,y));d.rectangle((x-1,y-1,x+260,y+112),outline='#889b8c')
  detail=o.crop((86,28,174,84)).resize((176,112),Image.Resampling.NEAREST);im.paste(detail,(x+278,y));d.rectangle((x+277,y-1,x+454,y+112),outline='#889b8c')
d.rectangle((0,468,W,H),fill='#e5ebdf');lab(24,480,'WHAT THE COMPARISON CAN SHOW',12,'#546d5a',True)
lab(24,504,'Only one existing pitched roof and its upper wall lines change. The plane, shoreline, building footprint and finishes are unchanged.',14)
lab(24,535,'Detached historical model study, not an installed scenery option. Insets use nearest-neighbour magnification; colours are never enhanced.',12)
im.save(out,format='WEBP',lossless=True,method=6)
