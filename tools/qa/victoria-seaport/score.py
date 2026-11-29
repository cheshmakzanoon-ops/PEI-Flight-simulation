"""Rescore genuine source RGBA, sorted-draw identity, work and placement without rerendering."""
import argparse,json,hashlib,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
arg=argparse.ArgumentParser();arg.add_argument('raw',type=Path);arg.add_argument('--plate',type=Path);arg.add_argument('--out',type=Path);opts=arg.parse_args()
d=opts.raw;j=json.loads((d/'receipt.json').read_text());assert not j['errors'] and len(j['poses'])>=2
sheets=[];rows=[];sha=lambda b:hashlib.sha256(b).hexdigest()
for i,r in enumerate(j['poses']):
 info=r['frames'];P=r['pose'];assert P['mode']=='flight' and P['view']=='Chase' and P['site']=='victoria-seaport' and r['live']['vacancy'] and r['live']['interested']=='12-16' and r['base']['mounted']
 assert len({a['queueSHA256']for a in info.values()})==1 and len(info)==5 and all(a['actual']==info['ordinary']['actual']for a in info.values()) and len(info['ordinary']['actual'])==1
 ac=info['ordinary']['actual'][0];assert ac['triangles']==2026 and ac['visible'] and info['ordinary']['calls']-info['stock']['calls']==1 and info['ordinary']['triangles']-info['stock']['triangles']==2026
 rgba={}
 for name in ('stock','ordinary','mask','green','restore'):
  p=d/f'{i}-{name}.png';im=np.array(Image.open(p).convert('RGBA'));rgba[name]=im;assert sha(p.read_bytes())==info[name]['pngSHA256'] and sha(im.tobytes())==info[name]['rgbaSHA256']
 O,S=rgba['ordinary'],rgba['stock'];h,w=O.shape[:2];assert np.array_equal(O,rgba['restore']) and all(np.array_equal(a[:,:,3],S[:,:,3]) for a in rgba.values());assert P['size']==[w,h]
 diff=(O!=S).any(2);mask=(rgba['mask']!=rgba['green']).any(2);y,x=np.indices(diff.shape);hull=np.array(r['hull']);assert hull.shape==(8,3) and np.all(np.isfinite(hull)) and np.min(hull[:,2])>0
 lo=np.floor(hull.min(0)[:2])-2;hi=np.ceil(hull.max(0)[:2])+2;box=(x>=lo[0])&(x<=hi[0])&(y>=lo[1])&(y<=hi[1]);assert not (mask&~box).any() and not (diff&~mask).any()
 yy,xx=np.where(diff);bbox=[int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)]if len(xx)else None;record=dict(pixels=int(diff.sum()),guard=int(mask.sum()),bbox=bbox,altOfEye=P['eye'][1],ground=r['base']['base'],flightSeconds=P['t'],calls=info['ordinary']['calls'],sourceTriangles=ac['triangles'],cropMetered=True)
 assert record['pixels']==r['score']['pixels'] and record['bbox']==r['score']['bbox']
 if i<2:
  assert record['pixels']>450 and bbox and min(bbox[0],w-bbox[2],bbox[1],h-bbox[3])>=3
  # Two complete native views; preserve the third as diagnostics without inventing an unseen base.
  pad=13;rect=(bbox[0]-pad,bbox[1]-pad,bbox[2]+pad,bbox[3]+pad);sheets.append([Image.fromarray(f).convert('RGB').crop(rect)for f in (S,O)])
 rows.append(record)
v=np.array([[r['pose']['x'],r['pose']['z']]for r in j['poses']]);travel=np.sqrt(np.sum((v-v[0])**2,axis=1));assert travel[1]>45 and rows[1]['pixels']>1000
if opts.plate:
 width,height=550,660;bg=(238,235,227);fig=Image.new('RGB',(width,height),bg);draw=ImageDraw.Draw(fig)
 def font(n):return ImageFont.truetype('DejaVuSans.ttf',n)
 draw.text((17,12),'VICTORIA  /  LEARDS FRONT RANGE',font=font(20),fill=(27,45,50));draw.text((17,40),'Ordinary flight  |  matched simulator crops',font=font(14),fill=(65,78,77))
 for i,cell in enumerate(sheets):
  factor=3 if i==0 else 2;Y=103+i*272
  for k,im in enumerate(cell):
   W,H=im.width*factor,im.height*factor;col=30+k*264;left=col+(220-W)//2;top=Y+(210-H)//2
   # contain crop without smoothing or retexturing; the exact crop size is retained in the raw score.
   fig.paste(im.resize((W,H),Image.Resampling.NEAREST),(left,top));draw.text((col,Y-21),'STOCK'if k==0 else 'MUSEUM EXTERIOR',font=font(13),fill=(48,65,66))
  draw.text((24,Y+219),f"{('OPENING'if i==0 else 'PASS')}  /  {rows[i]['pixels']:,} changed native pixels  /  ×{factor} nearest",font=font(13),fill=(65,78,77))
 draw.line((16,626,534,626),fill=(175,178,168));draw.text((17,637),'Geographically registered scenery. Not an aerial photograph.',font=font(13),fill=(57,72,73));fig.save(opts.plate,format='WEBP',lossless=True,method=6)
summary=dict(case='victoria-seaport',poses=rows,travelFromOpeningM=travel.tolist(),scope='Single signed negative AEB location, gallery and upper cap from 2020. No present surveyed grounds or navigation.')
if opts.out:opts.out.write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=1))
