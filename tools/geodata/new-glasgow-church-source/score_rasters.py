from pathlib import Path
import json,math,sys
from osgeo import ogr
from scipy.ndimage import label
import numpy as np
from church_inputs import read_inputs
root,study=map(Path,sys.argv[1:])
data=read_inputs(root,study,study)
plan,x,y,n,m,land,roof,h,valid,old,new,both,wire,stockrow,sha=(data[k] for k in
 ('plan','x','y','n','m','land','roof','h','valid','old','new','both','wire','stockrow','sha'))
def mask(p):
 r=np.zeros(h.shape,dtype=bool)
 a,b,c,d=p.GetEnvelope()
 for iy in range(max(0,math.floor(y-d)),min(m,math.ceil(y-c))):
  for ix in range(max(0,math.floor(a-x)),min(n,math.ceil(b-x))):
   u=ogr.Geometry(ogr.wkbPoint);u.AddPoint_2D(x+ix+.5,y-iy-.5)
   r[iy,ix]=p.Intersects(u)
 return r&valid
def scores(ind):
 values=h[ind]
 clip=lambda r:[float(v) for v in np.quantile(r,[0,.1,.5,.9,.95,1])]
 res={'count':int(len(values)),'aboveLocalGroundQuantile':clip(values),
      'bareEarthQuantile':clip(land[ind]),'surfaceQuantile':clip(roof[ind]),
      'heightThresholdCounts':{str(th):int(np.sum(values>=th)) for th in plan['thresholdsMetresAboveLocalDTM']}}
 for threshold in (2,4,8,12):
  lab,k=label(ind&(h>=threshold),structure=np.ones((3,3)))
  areas=sorted(np.bincount(lab.flatten())[1:],reverse=True)
  res['largestConnectedAt'+str(threshold)]=[int(a) for a in areas[:3]]
 return res
bands={'stock':mask(old),'stock-inset-1m':mask(old.Buffer(-1)),'stock-inset-2m':mask(old.Buffer(-2)),
 'comparator-only1m':mask(new.Buffer(-1).Difference(old.Buffer(1))),
 'outside-ground-control':mask(both.Buffer(7).Difference(both.Buffer(2)))&(h<=.75)}
assert min(np.count_nonzero(a) for a in bands.values())>15
res={k:scores(a) for k,a in bands.items()}
i,j=np.unravel_index(np.argmax(np.where(bands['stock'],h,-np.inf)),h.shape)
result={'prelock':sha((study/'prelock.json').read_bytes()),'numericalDataSHA_RawLE_Float32':dict(zip(('dtm','dsm'),wire)),
 'oldRelativeHeightM':stockrow['height'],'oldLowestGroupHeightM':stockrow['minHeight'],
 'maximumInsideOld':{'dtm':float(land[i,j]),'dsm':float(roof[i,j]),'aboveDTM':float(h[i,j]),'oldPlanBoundaryDistanceM':None},
 'masks':res,'scope':'Historical sample census. Roof/vegetation/material, actual ground contact and current wings not certified.'}
point=ogr.Geometry(ogr.wkbPoint);point.AddPoint_2D(x+j+.5,y-i-.5)
result['maximumInsideOld']['oldPlanBoundaryDistanceM']=float(point.Distance(old.Boundary()))
print(json.dumps(result,indent=2))
