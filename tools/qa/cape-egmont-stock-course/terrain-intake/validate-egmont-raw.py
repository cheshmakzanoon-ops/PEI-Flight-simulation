from pathlib import Path
from hashlib import sha256
from laspy import CopcReader,DecompressionSelection as S
from laspy.copc import Bounds
import numpy as np,subprocess,json
p=Path('.')
f=p/'source.copc.laz'
assert sha256(f.read_bytes()).hexdigest()=='d3c446ffbbf20bd27c6f7e20c02d019329f6717095e76829bf7703103229206d'
d=Path('DTM-centres.xyz')
assert sha256(d.read_bytes()).hexdigest()=='f81e8bbbb6954c08186c036123d9e0a87799fb2063e7ead8d70a60ece4ea7634'
dtm=np.loadtxt(d).reshape(40,40,3)
assert np.isfinite(dtm[:,:,2]).all() and dtm[:,:,2].min()>0 and dtm[:,:,2].max()<20
x0=412828.667106742;y0=5139321.48305164
xx=2306375.14593585;yy=280443.685144939
def tx(p,e,n):
 r=subprocess.run(['gdaltransform','-s_srs',f'EPSG:{e}','-t_srs',f'EPSG:{n}'],input=''.join(f'{a:.12f} {b:.12f}\n' for a,b in p),capture_output=True,text=True,check=True)
 return np.loadtxt(r.stdout.splitlines(),ndmin=2)[:,:2]
sel=S.XY_RETURNS_CHANNEL|S.Z|S.CLASSIFICATION|S.FLAGS|S.POINT_SOURCE_ID|S.GPS_TIME
with CopcReader.open(f,decompression_selection=sel)as cp:
 wkt=[v.string for v in cp.header.vlrs if v.__class__.__name__=='WktCoordinateSystemVlr'][0]
 assert 'AUTHORITY["EPSG","2961"]' in wkt
 q=cp.query(Bounds(np.array([x0,y0])-14,np.array([x0,y0])+14))
utm=np.c_[q.x,q.y];z=np.asarray(q.z);sid=np.asarray(q.point_source_id);gps=np.asarray(q.gps_time)
ok=np.isfinite(gps)&(gps!=0)&(np.asarray(q.classification)==2)&(np.asarray(q.return_number)==1)
for tag in ('synthetic','overlap','withheld'):ok&=~np.asarray(getattr(q,tag),bool)
ids=np.flatnonzero(ok); p0=tx(utm[ids],2961,3979)
ids=ids[np.all(abs(p0-np.array([xx,yy]))<=8.,axis=1)]
_,m,c=np.unique(gps[ids],return_inverse=True,return_counts=True);ids=ids[c[m]==1]
fit=tx(utm[ids],2961,3979)
cells={}
for i,(x,y) in enumerate(fit):cells.setdefault((int(sid[ids[i]]),int(np.floor(x)),int(np.floor(y))),[]).append(i)
usable=[]
for k,v in sorted(cells.items()):
 med=np.median(z[ids[v]]);i=min(v,key=lambda j:(abs(z[ids[j]]-med),gps[ids[j]]))
 usable.append(i)
usable=np.array(usable); ids=ids[usable]; x2,y2=fit[usable].T; fx=x2-dtm[0,0,0];fy=dtm[0,0,1]-y2
i=np.floor(fx).astype(int);j=np.floor(fy).astype(int);u=fx-i;v=fy-j
assert i.min()>=0 and i.max()<39 and j.min()>=0 and j.max()<39
zz=dtm[:,:,2];pred=(zz[j,i]*(1-u)+zz[j,i+1]*u)*(1-v)+(zz[j+1,i]*(1-u)+zz[j+1,i+1]*u)*v
error=pred-z[ids]
geo=tx(utm[ids],2961,4326); st={}; lines=np.unique(sid[ids])
for name in lines:
 mask=sid[ids]==name; e=error[mask];p90=np.quantile(abs(e),.90);med=np.median(abs(e));
 st[str(name)]={'independentCells':int(mask.sum()),'signedMedian':float(np.median(e)), 'medianAbs':float(med),'p90Abs':float(p90),'maxAbs':float(max(abs(e))),
  'pass':bool(mask.sum()>=15 and med<=.12 and p90<=.30)}
result={'scope':'Bilinear 1m government DTM versus fixed-centre independent first class2 flightlines, local source-only with no offset fit, no geometry/engine terrain replacement.',
 'retained':len(ids),'lineMetrics':st,'tiles':{'COPC':sha256(f.read_bytes()).hexdigest(),'DTMWindowGeoTIFF':sha256(Path('DTM-window.tif').read_bytes()).hexdigest()},
 'nativeZ':{'rawMin':float(z[ids].min()),'rawMax':float(z[ids].max()),'rawMedian':float(np.median(z[ids])),
 'nativeMin':float(pred.min()),'nativeMax':float(pred.max())},
 'noOverlappingPulsesAcrossLines':len(np.unique(gps[ids]))==len(ids)}
Path('dtm-replay.json').write_text(json.dumps(result,indent=2)+'\n')
Path('private-ground-pairs.json').write_text(json.dumps([[int(name),*map(float,ll),float(a),float(b)]for name,ll,a,b in zip(sid[ids],geo,z[ids],pred)])+'\n')
print(json.dumps(result,indent=2))
