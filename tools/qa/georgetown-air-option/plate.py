from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
import json,sys
a,p=map(Path,sys.argv[1:]);q=json.loads((a/'receipt.json').read_text());assert len(q['frames'])==2
W,H=1712,680;im=Image.new('RGB',(W,H),'#11191c');g=ImageDraw.Draw(im)
def F(size,bold=False):
 for d in ['/usr/share/fonts/truetype/dejavu','/usr/share/fonts/dejavu']:
  try:return ImageFont.truetype(d+'/DejaVuSans'+('-Bold'if bold else '')+'.ttf',size)
  except OSError:pass
 return ImageFont.load_default()
def txt(x,y,t,z=17,color='#ced8d6',bold=False):g.text((x,y),t,font=F(z,bold),fill=color)
txt(32,20,'PEI FLIGHT SIM   /   OPTIONAL FLIGHT',15,'#93baab',True);txt(32,48,'Georgetown  ·  Woodland airlight',32,'#f2f4ec',True)
txt(33,98,'Real Chase cameras  /  original linear-light exposure  /  native-size crops  /  no photographic texture replacement',16,'#ccd1cb');g.line((32,137,W-32,137),fill='#394746')
L,R=32,872
for x,n in [(L,'01   ORIGINAL STOCK'),(R,'02   OPT-IN WOODLAND AIRLIGHT')]:txt(x,150,n,16,'#9dc4b7',True)
for i,(x,y) in enumerate([(225,284),(165,293)]):
 f=q['frames'][i];top=183+i*213
 for side,file in [(L,'old'),(R,'next')]:
  v=Image.open(a/f'{i}-{file}.png').convert('RGB');v=v.crop((x,y,x+808,y+154));im.paste(v,(side,top));g.rectangle((side-1,top-1,side+808,top+154),outline='#68716f',width=1)
 txt(L,top+164,f'{f["exactPose"]["time"]:.2f} s   /   untouched aircraft, shoreline and field',15)
 sc=f['scored'];txt(R,top+164,f'{sc["fullyCoveredStrong"]:,} fully covered tree pixels changed >2 levels   /   {sc["exterior"]} outside role',15)
g.line((32,610,W-32,610),fill='#394746');txt(32,625,'Original foliage texture and silhouettes retained. The option matches the game’s own ground airlight on a bounded group of woodland crowns.',16,'#e0e2d8')
txt(32,653,'Real, trusted flight with the Georgetown option; Standard stays unchanged. Not a measurement of weather, tree placement or species.',14,'#93a4a0');im.save(p,format='WEBP',lossless=True,method=6)
