from pathlib import Path
import sys,json,hashlib
import numpy as np
from pyproj import Transformer
from scipy.ndimage import label
from osgeo import gdal
f,k=map(Path,sys.argv[1:3]);rl=json.loads((f/'RIM-LOCK.json').read_text());z=json.loads((f/'author-seal.json').read_text())['res']['158']['roof'];a=next(v for v in json.loads((f/'roster.json').read_text())['rows'] if v['row']==158);p=np.asarray(a['nativePlan']);o=np.array(a['origin']);old=json.loads((f/'stock-real.json').read_text());w=np.array(old['attributes']['position']).reshape(-1,3)+old['offset'];tag=np.array(old['attributes']['topFlag']);assert np.all(tag[:66]==0) and np.all(tag[66:]==1) and np.ptp(w[tag==1,1])==0;oldroof=w[tag==1,1][0]
def sha(q):return hashlib.sha256(q.read_bytes()).hexdigest()
paths=[k/'tignish-dtm.tif',k/'tignish-dsm.tif'];assert list(map(sha,paths))==['e5cc4dc5108f368e3fe31a1e5168ffdad52a039c091b2177e3be39f59203ffad', '3a78e2fea621be1cd2cd2e46f9d87bc56932a4328083e8391d4fcfa243ba688b']
ds=[gdal.Open(str(x))for x in paths];gt=ds[0].GetGeoTransform();land,up=[v.ReadAsArray()for v in ds];yy,xx=np.indices(land.shape);gx=gt[0]+xx+.5;gy=gt[3]-yy-.5;to=Transformer.from_crs(2961,3979,always_xy=True);back=Transformer.from_crs(3979,2961,always_xy=True);E,N=back.transform(gx.ravel(),gy.ravel());x,y=E,N;ins=np.zeros(len(x),bool);dist=np.full(len(x),np.inf)
for (u,v),(u2,v2) in zip(p,np.roll(p,-1,axis=0)):
 dx=u2-u;dy=v2-v
 if dy:ins^=((v>y)!=(v2>y))&(x<u+(y-v)*dx/dy)
 t=np.clip(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy),0,1);dist=np.minimum(dist,np.hypot(x-u-t*dx,y-v-t*dy))
def model(xy):
 v=xy-o;s=v@np.array([np.cos(z[0]),np.sin(z[0])])-z[2];t=v@np.array([-np.sin(z[0]),np.cos(z[0])]);return z[1]-z[3]*np.maximum(s,0)-z[4]*np.maximum(-s,0)+z[5]*t
take=ins&(dist>=.71)&(up.ravel()>-32000);zmesh=model(np.c_[E[take],N[take]]);actual=up.ravel()[take];res=zmesh-actual;oldres=oldroof-actual;q=np.quantile(abs(res),[.5,.9,.97,1]);other=np.quantile(abs(oldres),[.5,.9,.97,1]);bad=np.zeros(ins.shape,bool);bad[take]=abs(res)>1.4;component,c=label(bad.reshape(land.shape));big=int(np.max(np.bincount(component.ravel())[1:],initial=0))
def ground(x):
 e,n=to.transform(*x);c=(e-gt[0])-.5;r=(gt[3]-n)-.5
 if not 0<=c<land.shape[1]-1 or not 0<=r<land.shape[0]-1:return None
 i=int(c);j=int(r);a=c-i;b=r-j;blk=land[j:j+2,i:i+2];return float((blk*np.array([[(1-b)*(1-a),(1-b)*a],[b*(1-a),b*a]])).sum())if np.min(blk)>-32000 else None
g0=ground(o);rim=[ground(v) for v in p];cov=int(take.sum())/a['area'];groundOkay=g0 is not None and all(z is not None for z in rim)
delta=float(abs(old['base']-(g0 if g0 is not None else -1e5)));mx=float(np.max(abs(np.asarray(old['rim'])-np.array(rim))))if groundOkay else None;clear=float(np.min(model(p)-rim))if groundOkay else None
crit=dict(coverage=cov>=.6,terrain=groundOkay and delta<=.8 and mx<=1.3 and clear>=1.2,absMedian=q[0]<=.6,p90=q[1]<=.85,component=big<4);out=dict(sourceSHA=list(map(sha,paths)),cells=int(take.sum()),area=a['area'],areaFraction=cov,rasterQuant=q.tolist(),oldNativeQuant=other.tolist(),largestBad=big,oldRoof=float(oldroof),roofSpan=old['span'],stockPanelVertices=len(w),oldGround=old['base'],referenceGround=g0,centerDelta=delta,maxPerim=mx,minClear=clear,check={k:bool(v)for k,v in crit.items()},passed=all(crit.values()));(f/'full-grade-result.json').write_text(json.dumps(out,indent=1)+'\n');print(out)
