"""Check the 2020 source TIFFs against the earlier independently registered area."""
from pathlib import Path
from osgeo import gdal
import numpy as np, json,gzip,hashlib,sys
repo=Path(sys.argv[1]);package=Path(__file__).resolve().parent;lock=json.loads((package/'CROP-LOCK.json').read_text());old=repo/'tools/art/tignish-simon-jude-study/neighbourhood/fixtures';m=json.loads((old/'source.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
for t,expect in [('dtm','e5cc4dc5108f368e3fe31a1e5168ffdad52a039c091b2177e3be39f59203ffad'),('dsm','3a78e2fea621be1cd2cd2e46f9d87bc56932a4328083e8391d4fcfa243ba688b')]:
 f=package/'fixtures'/('tignish-'+t+'.tif');assert sha(f.read_bytes())==expect and m['pairedSourceETags'][t]==lock[t+'ETag']
 desc=m['pair'][t];raw=(old/desc['archive']).read_bytes();assert sha(raw)==desc['archiveSHA256'];ref=np.frombuffer(gzip.decompress(raw),dtype='<f4').reshape(256,256)
 g=gdal.Open(str(f));assert g.GetSpatialRef().GetAuthorityCode(None)=='3979' and g.GetGeoTransform()==(2284138.,1.,0.,338907.,0.,-1.)
 values=g.ReadAsArray();assert values.shape==(46,38) and np.isfinite(values).all() and np.min(values)>-32000
 assert np.array_equal(values[10:],ref[:36,120:158]);print(t+': 1368 overlapping native cell centres exactly equal; 380 cells to the north, authenticated source object unchanged.')
