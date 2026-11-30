"""Non-rescaled mechanical crop of exact native proof; no recolor/synthetic content."""
from pathlib import Path
from PIL import Image, ImageDraw
import hashlib,json,sys
raw,out=map(Path,sys.argv[1:])
out.mkdir(exist_ok=True)
meta=json.loads((raw/'receipt.json').read_bytes())
assert meta['nativeCompleted'] and not meta['errors'] and meta['candidatePlayback']
region=(800,420,1180,590)  # From the old-only pre-look envelope, not changed pixels.
report={'scope':'Same genuine native advancing frame; no perceptual judgment or approved default','crop':region,'frames':[]}
for k in (280,308):
 cut=meta['cuts'][str(k)];assert cut['completed']
 witness=cut['phases']
 p=[witness['original'],witness['finishActive']]
 pictures=[]
 for v in p:
  f=raw/v['file'];assert f.is_file() and not f.is_symlink()
  assert hashlib.sha256(f.read_bytes()).hexdigest()==v['sha256']
  im=Image.open(f).convert('RGBA')
  assert im.size==(1200,760) and hashlib.sha256(im.tobytes()).hexdigest()==v['rgbaSha256']
  pictures.append(im.crop(region))
 row=Image.new('RGBA',(768,194),(17,22,24,255))
 row.paste(pictures[0],(0,24));row.paste(pictures[1],(388,24))
 draw=ImageDraw.Draw(row)
 draw.text((11,6),'Original scenery',fill='white')
 draw.text((399,6),'Experimental finish',fill='white')
 f=out/f'{k}-same-native-1x.png';row.save(f)
 report['frames'].append({'name':f.name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),
  'actualDistance':cut['flight']['distance'],'raw':[v['sha256']for v in p],'pixelScale':1})
with (out/'CONTACT.json').open('x')as f:f.write(json.dumps(report,indent=2)+'\n')
