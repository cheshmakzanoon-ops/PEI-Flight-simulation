"""Enroll paired official one-metre source windows over two major stock campus masses.

No photographs; no product change, roof fits, app, or browser. Read bounded
byte ranges from the same official co-registered source as the old Dalton fit.
"""
from pathlib import Path
from osgeo import gdal
import argparse, hashlib, gzip, json, math, runpy, sys
import numpy as np
q=argparse.ArgumentParser()
for k in ('repo','out'):q.add_argument('--'+k,type=Path,required=True)
a=q.parse_args();root=a.repo.resolve();out=a.out.resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
p=root/'public/world/buildings'; index=(p/'index.json').read_bytes();pack=(p/'tiles.pack').read_bytes()
assert sha(index)=='fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0'
assert sha(pack)=='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'
tile=next(x for x in json.loads(index)['tiles'] if x['id']=='q1200031')
wire=pack[tile['offset']:tile['offset']+tile['bytes']]
assert sha(wire)==tile['sha256']=='11560f74d476f94fecac4bb98299bd989ce89b0ed48d9d5f1a50a84ea4b0c571'
ff=json.loads(gzip.decompress(wire))['features'];assert len(ff)==351
baseline=json.loads((root/'tools/art/dalton-hall/evidence.json').read_bytes())
helpers=runpy.run_path(str(root/'tools/qa/roof-fit-pilot.py'))
dsm,dtm,gt,transform=helpers['open_models']()
assert dsm.GetSpatialRef().GetName()=='NAD83(CSRS) / Canada Atlas Lambert'
assert all(m.GetRasterBand(1).DataType in (gdal.GDT_Float32,gdal.GDT_Float64) for m in (dsm,dtm))
def read(bounds):
    x0,y0,x1,y1=bounds
    assert 0<=x0<x1<=dsm.RasterXSize and 0<=y0<y1<=dsm.RasterYSize and max(x1-x0,y1-y0)<=280 and (x1-x0)*(y1-y0)<=49000
    sets=[m.ReadAsArray(x0,y0,x1-x0,y1-y0).astype('<f4') for m in (dsm,dtm)]
    assert sets[0].shape==(y1-y0,x1-x0) and sets[0].shape==sets[1].shape
    return sets
base=baseline['heightEvidence'];assert sha(b''.join(m.tobytes() for m in read(base['nativeBox'])))==base['surfaceAndGroundSha256']
out.mkdir(parents=True,exist_ok=False)
receipt={'scope':'Bounded OGL federal one-metre DSM/DTM in current stock location; no identity/roof interpretation/renderer claim.',
 'originMetadata':{'hashes':{'index':sha(index),'pack':sha(pack),'wire':sha(wire)},'tile':'q1200031',
 'product':helpers['ROOT']+'/'+helpers['ITEM'],'license':'https://open.canada.ca/en/open-government-licence-canada',
 'licenseData':'Contains information licensed under the Open Government Licence – Canada.',
 'srs':dsm.GetSpatialRef().GetName(),'datum':'CGVD2013','wholeRasterGT':list(gt),
 'stockDaltonSourceControl':base['surfaceAndGroundSha256'],'GDAL':gdal.VersionInfo('RELEASE_NAME')},'windows':{}}
for k,corners in ((100,12),(93,60)):
    f=ff[k]
    assert len(f['footprint'])==corners and not f.get('holes')
    native=np.array([transform.TransformPoint(*p)[:2] for p in f['footprint']])
    left,right=math.floor(native[:,0].min()-gt[0])-6, math.ceil(native[:,0].max()-gt[0])+6
    top,bottom=math.floor(gt[3]-native[:,1].max())-6,math.ceil(gt[3]-native[:,1].min())+6
    bounds=[left,top,right,bottom];arr=read(bounds)
    xr,yr=np.meshgrid(gt[0]+np.arange(left,right)+.5,gt[3]-np.arange(top,bottom)-.5)
    inside=np.zeros(arr[0].shape,bool);dist=np.full(arr[0].shape,np.inf)
    for a,b in zip(native,np.roll(native,-1,axis=0)):
        dx,dy=b-a
        if dx==dy==0:continue
        if dy:inside^=((a[1]>yr)!=(b[1]>yr))&(xr<(yr-a[1])*dx/dy+a[0])
        s=np.clip(((xr-a[0])*dx+(yr-a[1])*dy)/(dx*dx+dy*dy),0,1)
        dist=np.minimum(dist,np.hypot(xr-a[0]-s*dx,yr-a[1]-s*dy))
    known=np.all(np.isfinite(arr),axis=0)
    for m,values in zip((dsm,dtm),arr):known&=values!=m.GetRasterBand(1).GetNoDataValue()
    m=inside&(dist>1.5)&known
    assert m.sum()>100 and np.all(known[inside])
    vals={n:[round(float(w),6) for w in np.quantile(v[m],(.05,.1,.25,.5,.75,.9,.95))]
          for n,v in (('DSM',arr[0]),('DTM',arr[1]),('normalized',arr[0]-arr[1]))}
    file=out/(str(k)+'-dsm-dtm.f32le')
    file.write_bytes(b''.join(m.tobytes() for m in arr))
    receipt['windows'][str(k)]={'stock':{'footprint':f['footprint'],'height':f['height'],'minHeight':f['minHeight']},
      'grid':[left,top,right,bottom],'shape':list(arr[0].shape),
      'firstCell':[gt[0]+left+.5,gt[3]-top-.5],'lens':native.tolist(),
      'cells':{'polygon':int(inside.sum()),'strictInterior':int(m.sum()),'nearbyDataValid':int(known.sum())},
      'quantileLevels':[.05,.1,.25,.5,.75,.9,.95],'metres':vals,'pairedBytes':file.name,'pairedSha256':sha(file.read_bytes())}
(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps({k:[v['shape'],v['cells'],v['metres']['DSM'],v['pairedSha256']] for k,v in receipt['windows'].items()},indent=2))
