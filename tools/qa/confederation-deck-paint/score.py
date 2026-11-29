"""Independent scoped replay of actual sorted WebGL2 frames; no reference photography."""
from pathlib import Path
import json,hashlib,math,argparse
import numpy as np
from PIL import Image,ImageDraw,ImageFont
arg=argparse.ArgumentParser();arg.add_argument('raw',type=Path);arg.add_argument('--plate',type=Path);arg.add_argument('--out',type=Path);o=arg.parse_args()
if not __debug__:raise RuntimeError('Use Python with assertions enabled.')
records=json.loads((o.raw/'receipt.json').read_text());assert not records['errors'] and len(records['captures'])==4
keys={'native','stock','new','oldPink','oldGreen','newPink','newGreen','restore'};sha=lambda b:hashlib.sha256(b).hexdigest()
rows=[];pictures=[];eye=[];positions=[];tiers=['flight','flight','close','shift']
for i,r in enumerate(records['captures']):
 assert r['kind']==tiers[i] and r['pose']['site']=='bridge' and r['pose']['mode']=='flight' and r['pose']['view']=='Chase' and r['pose']['mainland']
 fr=r['frames'];assert set(fr)==keys and len({x['protected']for x in fr.values()})==1 and len({fr[k]['queue']for k in keys-{'native','restore'}})==1
 assert fr['native']['queue']==fr['restore']['queue'] and fr['native']['queue']!=fr['stock']['queue']
 imgs={};stock=fr['stock'];hitRef=stock['hit'];assert sorted(hitRef)==[['dash',1360],['deck',1308]]
 for k in keys:
  f=fr[k];old=k in {'stock','oldGreen','oldPink'}
  assert f['calls']==stock['calls']-int(not old) and f['triangles']==stock['triangles']-1360*int(not old)
  assert f['hit']==([['deck',1308]]if k in {'native','restore'}else hitRef)
  p=o.raw/f'{i}-{k}.png';z=np.array(Image.open(p).convert('RGBA'));assert sha(p.read_bytes())==f['png'] and sha(z.tobytes())==f['rgba'];imgs[k]=z
 O,S=imgs['new'],imgs['stock'];assert np.array_equal(O,imgs['native']) and np.array_equal(O,imgs['restore']) and all(np.array_equal(im[:,:,3],S[:,:,3])for im in imgs.values())
 assert O.shape[1]==r['actual']['w'] and O.shape[0]==r['actual']['h']
 D=np.abs(O.astype('int16')-S.astype('int16')).max(2);old=(imgs['oldPink']!=imgs['oldGreen']).any(2);m=(imgs['newPink']!=imgs['newGreen']).any(2);red=imgs['newPink'][:,:,0].astype('int16')-imgs['newGreen'][:,:,0]
 assert not ((D!=0)&~(old|m)).any();assert sum((~m&old).flat)>0 or i<2
 y,x=np.where(D);rec=dict(kind=r['kind'],pixels=len(y),overTwoCodes=int((D>2).sum()),newSupport=int(m.sum()),centreSupport=int((m&(red>0)).sum()),edgeSupport=int((m&(red<0)).sum()),legacySupport=int(old.sum()),outside=0,otherOwnersExact=True,fullRestore=True,alphaEqual=True,fewerDraws=1,fewerTriangles=1360,box=[int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)],flightTime=r['pose']['t'])
 assert rec['pixels']==r['score']['nativePx'] and rec['newSupport']==r['score']['newPaint'] and rec['centreSupport']>100 and rec['edgeSupport']>100 and rec['overTwoCodes']>500
 rows.append(rec);eye.append(r['actual']['position']);positions.append([r['pose']['x'],r['pose']['z']])
 if i in (0,2):
  # Identical crop and scale within each pair. The first is a real freely moving
  # departure; the second is an explicitly supplementary seated inspection.
  box=(350,280,850,626)if i==0 else(160,273,967,640);pairs=[]
  for im in (S,O):
   cut=Image.fromarray(im).convert('RGB').crop(box);pairs.append(cut.resize((408,round(cut.height*408/cut.width)),Image.Resampling.LANCZOS))
  pictures.append(pairs);rec['plateCrop']=list(box)
horizontal=math.dist(positions[0],positions[1]);nudge=math.dist(eye[2],eye[3]);assert horizontal>55 and .025<nudge<.03 and rows[2]['pixels']>6000
result={'ordinaryHorizontalTravelM':horizontal,'supplementaryCameraNudgeM':nudge,'evidence':rows,'limits':'The two extra camera poses are fixed inspection, not piloting. Pixel counts are capture evidence, not frame time or motion guarantees.'}
if o.plate:
 width=866;ys=[106,106+pictures[0][0].height+66];height=ys[1]+pictures[1][0].height+54;fig=Image.new('RGB',(width,height),(238,236,226));dr=ImageDraw.Draw(fig);font=lambda n:ImageFont.truetype('DejaVuSans.ttf',n);ink=(30,45,50);dim=(76,84,79)
 dr.text((16,13),'CONFEDERATION BRIDGE  /  ROAD MARKINGS',font=font(24),fill=ink);dr.text((17,50),'Matched simulator captures · ordinary departure and fixed close inspection',font=font(14),fill=dim)
 for i,pair in enumerate(pictures):
  top=ys[i];idx=(0,2)[i];label=('ORDINARY BORDEN FLIGHT','FIXED DECK-LEVEL INSPECTION')[i]
  for k,im in enumerate(pair):
   x=(17,441)[k];dr.text((x,top-21),'OLDER DASH'if k==0 else 'CENTRE + SHOULDER STRIPES',font=font(13),fill=ink);fig.paste(im,(x,top))
  dr.text((17,top+pair[0].height+9),f"{label}   /   {rows[idx]['pixels']:,} changed native pixels",font=font(13),fill=dim)
 fig.save(o.plate,format='WEBP',lossless=True,method=6)
if o.out:o.out.write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=1))
