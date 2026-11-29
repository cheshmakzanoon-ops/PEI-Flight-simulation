if not __debug__: raise RuntimeError('Run the checks without python -O.')
"""Score exact thirteen-pass joined native capture, including alpha-tested ownership and old landmark depth."""
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
cli=argparse.ArgumentParser()
cli.add_argument('raw',type=Path);cli.add_argument('--plate',type=Path);cli.add_argument('--out',type=Path)
opt=cli.parse_args();raw=opt.raw;report=json.loads((raw/'receipt.json').read_text())
assert not report['errors'] and len(report['poses'])==2
keys={'ordinary','stock','mask','green','museumStockPink','museumStockGreen','museumNewPink','museumNewGreen','boardStockPink','boardStockGreen','boardNewPink','boardNewGreen','restore'}
sha=lambda b:hashlib.sha256(b).hexdigest()
rows=[];crops=[];positions=[]
for i,R in enumerate(report['poses']):
 pose=R['pose'];state=R['scene'];frames=R['frames']
 assert set(frames)==keys and pose['mode']=='flight' and pose['site']=='victoria-seaport' and pose['view']=='Chase'
 assert state['vacant'] and state['base']['mounted'] and state['tree']['mounted'] and state['tree']['clear'] and not state['tree']['broken'] and state['tree']['total']>0
 queues={v['queueSHA'] for v in frames.values()};assert len(queues)==1
 hits=frames['ordinary']['hits'];owners=frames['ordinary']['owns'];assert len(hits)==len(owners)==1 and hits[0][1]==3774 and owners[0][1]==2026
 ref=frames['stock'];data={}
 for n,fr in frames.items():
  assert fr['hits']==hits and fr['owns']==owners and fr['walks']==[['Victoria Seaport Museum · timber approach',420]]
  add=n not in {'stock','museumStockPink','museumStockGreen','boardStockPink','boardStockGreen'}
  assert fr['calls']==ref['calls']+int(add) and fr['triangles']==ref['triangles']+int(add)*3774
  path=raw/f'{i}-{n}.png';a=np.array(Image.open(path).convert('RGBA'));assert sha(path.read_bytes())==fr['png'] and sha(a.tobytes())==fr['rgba'];data[n]=a
 O,S=data['ordinary'],data['stock'];h,w=O.shape[:2];assert pose['size']==[w,h]
 assert np.array_equal(O,data['restore']) and all(np.array_equal(v[:,:,3],S[:,:,3])for v in data.values())
 diff=(O!=S).any(axis=2);cm=(data['mask']!=data['green']).any(axis=2)
 def vec(k):
  return data[k+'Pink'][:,:,:3].astype('int16')-data[k+'Green'][:,:,:3].astype('int16')
 old=vec('museumStock');new=vec('museumNew');om=np.any(old!=0,2);nm=np.any(new!=0,2)
 assert np.array_equal(om,nm),'canopy excluded original museum samples'
 # Changing a background under an antialiased tower edge can change 8-bit rounding.
 # Compare signed per-channel marker differences, not the colour of the edge itself.
 disagreement=int(np.max(np.abs(new-old)));assert disagreement<=2,('tower coverage changed',disagreement)
 opaque=np.min(np.abs(old),axis=2)>=252
 assert opaque.sum()>=250 and not (diff&opaque).any(),'foreground of old solid tower was damaged'
 bo=vec('boardStock');bn=vec('boardNew');oldB=np.any(bo!=0,2);newB=np.any(bn!=0,2);solidB=np.min(np.abs(bo),axis=2)>=252
 assert np.array_equal(oldB,newB) and oldB.sum()>=15 and solidB.any(),'published timber not positively visible'
 bdelta=int(np.max(np.abs(bo-bn)));assert bdelta<=2 and not (solidB&diff).any(),'previous timber interior changed'
 D=np.array(R['corners']);assert D.shape==(8,3) and np.isfinite(D).all() and np.all((D[:,2]>0)&(D[:,2]<1))
 y,x=np.indices(cm.shape);lo=np.floor(D.min(0)[:2])-2;hi=np.ceil(D.max(0)[:2])+2
 box=(x>=lo[0])&(x<=hi[0])&(y>=lo[1])&(y<=hi[1])
 assert not (cm&~box).any() and not (diff&~cm).any()
 Y,X=np.where(diff);assert len(Y)>450
 bbox=[int(X.min()),int(Y.min()),int(X.max()+1),int(Y.max()+1)]
 assert min(bbox[0],bbox[1],w-bbox[2],h-bbox[3])>=3,'clipped genuine grove'
 assert bbox==R['score']['bbox'] and int(diff.sum())==R['score']['px']
 yy,xx=np.where(cm|om|oldB);pad=12;rect=(max(0,int(xx.min())-pad),max(0,int(yy.min())-pad),min(w,int(xx.max())+1+pad),min(h,int(yy.max())+1+pad))
 crops.append([Image.fromarray(b).convert('RGB').crop(rect) for b in (S,O)])
 rows.append(dict(pixels=int(diff.sum()),groveMask=int(cm.sum()),towerMask=int(om.sum()),opaqueTower=int(opaque.sum()),protectedOpaqueChanged=int((diff&opaque).sum()),changedTowerFringe=int((diff&om&~opaque).sum()),maxTowerMarkerDisagreement=disagreement,visibleTimberSamples=int(oldB.sum()),opaqueTimber=int(solidB.sum()),changedTimberInterior=int((diff&solidB).sum()),changedTimberFringe=int((diff&oldB&~solidB).sum()),maxTimberMarkerDisagreement=bdelta,markerExterior=0,prismExterior=0,rgbaRestore=True,alphaEquivalent=True,bbox=bbox,contextCrop=list(rect),liveBaselineTrees=state['tree']['total'],sourceGeometryTriangles=hits[0][1],nAddedDraws=1))
 positions.append([pose['x'],pose['z']])
