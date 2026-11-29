"""Independent-meter-side visible-core measurement; does not read COPC or any held heights."""
import numpy as np,json,sys,hashlib
from pathlib import Path
from scipy.ndimage import label
from pyproj import Transformer
D=Path(sys.argv[1]);J=lambda k:json.loads((D/k).read_text());s=J('stock.json');m=J('mesh.json');P=np.fromfile(D/'position.bin','<f4').reshape(-1,3).astype(float)+m['origin'];E=np.fromfile(D/'faces.bin','<u2').reshape(-1,3);parent=np.fromfile(D/'parents.bin','u1').reshape(-1,3);bounds=np.array(J('blind-prelock.json')['partition']['bounds3979ExactCapture']);xa=np.arange(int(np.floor(bounds[0,0]))-1,int(np.ceil(bounds[1,0]))+1);ya=np.arange(int(np.floor(bounds[0,1]))-1,int(np.ceil(bounds[1,1]))+1);ee,nn=np.meshgrid(xa+.5,ya+.5);tx=Transformer.from_crs(3979,4326,always_xy=True);lon,lat=tx.transform(ee.ravel(),nn.ravel());x=(lon+63.2)*s['geo']['lonM'];z=(46.5-lat)*s['geo']['latM'];R=np.array([q['xyz']for q in s['rim']])[:,:,[0,2]];p=np.c_[x,z];dist=np.full(x.shape,np.inf)
for a,b in R:
 d=b-a;t=np.clip((p-a)@d/(d@d),0,1);dist=np.minimum(dist,np.linalg.norm((p-a)-t[:,None]*d,axis=1))
new=np.full(x.shape,np.nan);stock=new.copy()
for row in s['rows']:
 i,j=row['cell'];v=np.array(row['xyz']);lo=v.min(0);hi=v.max(0);sel=np.flatnonzero((x>=lo[0])&(x<=hi[0])&(z>=lo[2])&(z<=hi[2]));mtri=E[(parent[:,0]==i)&(parent[:,1]==j)];xx=x[sel];zz=z[sel]
 a=(xx-lo[0])/(hi[0]-lo[0]);b=(zz-lo[2])/(hi[2]-lo[2]);stock[sel]=np.where(a+b<=1.,v[0,1]+a*(v[1,1]-v[0,1])+b*(v[3,1]-v[0,1]),v[2,1]+(1-a)*(v[3,1]-v[2,1])+(1-b)*(v[1,1]-v[2,1]))
 for t in mtri:
  q=P[t];lo=q.min(0);hi=q.max(0);take=np.flatnonzero((xx>=lo[0]-1e-8)&(xx<=hi[0]+1e-8)&(zz>=lo[2]-1e-8)&(zz<=hi[2]+1e-8));dx=xx[take]-q[0,0];dz=zz[take]-q[0,2];d1=q[1]-q[0];d2=q[2]-q[0];det=d1[0]*d2[2]-d1[2]*d2[0];a=(d2[2]*dx-d2[0]*dz)/det;b=(-d1[2]*dx+d1[0]*dz)/det;intri=(a>=-1e-9)&(b>=-1e-9)&(a+b<=1+1e-9);new[sel[take[intri]]]=q[0,1]+a[intri]*d1[1]+b[intri]*d2[1]
mask=np.isfinite(stock);assert np.array_equal(mask,np.isfinite(new))
dm=new-stock;interior=mask&(dist>=12.);above=interior&(dm>.60);lob,n=label(above.reshape(ee.shape));areas=np.bincount(lob.ravel())[1:];assert len(areas)>0
receipt={'scope':'Author geometry only across all original EPSG3979 1m centres; proxy cell areas, not blind laser validation, no re-fit.','coveredNativeMetreCells':int(mask.sum()),'fullWeightCore':int(interior.sum()),'positiveAbove0p6InCore':int(above.sum()),'largestFourConnectedAreaM2':int(areas.max()),'connectedRegions':int(n),'fullCoreDeltaP0P25P50P75P100M':np.quantile(dm[interior],[0,.25,.5,.75,1.]).tolist(),'heldLidarRead':False}
(D/'core-area.json').write_text(json.dumps(receipt,indent=2)+'\n');print(receipt)
