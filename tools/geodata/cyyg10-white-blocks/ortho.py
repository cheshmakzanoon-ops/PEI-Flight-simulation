"""Private 2020 corroboration only, independent sensing. Do not package third-party image pixels."""
from pathlib import Path
from urllib.request import urlopen,Request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
from scipy.ndimage import map_coordinates
import sys,io,math,json,hashlib,numpy as np
d=Path(sys.argv[1]);K=18;n=256*(2**K);h=.5;conf=json.loads((d/'runtime.json').read_text());meta=json.loads((d/'tiles.json').read_text());study={a['name']:a for a in meta['study']};R={a['id']:a for a in conf['runways']};out=json.loads((d/'blind.json').read_text());assets={};votes={};parts=[]
def readtile(ixiy):
 ix,iy=ixiy;f=d/f'o{K}-{iy}-{ix}.jpg';base='https://tiles.arcgis.com/tiles/fRRBCludvuolCm5B/arcgis/rest/services/Ortho_2020_3857/MapServer/tile';u=f'{base}/{K}/{iy}/{ix}'
 if not f.exists():
  with urlopen(Request(u,headers={'Accept-Encoding':'identity'}),timeout=24)as r:
   assert r.status==200 and r.headers.get('Content-Type','').split(';')[0] in ('image/jpeg','image/png','application/octet-stream');bb=r.read();im=Image.open(io.BytesIO(bb));assert im.size==(256,256) and im.format in ("JPEG","PNG");f.write_bytes(bb)
 bb=f.read_bytes();assets[f.name]={'url':u,'sha256':hashlib.sha256(bb).hexdigest()};return (ix,iy),np.array(Image.open(io.BytesIO(bb)).convert('RGB'))
def one(name,r,idx):
 row=study[name];q=R[row['id']];width=q['width'];sw=(-1 if row['flip']else 1);o=q['p']if sw>0 else q['q'];sg=conf['geo'];O=sg['ORIGIN'];boxes=np.array([a['box']for a in r['boxes']]);start=np.floor(boxes[:,0].min())-18;end=np.ceil(boxes[:,1].max())+18;W=np.arange(-width/2-4,width/2+4,h)+h/2;S=np.arange(start,end,h)+h/2;S,W=np.meshgrid(S,W,indexing='ij');x=o['x']+sw*(S*q['dx']-W*q['dz']);z=o['z']+sw*(S*q['dz']+W*q['dx']);lon=x/sg['METRES_PER_LON']+O['lon'];lat=O['lat']-z/sg['METRES_PER_LAT'];xx=(lon+180)/360*n-.5;yy=(1-np.arcsinh(np.tan(np.deg2rad(lat)))/np.pi)*.5*n-.5
 lo=np.array([np.floor(xx.min()),np.floor(yy.min())],int)//256;hi=np.array([np.floor(xx.max()+1),np.floor(yy.max()+1)],int)//256
 tiled=np.zeros(((hi[1]-lo[1]+1)*256,(hi[0]-lo[0]+1)*256,3),np.uint8)
 ids=[(ix,iy)for ix in range(lo[0],hi[0]+1) for iy in range(lo[1],hi[1]+1)]
 with ThreadPoolExecutor(max_workers=4)as ex:
  for (ix,iy),tb in ex.map(readtile,ids):a=(iy-lo[1])*256;b=(ix-lo[0])*256;tiled[a:a+256,b:b+256]=tb
 xy=np.array([yy-lo[1]*256,xx-lo[0]*256]);rgb=np.stack([map_coordinates(tiled[:,:,i],xy,order=1,mode='nearest')for i in range(3)],axis=2)
 Y=rgb.astype(float)@np.array([.2126,.7152,.0722]);reports=[]
 for a,b,u,v in boxes:
  ins=(S>a+1)&(S<b-1)&(W>u+.6)&(W<v-.6);ss=(S>a+1)&(S<b-1);ww=(W>u)&(W<v)
  collar=( ((S>a-12)&(S<a-2)|(S>b+2)&(S<b+12))&ww |((W>u-4)&(W<u-1)|(W>v+1)&(W<v+4))&ss )&(abs(W)>2.5)&(abs(W)<width/2-1.25)
  for A,B,U,V in boxes:collar&=~((S>A-1)&(S<B+1)&(W>U-.75)&(W<V+.75))
  z=Y[ins];ref=Y[collar];contrast=float(np.median(z)-np.median(ref));pct=float(np.mean(z>np.quantile(ref,.9)));reports.append({'blockMedian':float(np.median(z)),'asphaltMedian':float(np.median(ref)),'medianDelta':contrast,'fractionAboveControlP90':pct,'pale':bool(contrast>=22 and pct>=.7)})
 img=Image.fromarray(rgb).resize((rgb.shape[1]*2,rgb.shape[0]*2));over=img.copy();draw=ImageDraw.Draw(over);eb=width/2+4
 for a,b,u,v in boxes:draw.rectangle(((u+eb)/h*2,(a-start)/h*2,(v+eb)/h*2,(b-start)/h*2),outline=(40,232,206),width=1)
 panel=Image.new('RGB',(img.width*2+24,img.height+45),(23,32,41));panel.paste(img,(6,33));panel.paste(over,(img.width+14,33));ImageDraw.Draw(panel).text((8,8),name+'  2020 ortho / fixed NRCan boxes',fill='white');parts.append(panel)
 return {'measure':reports,'corroborates':all(p['pale']for p in reports),'tiles':ids,'level':K,'stockPlacementNotMeasuredFromThisImage':True}
for name,pp in out['ends'].items():
 votes[name]=[]
 for i,z in enumerate(pp):
  if z['pass']:votes[name].append(one(name,z,i))
 print(name,votes[name],flush=True)
if parts:
 width=max(p.width for p in parts);H=sum(p.height for p in parts);canvas=Image.new('RGB',(width,H),(26,32,40));y=0
 for p in parts:canvas.paste(p,(0,y));y+=p.height
 canvas.save(d/'private-2020-proof.jpg',quality=92)
(d/'ortho.json').write_text(json.dumps({'scope':'Dated reference only; no photographic pixels distributed or used for coordinate fitting','base':'https://projects.upei.ca/geolab/resources/pei-map-resources/aerial-photo-surveys/','assets':assets,'ends':votes},indent=1)+'\n')