distance=math.dist(*positions);assert distance>=40 and rows[1]['pixels']>1000
if opt.plate:
 # Keep each pair at exactly the same integer scale; no generated pixels presented as photography.
 factor=2;gutter=18;label=24;bounds=[(a[0].width*factor,a[0].height*factor)for a in crops];col=max(w for w,h in bounds);width=max(650,3*gutter+2*col)
 height=72+sum(h+label+34 for _,h in bounds)+42
 fig=Image.new('RGB',(width,height),(238,237,229));draw=ImageDraw.Draw(fig);font=lambda n:ImageFont.truetype('DejaVuSans.ttf',n)
 draw.text((gutter,14),'VICTORIA  /  A LEAF-ON HARBOUR',font=font(23),fill=(29,49,43))
 draw.text((gutter,45),'Matched views in ordinary flight · original modeled foliage',font=font(14),fill=(65,79,69));y=72
 for i,((cw,ch),pair) in enumerate(zip(bounds,crops)):
  for k,im in enumerate(pair):
   cx=gutter+k*((width-gutter)//2);draw.text((cx,y),'WITHOUT EAST GROVE' if not k else 'WITH EAST GROVE',font=font(13),fill=(52,73,59))
   fig.paste(im.resize((cw,ch),Image.Resampling.NEAREST),(cx,y+label))
  y+=ch+label+5;draw.text((gutter,y),f"#{i+1}   /   {rows[i]['pixels']:,} changed native pixels   /   2× nearest",font=font(13),fill=(75,85,73));y+=29
 draw.line((gutter,y,width-gutter,y),fill=(180,181,166));draw.text((gutter,y+10),'Historical crown envelope; inferred branch and leaf arrangement.',font=font(12),fill=(65,75,65));fig.save(opt.plate,format='WEBP',lossless=True,method=6)
summary={'case':'victoria-east-canopy','poses':rows,'horizontalTravelM':distance}
if opt.out:opt.out.write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=1))
