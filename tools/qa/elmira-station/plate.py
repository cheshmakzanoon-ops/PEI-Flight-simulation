#!/usr/bin/env python3
"""Build a labelled game-frame comparison from source pixels. Third camera is deliberately labelled diagnostic."""
import argparse,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
p=argparse.ArgumentParser();p.add_argument('raw',type=Path);p.add_argument('dest',type=Path);a=p.parse_args();rows=json.loads((a.raw/'receipt.json').read_text())['captures'];assert len(rows)==3
W=1010;H=755;img=Image.new('RGB',(W,H),(245,245,237));draw=ImageDraw.Draw(img);ink=(36,47,47);grey=(76,88,86);accent=(126,65,41);line=(201,203,189)
def t(x,y,s,size=15,fill=ink):
 try:f=ImageFont.truetype('DejaVuSans.ttf',size)
 except OSError:f=ImageFont.load_default(size=size)
 draw.text((x,y),s,font=f,fill=fill)
t(20,12,'Elmira passenger station',30);t(21,53,'Kings County  /  an ordinary flight and a separately marked close viewpoint',15,grey)
for x,s in [(22,'CAMERA CONTEXT'),(280,'PREVIOUS STATION'),(648,'MEASURED UPPER SHELL')]:t(x,86,s,13,accent)
for i,(r,name)in enumerate(zip(rows,['01  /  NEUTRAL CHASE','02  /  NEUTRAL CHASE','03  /  FIXED TRACK-SIDE DIAGNOSTIC'])):
 y=113+i*205;t(22,y,name,14,accent);l,u,h,b=r['score']['box'];area=(max(0,l-6),max(0,u-5),min(1080,h+6),min(640,b+5));old=Image.open(a.raw/f'{i}-stock.png').convert('RGB');cur=Image.open(a.raw/f'{i}-candidate.png').convert('RGB');thumb=cur.resize((222,132),Image.Resampling.LANCZOS);dd=ImageDraw.Draw(thumb);dd.rectangle(tuple([area[0]*222/1080,area[1]*132/640,area[2]*222/1080,area[3]*132/640]),outline=(248,208,115),width=1);img.paste(thumb,(22,y+28))
 for x,im in [(280,old),(648,cur)]:
  q=im.crop(area);scale=min(342/q.width,133/q.height);scale=max(1,int(scale))if scale>=1 else scale;q=q.resize((round(q.width*scale),round(q.height*scale)),Image.Resampling.NEAREST if scale>=1 else Image.Resampling.LANCZOS);tx=x+(342-q.width)//2;ty=y+26+(133-q.height)//2;img.paste(q,(tx,ty));draw.rectangle((tx-1,ty-1,tx+q.width,ty+q.height),outline=line,width=1)
 t(22,y+170,f'{r["score"]["changed"]:,} changed pixels  /  zero outside either station silhouette',13,grey);draw.line((22,y+193,W-22,y+193),fill=line,width=1)
t(22,H-27,'The roof is measured; the retained stock lower façade and original shingle finish are not a photographic reconstruction.',13,grey);img.save(a.dest,format='WEBP',lossless=True,method=6)
