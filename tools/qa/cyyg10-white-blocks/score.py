#!/usr/bin/env python3
"""Verify every raw native PNG and independent world/renderer bounds; optionally build the source-only screenshot plate."""
import argparse,hashlib,json,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
p=argparse.ArgumentParser();p.add_argument('raw',type=Path);p.add_argument('--receipt',type=Path);p.add_argument('--plate',type=Path);a=p.parse_args();d=a.raw;r=json.loads((a.receipt or(d/'native.json')).read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
assert r['errors']==[] and len(r['captures'])==2 and r['travel']>48 and r['atlas']['byRow']==[0,0,0] and r['atlas']['changed']==0 and r['atlas']['old']==r['atlas']['modern']
assert r['failedPrototypeCamera']['tenChanged']==0 and r['failedPrototypeCamera']['outsideRegistered']==0 and r['failedPrototypeCamera']['baseline'] and r['reciprocal28']['changed']==0 and r['reciprocal28']['alpha']
pairs=[];counts=[]
for i,frame in enumerate(r['captures']):
 files=frame['files'];im={}
 for k,props in files.items():
  f=d/f'{i}-{k}.png';assert sha(f.read_bytes())==props['png'];im[k]=np.array(Image.open(f).convert('RGBA'));assert sha(im[k].tobytes())==props['rgba']
 assert all(np.array_equal(im['source'][:,:,3],v[:,:,3])for v in im.values());assert np.array_equal(im['ordinary'],im['source']) and np.array_equal(im['restored'],im['source'])
 delta=np.max(abs(im['source'][:,:,:3].astype('i2')-im['old'][:,:,:3].astype('i2')),axis=2);diff=delta>0;guard=(im['markA'][:,:,:3]!=im['markB'][:,:,:3]).any(2);B=np.zeros_like(diff);height,width=B.shape
 for row in frame['projected']:
  xyz=np.array(row);assert np.all((xyz[:,2]>-1)&(xyz[:,2]<1));x0,y0=np.floor(xyz[:,:2].min(0)-2).astype(int);x1,y1=np.ceil(xyz[:,:2].max(0)+2).astype(int)+1;B[max(0,y0):min(y1,height),max(0,x0):min(x1,width)]=True
 assert not (diff&~guard).any() and not ((guard|diff)&~B).any()
 assert len({(v['calls'],v['triangles'],v['queueSha256'],v['terrainCalls'])for k,v in files.items()if k!='ordinary'})==1 and files['old']['terrainCalls']>0
 sc=frame['score'];assert (int(diff.sum()),int((delta>2).sum()),int(guard.sum()))==(sc['changed'],sc['gt2'],sc['indicator']) and sc['changed']>=15
 pose=frame['pose'];assert pose['status']=='rolling' and pose['mode']=='flight' and pose['view']=='Chase' and pose['use'] and pose['site']=='cyyg10-crosswind-roll' and pose['speed']>0
 yy,xx=np.where(guard);cx=(xx.max()+xx.min()+1)/2;cy=(yy.max()+yy.min()+1)/2;w=max(180,int(np.ceil((xx.max()-xx.min()+50)/2)*2));h=max(80,int(np.ceil((yy.max()-yy.min()+48)/2)*2));y=max(0,min(height-h,int(cy-h/2-4)));x=max(0,min(width-w,int(cx-w/2)));box=(x,y,x+w,y+h)
 pairs.append(([Image.fromarray(im[k]).convert('RGB').crop(box)for k in ['old','source']],pose,box));counts.append(sc['changed'])
travel=math.dist([r['captures'][0]['pose'][k]for k in('x','z')],[r['captures'][1]['pose'][k]for k in('x','z')]);assert abs(travel-r['travel'])<1e-5
print('verified',counts,round(travel,2),'m true rolling travel')
if a.plate:
 def font(n,b=False):return ImageFont.truetype('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf',n)
 sheet=Image.new('RGB',(996,594),'#10232b');dr=ImageDraw.Draw(sheet);ink='#ebf1e9';mut='#aacabf';mint='#79ddbf';amber='#e9c48b'
 dr.text((26,18),'ISLAND AIR     /     CHARLOTTETOWN',font=font(13,True),fill=mint)
 dr.text((24,41),'A wider pair, farther down the strip',font=font(31,True),fill=ink)
 dr.text((26,89),'Two moving Chase views. Same flight, camera, terrain, lighting and centreline in each comparison.',font=font(14),fill=mut)
 dr.line((25,119,970,119),fill='#497066');dr.text((27,132),'ORIGINAL   /   GENERIC BLOCKS',font=font(13,True),fill=amber);dr.text((504,132),'2020 SOURCE   /   MEASURED BLOCKS',font=font(13,True),fill=mint)
 for ix,(imgs,pose,b) in enumerate(pairs):
  y=159+200*ix
  for col,im in enumerate(imgs):
   w,h=im.size;scale=min(462/w,150/h);nw=round(w*scale);nh=round(h*scale);off=27+478*col;dr.rectangle((off-1,y-1,off+462,y+150),outline='#37545b',fill='#0c1b22');picture=im.resize((nw,nh),Image.Resampling.NEAREST);sheet.paste(picture,(off+(462-nw)//2,y+(150-nh)//2))
  dr.text((27,y+159),f'0{ix+1}  GROUND ROLL     {pose["s"]:.0f} m along the game strip    /    {pose["speed"]:.1f} m/s    /    {counts[ix]:,} changed pixels in the native frame',font=font(13),fill=mut)
 dr.line((25,551,971,551),fill='#39545c');dr.text((27,563),'Screen captures of the simulation, not aerial photographs or current navigation information.',font=font(13),fill=mint)
 sheet.save(a.plate,format='WEBP',lossless=True,method=6)
 print('plate',a.plate,sha(a.plate.read_bytes()),[x[2]for x in pairs])
