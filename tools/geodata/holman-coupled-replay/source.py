"""Project the pinned 1 m window, without extracting any withheld elevation into the fit input."""
from pathlib import Path
from hashlib import sha256
from osgeo import gdal,osr
import numpy as np,sys,json
gdal.UseExceptions();osr.UseExceptions()
repo,work=map(Path,sys.argv[1:3])
f=json.loads((repo/'tools/qa/data/holman-ground/reserved-controls.json').read_text())
D=gdal.Open(str(work/'holman-window.tif'));dem=D.ReadAsArray().astype('<f4')
assert D.GetGeoTransform()==(2330384.,1.,0.,292000.,0.,-1.)
assert D.GetSpatialRef().GetAuthorityCode(None)=='3979'
assert dem.shape==(196,228) and sha256(dem.tobytes()).hexdigest()=='8f9a9f78c1b7b2d1412c022de065ed65544e9fa95f4e1b3d4657154f60befe83'
assert sha256((work/'dtm-16k.bin').read_bytes()).hexdigest()==f['sourceHeaderSHA256']
p,q=osr.SpatialReference(),osr.SpatialReference()
for s,k in [(p,3979),(q,4326)]:
 s.ImportFromEPSG(k);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
t=osr.CoordinateTransformation(p,q)
held=[t.TransformPoint(row[1],row[2])[:2] for row in f['rows']]
assert len(held)==66
(work/'held-geographic.json').write_text(json.dumps(held)+'\n')
arr=np.array(t.TransformPoints([(2330384+i+.5,292000-j-.5) for j in range(196) for i in range(228)]),dtype='<f8')[:,:2]
assert arr.shape==(44688,2) and np.isfinite(arr).all()
(work/'source-wgs-f64.bin').write_bytes(arr.tobytes(order='C'))
