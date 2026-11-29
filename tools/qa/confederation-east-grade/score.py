"""Independent native scorer and unmodified, lossless simulator-crop contact sheet."""
import argparse,hashlib,json,math
from pathlib import Path
from io import BytesIO
import numpy as np
from PIL import Image,ImageDraw,ImageFont
a=argparse.ArgumentParser();a.add_argument('native',type=Path);a.add_argument('plate',type=Path);A=a.parse_args();d=A.native;r=json.loads((d/'receipt.json').read_text());assert not r['errors'] and len(r['captures'])==3
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(i,k,meta):
 b=(d/f'{i}-{k}.png').read_bytes();im=Image.open(BytesIO(b)).convert('RGBA');u=np.array(im);assert sha(b)==meta['png'] and sha(u.tobytes())==meta['rgba'];return u
score=[];ims=[]
for i,p in enumerate(r['captures']):
 data=p['frames'];w={k:load(i,k,m) for k,m in data.items()};W=load(i,'ordinary',p['actualLiveTick']);old,new=w['stock'],w['native'];O=np.any(w['oldPink']!=w['oldGreen'],axis=2);N=np.any(w['newPink']!=w['newGreen'],axis=2);D=np.max(abs(new[:,:,:3].astype('int16')-old[:,:,:3].astype('int16')),axis=2);mm=np.any(new!=old,axis=2);s=[int(mm.sum()),int((D>2).sum()),int((mm&~(O|N)).sum())]
 assert s[0]>=500 and s[2]==0 and s[0]==p['score']['changed'] and s[1]==p['score']['above2']
 assert all(np.array_equal(new[:,:,3],v[:,:,3])for v in w.values()) and np.array_equal(new,w['restored']);assert len({m['queue']for m in data.values()})==1 and len({(m['calls'],m['triangles'])for m in data.values()})==1 and p['paint']=='pei-bridge-asphalt-v1:continuous-paint-v1'
 if i<2:assert p['kind']=='flight' and p['pose']['mode']=='flight' and p['pose']['view']=='Chase' and np.array_equal(W,new)
 else:assert p['kind']=='oblique'
 ims.append([Image.fromarray(old).convert('RGB'),Image.fromarray(new).convert('RGB')]);score.append(s)
pa,pb=[v['pose'] for v in r['captures'][:2]];travel=math.hypot(pb['x']-pa['x'],pb['z']-pa['z']);assert travel>65
canvas=Image.new('RGB',(876,830),(17,30,37));draw=ImageDraw.Draw(canvas)
def font(n):
 try:return ImageFont.load_default(size=n)
 except TypeError:return ImageFont.load_default()
def text(x,y,t,s=16,c=(221,230,229)):draw.text((x,y),t,font=font(s),fill=c)
text(22,13,'CONFEDERATION BRIDGE',24);text(22,43,'PEI-side approach  /  fixed simulator camera, identical scene and paint',15,(170,194,196))
box=(106,241,938,448)
for k,label,yy in [(0,'01   PREVIOUS VISUAL GRADE',72),(1,'02   2020 SURVEY-INFORMED VISUAL GRADE',312)]:
 text(22,yy,label,14,(208,204,169));canvas.paste(ims[2][k].crop(box),(22,yy+22))
text(22,557,'ORDINARY CHASE  /  one live frame, matched road crops',16)
for k,label,xx in [(0,'Before',22),(1,'After',454)]:
 text(xx,584,label,13,(170,194,196));canvas.paste(ims[0][k].crop((432,430,835,638)),(xx,606))
A.plate.parent.mkdir(exist_ok=True,parents=True);canvas.save(A.plate,format='WEBP',lossless=True,method=6)
print(json.dumps({'changed/above2/outside':score,'travelM':travel,'plateSHA256':sha(A.plate.read_bytes()),'plateBytes':A.plate.stat().st_size}))
