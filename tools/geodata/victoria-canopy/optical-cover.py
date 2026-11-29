"""Optional coarse vegetation corroboration from the separately dated native scene classification."""
import hashlib,json,sys
from pathlib import Path
import numpy as np
from osgeo import gdal
from pyproj import Transformer
if not __debug__:raise RuntimeError('This verifier needs assertions enabled.')
survey,image,repo=map(Path,sys.argv[1:4]);product='S2B_20TMS_20250904_1_L2A'
sources=json.loads((repo/'public/world/color.sources.json').read_text())['sources'];record=next(s for s in sources if s['id']==product)
assert hashlib.sha256(image.read_bytes()).hexdigest()==record['classificationSha256']=='113d52a4ab823ba66037f1714e4ae0cd8a3aa5101310e9217abafba83aa9379a'
scl=gdal.Open(str(image));tr=Transformer.from_crs(4326,int(scl.GetSpatialRef().GetAuthorityCode(None)),always_xy=True);gt=scl.GetGeoTransform();assert gt[2]==gt[4]==0
allKeys=set()
for label in ('fit','held'):
 ll=np.array(json.loads((survey/(label+'-geos.json')).read_text()));e,n=tr.transform(*ll.T)
 keys=list(zip(np.floor((e-gt[0])/gt[1]).astype(int),np.floor((n-gt[3])/gt[5]).astype(int)))
 values={p:int(scl.ReadAsArray(int(p[0]),int(p[1]),1,1)[0,0])for p in set(keys)}
 assert set(values.values())=={4};allKeys.update(values);print(label,len(keys),'lidar positions;',len(values),'native SCL pixels',sorted(values))
print(product,'distinct across both:',len(allKeys),'nominal native pixel dimensions',gt[1],gt[5])
