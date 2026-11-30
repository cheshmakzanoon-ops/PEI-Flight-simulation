"""Official dated tile polygon containment. No point cloud samples opened."""
from hashlib import sha256
from pathlib import Path
from osgeo import ogr,osr
import json,sys
ogr.UseExceptions();osr.UseExceptions()
ix=Path('/workspace/shared/pei-copc-gate/tiles.zip')
assert sha256(ix.read_bytes()).hexdigest()=='2bbff163e954debcbc42800203b2aa77bc93a7fac1f2f1df83493bca28f19876'
q=json.loads(Path(sys.argv[1]).read_bytes())
def s(epsg):
 x=osr.SpatialReference();x.ImportFromEPSG(epsg);x.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return x
trans=osr.CoordinateTransformation(s(3979),s(4326))
r={}
for x in q['roles']:
 x0,y0,x1,y1=x['closed3979']
 f=ogr.Geometry(ogr.wkbLinearRing)
 for a,b in [(x0,y0),(x1,y0),(x1,y1),(x0,y1),(x0,y0)]:f.AddPoint_2D(a,b)
 poly=ogr.Geometry(ogr.wkbPolygon);poly.AddGeometry(f);poly.Transform(trans);r[x['i']]=poly
limits=[p.GetEnvelope() for p in r.values()]
zone=(min(b[0] for b in limits),min(b[2] for b in limits),max(b[1] for b in limits),max(b[3] for b in limits))
d=ogr.Open('/vsizip/'+str(ix));t=d.GetLayer(0);t.SetSpatialFilterRect(*zone)
out=[]
for f in t:
 g=f.GetGeometryRef()
 a=[i for i,p in r.items() if g.Contains(p)]
 if a:out.append({'fid':f.GetFID(),'attributes':f.items(),'fullyContainsExactRoleCrops':a,'tileBoundary':json.loads(g.ExportToJson())})
assert len(out)==1 and out[0]['fullyContainsExactRoleCrops']==[404,537,554]
a=out[0]['attributes']
assert (a['Provider'],a['Project'],a['Tile_name'],a['URL'])==('PEI','Prince_Edward_Island_2020','pei_2020_383000_687000',q['source']['url'])
print(json.dumps({'registrySHA256':sha256(ix.read_bytes()).hexdigest(),'intervalWGS84':zone,'matches':out},indent=2))
