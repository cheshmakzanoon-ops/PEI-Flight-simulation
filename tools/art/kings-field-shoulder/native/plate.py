"""Unamplified native PNG comparison; typography only, no rendering or colour grading."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,sys,hashlib
d=Path(sys.argv[1]);out=Path(sys.argv[2]);receipt=json.loads((d/'receipt.json').read_text());assert len(receipt['scopes'])==2
def font(n,bold=False):return ImageFont.truetype('DejaVuSans'+('-Bold'if bold else'')+'.ttf',n)
white='#f2f6f7';sage='#accbb6';pale='#b6c3c8';bg='#17252a';paper=Image.new('RGB',(1088,766),bg);draw=ImageDraw.Draw(paper)
draw.text((26,15),'KINGS COUNTY   /   FIELD SHOULDER',font=font(13,True),fill=sage);draw.text((25,41),'One measured rise across a cultivated field',font=font(29,True),fill=white);draw.text((26,85),'Existing neutral Chase route   •   Native Three.js frames   •   Same colour inputs, lighting, camera and scene',font=font(14),fill=pale)
for j,scope in enumerate(receipt['scopes']):
 imgs=[Image.open(d/f'{j}-{w}.png').convert('RGB')for w in ['old','new']];v=np.array(imgs[0]);w=np.array(imgs[1]);dy,dx=np.nonzero(np.any(v!=w,axis=2));box=[max(0,int(dx.min())-9),max(0,int(dy.min())-11),min(v.shape[1],int(dx.max())+10),min(v.shape[0],int(dy.max())+12)];y=120+j*289;draw.line((25,y-2,1063,y-2),fill='#405158');draw.text((26,y+8),f'{j+1:02}    NEUTRAL CHASE     /     {scope["pose"]["t"]:.2f} s      •      {scope["realTravel"]:.0f} m from departure',font=font(14,True),fill=white)
 for ix,im in enumerate(imgs):
  x=26+ix*526;draw.text((x,y+40),'ORIGINAL GAME SURFACE' if ix==0 else 'HISTORICAL TERRAIN SURFACE',font=font(13,True),fill=sage)
  cap=im.crop(box);scale=min(508/cap.width,156/cap.height);target=(round(cap.width*scale),round(cap.height*scale));cap=cap.resize(target,Image.Resampling.NEAREST);paper.paste(cap,(x,y+67+(156-cap.height)//2));draw.rectangle([x-1,y+66+(156-cap.height)//2,x+cap.width,y+67+(156-cap.height)//2+cap.height],outline='#52686e')
 draw.text((26,y+237),f'{scope["score"]["rgbChanged"]:,} ordinary RGB pixels changed; none outside the signed geometry. Largest channel change: {scope["score"]["maxRGB"]}/255.',font=font(14),fill=pale)
draw.line((25,697,1063,697),fill='#405158');draw.text((26,715),'Detached native comparison; not installed in Standard. NRCan 2020 terrain. Nearest-pixel crops, no contrast gain.',font=font(13),fill=white);paper.save(out,'WEBP',lossless=True,method=6)
print(hashlib.sha256(out.read_bytes()).hexdigest(),out.stat().st_size)
