"""Assemble two paired, unretouched native crops, using the projected row bounds in the receipt."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,math,sys
d=Path(sys.argv[1]);out=Path(sys.argv[2]);frames=json.loads((d/'receipt.json').read_text())['frames'];im=Image.new('RGB',(960,578),'#ecefe9');draw=ImageDraw.Draw(im)
def f(n,bold=False):
 try:return ImageFont.truetype('DejaVuSans'+('-Bold.ttf'if bold else'.ttf'),n)
 except OSError:return ImageFont.load_default(size=n)
def label(x,y,msg,n=14,col='#213934',bold=False):draw.text((x,y),msg,font=f(n,bold),fill=col)
draw.rectangle((0,0,960,100),fill='#122b29');draw.rectangle((0,0,8,100),fill='#d7b97b');label(27,17,'EAST POINT   /   KINGS COUNTY',12,'#d6c18b',True);label(26,37,'One measured village roof',32,'#f0f2e9',True)
label(28,113,'NORMAL CHASE VIEW',12,'#4d6660',True);label(244,112,'Original flat cap',16,'#203d36',True);label(595,112,'Measured ridge and joined walls',16,'#203d36',True)
for i,q in enumerate(frames[:2]):
 s=q['score'];l,t,r,b=s['boxes'][1];cx=(l+r)/2;cy=(t+b)/2;w=max(85,r-l+26);h=max(45,b-t+18);box=(int(cx-w/2),int(cy-h/2),int(cx-w/2)+w,int(cy-h/2)+h);y=143+i*187
 draw.rounded_rectangle((12,y,948,y+177),8,fill='#fcfdf8');label(28,y+17,'VIEW 0'+str(i+1),12,'#697f72',True);label(28,y+41,f'{q["travel"]:.1f} m',22,'#15352f',True);label(28,y+72,'from virtual launch',12);label(28,y+105,f'{s["changed"]:,} local pixels',13,'#365d4f',True);label(28,y+128,'No exterior changes',12)
 for j,id in enumerate(['old','new']):
  a=Image.open(d/f'{i}-{id}.png').convert('RGB').crop(box);sw,sh=a.size;factor=min(325/sw,153/sh);a=a.resize((round(sw*factor),round(sh*factor)),Image.Resampling.NEAREST);x=225+j*355;draw.rounded_rectangle((x,y+10,x+338,y+167),4,fill='#d5ddd2');im.paste(a,(x+(338-a.width)//2,y+10+(157-a.height)//2))
draw.line((22,520,938,520),fill='#c3cec2',width=1);label(27,532,'Same camera, lighting and original building material on each pair. Crops enlarged without smoothing.',14);label(27,555,'One footprint in a 222-building tile. Geometry evidence, not a present-day photo reconstruction.',12,'#58716a')
im.save(out,'WEBP',lossless=True,method=6)
