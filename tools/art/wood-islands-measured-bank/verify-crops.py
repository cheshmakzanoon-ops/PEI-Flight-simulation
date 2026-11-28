from pathlib import Path
from PIL import Image
from hashlib import sha256
import json,sys
p=Path(__file__).resolve().parent/'evidence'
source=Path(sys.argv[1]) if len(sys.argv)==2 else None
for row in json.loads((p/'crop-register.json').read_text()):
 image=p/row['file']
 assert sha256(image.read_bytes()).hexdigest()==row['webpSHA256']
 both=Image.open(image).convert('RGB')
 l,t,r,b=row['capturedRectangle'];w=r-l;h=b-t;g=row['gutter'];y=row['header']
 assert both.size==(2*w+g,h+y)
 for k,x,name in [(0,0,'old'),(1,w+g,'dated')]:
  crop=both.crop((x,y,x+w,y+h))
  assert sha256(crop.tobytes()).hexdigest()==row['rawRGBHash'][k]
  if source:
   origin=Image.open(source/(name+'-'+row['view']+'.png')).convert('RGB').crop((l,t,r,b))
   assert origin.tobytes()==crop.tobytes()
print('PASS unresized RGB evidence and archive hashes.')
