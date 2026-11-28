from pathlib import Path
import sys,json,math
import numpy as np
from osgeo import gdal
from pyproj import Transformer
f=Path(sys.argv[1]);s=json.loads((f/'stock-real.json').read_text());a=next(v for v in json.loads((f/'roster.json').read_text())['rows']if v['row']==158);v=json.loads((f/'author-seal.json').read_text())['res']['158']['roof'];grade=json.loads((f/'full-grade-result.json').read_text());assert grade['passed'];t=Transformer.from_crs(4326,2961,always_xy=True);b=Transformer.from_crs(2961,3979,always_xy=True);o=np.array(a['origin']);datum=grade['referenceGround']
r=math.pi/180;lat=46.5*r;w=1-.00669437999014*math.sin(lat)**2;mx=6378137*r*math.cos(lat)/math.sqrt(w);my=6378137*r*(1-.00669437999014)/w**1.5
c=np.asarray(s['c']);native=lambda game:np.asarray(t.transform(-63.2+game[0]/mx,46.5-game[1]/my))
normal=np.array([math.cos(v[0]),math.sin(v[0])]);along=np.array([-normal[1],normal[0]]);ref=native(c)-o;J=np.stack([(native(c+axis*.5)-native(c-axis*.5))for axis in np.eye(2)],1);gg=gdal.Open(str(f/'full/tignish-dtm.tif'));bm=gg.ReadAsArray();gt=gg.GetGeoTransform();foot=[]
for q in a['nativePlan']:
 e,n=b.transform(*q);col=e-gt[0]-.5;row=gt[3]-n-.5;i,j=int(col),int(row);dx,dy=col-i,row-j;sub=bm[j:j+2,i:i+2];foot.append(float((sub*np.array([[(1-dx)*(1-dy),dx*(1-dy)],[(1-dx)*dy,dx*dy]])).sum()))
planes=[]
for offset,grad in [(v[1]+v[3]*v[2],-v[3]*normal+v[5]*along),(v[1]-v[4]*v[2],v[4]*normal+v[5]*along)]:
 planes.append([float(offset+grad@ref-datum),*(grad@J).tolist()])
pts=np.array(a['source']['footprint']);axes=np.c_[(pts[:,0]+63.2)*mx,(46.5-pts[:,1])*my];errors=[]
for a0,q in zip(axes,a['nativePlan']):
 z1=min(p[0]+np.asarray(p[1:])@(a0-c)for p in planes)+datum;x=np.asarray(q)-o;axis=x@normal-v[2];z2=v[1]-v[3]*max(axis,0)-v[4]*max(-axis,0)+v[5]*(x@along);errors.append(z1-z2)
assert max(map(abs,errors))<.0001
start=c+np.array([132,185]);geo=[-63.2+start[0]/mx,46.5-start[1]/my];res=dict(datum=datum,planes=planes,grade=foot,expected=c.tolist(),positionErrorM=max(map(abs,errors)),start=geo)
(f/'game-bake.json').write_text(json.dumps(res,indent=1)+'\n');print(res)
