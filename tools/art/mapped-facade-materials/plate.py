"""No photography or renderer. Compose exact pure CPU swatches with integer nearest enlargement."""
import json,sys
from PIL import Image,ImageDraw,ImageFont
raw=json.load(sys.stdin)
W,H=1274,978
bg='#181d21';ink='#f0ede3';dim='#adb5b6'; colour='#c6b88b'
out=Image.new('RGB',(W,H),bg);d=ImageDraw.Draw(out)
sans='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold=sans.replace('.ttf','-Bold.ttf')
def txt(x,y,line,size=18,fill=ink,heavy=False):
 d.text((x,y),line,font=ImageFont.truetype(bold if heavy else sans,size),fill=fill)
def tile(x,y,w,h):
 d.rounded_rectangle((x,y,x+w,y+h),8,fill='#20272c',outline='#344049',width=1)
txt(36,23,'Building-scale façade families',34,ink,True)
txt(36,73,'Existing measured wall silhouettes   /   original architectural colour and trim studies',17,dim)
txt(37,121,'TYPED SHELL',13,colour,True)
txt(275,121,'ORIGINAL GENERIC WALL',13,colour,True)
txt(769,121,'ADDITIONAL FAMILY TREATMENT',13,colour,True)
labels={
 'house':('House','Selective grouped sash cues'),
 'residential':('Residential','Quiet paint and sparse openings'),
 'row':('Row housing','Paired bays, no new partitions'),
 'apartments':('Apartments','Paired vertical frame hierarchy'),
 'school':('School','Shallow grouped ribbon pattern'),
}
for k,r in enumerate(raw):
 y=151+k*150
 d.line((36,y-7,W-37,y-7),fill='#344049')
 role,note=labels[r['kind']]
 txt(37,y+16,role,20,ink,True)
 txt(37,y+50,f"{r['W']:.1f} m of original wall",14,dim)
 txt(37,y+76,note,13,dim)
 p=r['panels'][1];w,h=p['width'],p['height']
 for x,role in [(259,'old'),(752,'art')]:
  tile(x,y,465,127)
  pixels=[tuple(v[role]) if v else (32,39,44) for v in p['array']]
  im=Image.new('RGB',(w,h));im.putdata(pixels)
  image=im.resize((w*4,h*4),Image.Resampling.NEAREST)
  out.paste(image,(x+(465-image.width)//2,y+(127-image.height)//2))
txt(36,929,'Numeric material footprints: 0.65 m per pixel, displayed at 4× magnification. Not a flight image or facade survey.',15,dim)
out.save(sys.argv[1],optimize=True)
