"""Independent closed-pixel conservative world envelope. Exact original admitted physical billboard corners, box, and all six homogeneous clip planes.
It does not pretend to know unseen texels, depth, leaf shape, MSAA sample order or real-world trees; native two-palette readbacks prove optical attribution.
"""
from pathlib import Path
import json,sys,math,hashlib
import numpy as np
from PIL import Image
W,HH=1200,760;hash_=lambda a:hashlib.sha256(a).hexdigest()
def clip(poly,s):
 if not poly:return []
 out=[];a=poly[-1];da=s(a)
 for b in poly:
  db=s(b)
  if (da>0)!=(db>0):out.append(a+(b-a)*(da/(da-db)))
  if db>=0:out.append(b)
  a,da=b,db
 return out
def poly(row,c,P,V):
 _,x,y,z,h,w,_,_=row;stem=np.array([x,y,z]);ray=c-(stem+[0,h*.5,0]);ray/=np.linalg.norm(ray);r=np.array([ray[2]+.00001,0.,-ray[0]]);r/=np.linalg.norm(r);up=np.cross(ray,r);up/=np.linalg.norm(up);t=np.clip((ray[1]-.19)/(.8-.19),0,1);t=t*t*(3.-2.*t);center=stem+[0,h*(.47+.18*t),0];portrait=h*1.04*(1-t)+w*t
 corners=[center+r*w*.5*i+up*portrait*.5*j for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]];globe=corners
 for ax,sg,l in ((0,1,50112),(0,-1,50688),(2,1,34368),(2,-1,34944)):
  globe=clip(globe,lambda v:sg*(v[ax]-l))
 nd=[P@V@np.r_[v,1.] for v in globe]
 for i in range(3):
  for s in [1,-1]:nd=clip(nd,lambda v:v[3]+s*v[i])
 return np.array([[600*(1+v[0]/v[3]),380*(1-v[1]/v[3])]for v in nd])
def add(mask,g):
 if len(g)<3:return
 area=np.cross(g[1]-g[0],g[2]-g[1])
 if area<0:g=g[::-1]
 lo=np.maximum(np.floor(g.min(0)).astype(int),0);hi=np.minimum(np.ceil(g.max(0)).astype(int),[W,HH]);x,y=lo;u,v=hi
 if x>=u or y>=v:return
 yy,xx=np.ogrid[y:v,x:u];inside=np.ones((v-y,u-x),dtype=bool)
 for a,b in zip(g,np.roll(g,-1,axis=0)):
  dx,dy=b-a;inside&=dx*(yy+.5-a[1])-dy*(xx+.5-a[0])>=-(abs(dx)+abs(dy))*.5
 mask[y:v,x:u]|=inside
def main(root,stock):
 q=json.loads((root/'receipt.json').read_text());s=json.loads(stock.read_text());legacy=set(tuple(map(float,p))for p in s['records']);res=[]
 for i,f in enumerate(q['frames']):
  rows=json.loads((root/f'{i}-registered-inputs.json').read_text());arr=np.array(rows,dtype='<f4');assert hash_(arr.tobytes())==f['seal'][4]
  assert len(rows)==len({(r[1],r[3])for r in rows}) and all((r[1],r[3],r[6],r[7]) in legacy for r in rows)
  c=np.array(f['camera']);P=np.array(f['P']).reshape((4,4),order='F');V=np.array(f['V']).reshape((4,4),order='F');envelope=np.zeros((HH,W),bool)
  for r in rows:add(envelope,poly(r,c,P,V))
  read=lambda k:np.asarray(Image.open(root/f'{i}-{k}.png').convert('RGBA'))
  old,new=read('old'),read('next');signed=(read('oldA')[:,:,:3]!=read('oldB')[:,:,:3]).any(2);diff=(new[:,:,:3]!=old[:,:,:3]).any(2)
  res.append({'time':f['exactPose']['time'],'admittedActiveRoots':len(rows),'conservativeClosedPixelEnvelope':int(envelope.sum()),'actualDifferentRGB':int(diff.sum()),'actualSignedCrownPixels':int(signed.sum()),'actualOutsideWorldEnvelope':int((diff&~envelope).sum()),'signedOutsideWorldEnvelope':int((signed&~envelope).sum())})
 print(json.dumps({'claim':'Actual registered root crown quad envelope clipped at the four real world sides then all six original camera planes; no screen padding. Closed pixel-square SAT. Does not model leaf alpha or land depth.', 'poses':res},indent=2))
if __name__=='__main__':main(Path(sys.argv[1]),Path(sys.argv[2]))
