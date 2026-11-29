#!/usr/bin/env python3
"""Same-RAFs stock/candidate art crops and a downsampled native context. No external image sources."""
import argparse,json,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
def build(raw,dest):
 j=json.loads((raw/'receipt.json').read_text());colour={'background':(246,246,239),'text':(33,42,44),'sub':(85,96,96),'accent':(121,67,37),'line':(195,199,189)};W=972;rowH=184;H=97+rowH*3+36;out=Image.new('RGB',(W,H),colour['background']);d=ImageDraw.Draw(out)
 def font(n):
  try:return ImageFont.truetype('DejaVuSans.ttf',n)
  except OSError:return ImageFont.load_default(size=n)
 def txt(p,s,size=16,fill='text'):d.text(p,s,fill=colour[fill],font=font(size),stroke_width=0)
 txt((22,11),'Crossings from the air',28);txt((22,48),'Prince Edward Island  /  original game frames, same camera and sun',14,'sub')
 for x,s in [(22,'FLIGHT CONTEXT'),(348,'ORIGINAL ROAD'),(659,'MAPPED MARKING')]:txt((x,77),s,12,'accent')
 attrs=[('charlottetown-north-roofs','Northern Charlottetown','zebra'),('spinnakers-low','Summerside waterfront','ladder'),('hunter-river-trail','Hunter River','lines')]
 choices=[]
 for i,(site,name,preferred)in enumerate(attrs):
  entries=[q for q in j['captures']if q['pose']['site']==site];assert len(entries)==2
  candidates=[]
  for k,e in enumerate(entries):
   for m in e['proof']['visibleBounds']:
    way,style,x0,y0,x1,y1,hits=m
    if hits>0:
     w,h=e['proof']['dimensions'];uncut=x0>2 and y0>2 and x1<w-2 and y1<h-2
     candidates.append((style==preferred,uncut,int(hits),-k,way,style,x0,y0,x1,y1,e))
  if not candidates:raise ValueError('No actual source paint visible on '+site)
  _,_,hits,ki,way,style,x0,y0,x1,y1,e=max(candidates,key=lambda a:a[:5]);k=-ki;stem=site+'-'+str(k);new=Image.open(raw/(stem+'-native.png')).convert('RGB');stock=Image.open(raw/(stem+'-stock.png')).convert('RGB')
  # Independent projected gate chooses the location. The crop is identical in both images and enlarged by a whole integer.
  cx=(x0+x1)//2;cy=(y0+y1)//2;cw=max(80,min(144,((x1-x0+30)//2)*2));ch=max(38,min(72,((y1-y0+14)//2)*2));l=max(0,min(cx-cw//2,new.width-cw));t=max(0,min(cy-ch//2,new.height-ch));box=(l,t,l+cw,t+ch);zoom=min(4,286//cw,129//ch);zoom=max(1,zoom);y=105+i*rowH
  txt((22,y),name+'  /  '+({'zebra':'bars','ladder':'ladder','lines':'paired lines'}[style]),16,'text')
  mini=new.resize((216,128),Image.Resampling.LANCZOS);out.paste(mini,(22,y+27));mx=216/new.width;my=128/new.height
  d.rectangle((22+l*mx,y+27+t*my,22+(l+cw)*mx,y+27+(t+ch)*my),outline=(255,192,89),width=1)
  for a,image in [(348,stock),(659,new)]:
   z=image.crop(box).resize((cw*zoom,ch*zoom),Image.Resampling.NEAREST);xx=a+(287-z.width)//2;yy=y+26+(129-z.height)//2;out.paste(z,(xx,yy));d.rectangle((xx-1,yy-1,xx+z.width,yy+z.height),outline=colour['line'],width=1)
  txt((22,y+158),f'OSM way {way}   /   {cw} × {ch} source pixels, shown at {zoom}×',12,'sub');d.line((22,y+178,W-22,y+178),fill=colour['line'],width=1)
  choices.append({'site':site,'frame':k,'way':way,'style':style,'box':box,'zoom':zoom,'nativeActualChangedInConservativeBox':hits})
 txt((22,H-29),'Three examples from 22 mapped locations in the simulator. Paint dimensions are illustrative; not for navigation.',13,'sub');out.save(dest,format='WEBP',lossless=True,method=6);return choices
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('native',type=Path);p.add_argument('output',type=Path);a=p.parse_args();print(json.dumps(build(a.native,a.output),indent=1))
