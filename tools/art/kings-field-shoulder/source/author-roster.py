"""Coordinates only; does not read source heights."""
import json,sys,hashlib,gzip
from pathlib import Path
from pyproj import Transformer
import numpy as np
D=Path(sys.argv[1]);H=Path(sys.argv[2]);sha=lambda b:hashlib.sha256(b).hexdigest()
a=json.loads((D/'stock.json').read_text());lock=json.loads((D/'blind-prelock.json').read_text());assert sha((D/'blind-prelock.json').read_bytes())=='5fcf1107c866e89c48ef1445164a8f78f373882369323f05a8444f0edf030f8d';g=a['geo'];xw=g['lonM'];zw=g['latM'];geo=Transformer.from_crs(3979,4326,always_xy=True);rect=lock['partition']['bounds3979ExactCapture'];xel=2261621;yen=371370
cols=np.arange(int(np.floor((rect[0][0]-18-xel)/4))*4,int(np.ceil((rect[1][0]+18-xel)/4))*4+1,4);rows=np.arange(int(np.floor((yen-rect[1][1]-18)/4))*4,int(np.ceil((yen-rect[0][1]+18)/4))*4+1,4)
C,R=np.meshgrid(cols,rows);C=C.ravel();R=R.ravel();X=xel+C+.5;Y=yen-R-.5
lon,lat=geo.transform(X,Y);x=(lon+63.2)*xw;z=(46.5-lat)*zw
outside=np.full(x.shape,np.inf)
for row in a['rows']:
 ar=np.array(row['xyz']);left,front=ar[:,[0,2]].min(axis=0);right,back=ar[:,[0,2]].max(axis=0)
 outside=np.minimum(outside,np.hypot(np.maximum(0,np.maximum(left-x,x-right)),np.maximum(0,np.maximum(front-z,z-back))))
ok=outside<=8
b=(H/'public/world');cover=json.loads((b/'cover.json').read_text());h,w=cover['height'],cover['width'];W,S,E,N=cover['bounds'];buf=gzip.decompress((b/cover['file']).read_bytes());assert sha(buf)=='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9';c=np.frombuffer(buf,'u1').reshape(h,w,2)
t=json.loads((b/'terrain.json').read_text());raw=gzip.decompress((b/t['file']).read_bytes());assert sha(raw)==t['sha256'];height=np.frombuffer(raw,'<i2').reshape(h,w)
u=(lon-W)/(E-W)*w;v=(N-lat)/(N-S)*h;ci=np.floor(u).astype(int);cj=np.floor(v).astype(int);ok&=(height[cj,ci]!=-32768)&(c[cj,ci,0]==40)
i=np.floor(u-.5).astype(int);j=np.floor(v-.5).astype(int);fx=u-.5-i;fy=v-.5-j;dist=2*((1-fy)*((1-fx)*c[j,i,1]+fx*c[j,i+1,1])+fy*((1-fx)*c[j+1,i,1]+fx*c[j+1,i+1,1])-128);ok&=dist>100.
before=int(ok.sum());clear=~np.zeros(len(C),bool)
for rec in lock['partition']['rectangles']:
 W,S,E,N=rec['nativeBoxWestSouthEastNorth'];clear &= (X<W-6.5)|(X>E+6.5)|(Y<S-6.5)|(Y>N+6.5)
ok&=clear
out=np.stack([R[ok],C[ok]],1).tolist()
(D/'author-cells.json').write_text(json.dumps({'columns':['originalRasterRow','originalRasterColumn'],'source':'EPSG3979 native 1m pixel centre on zero-based TIFF row/col each divisible by 4','prelock':sha((D/'blind-prelock.json').read_bytes()),'authorProtocol':sha((D/'FREEZE.md').read_bytes()),'clarification':sha((D/'LOCK-SPEC.md').read_bytes()),'candidateBeforeHoldRemoval':before,'passed':len(out),'points':out},separators=(',',':'))+'\n')
print('native closed-square/6m moat; source-cut centres',before,len(out),sha((D/'author-cells.json').read_bytes()))
