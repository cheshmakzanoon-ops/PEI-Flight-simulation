import json,sys,os
from pathlib import Path
from osgeo import ogr,gdal
import numpy as np
from pyproj import Transformer
d=Path(sys.argv[1]);conf=json.loads((d/'runtime.json').read_text());S=conf['geo'];O=S['ORIGIN'];t=Transformer.from_crs(4326,2961,always_xy=True)
def ll(x,z):return (O['lon']+x/S['METRES_PER_LON'],O['lat']-z/S['METRES_PER_LAT'])
index=Path(sys.argv[2]).resolve()
A=ogr.Open('/vsizip/'+str(index)+'/Index_LiDARtiles_tuileslidar.shp');layer=A.GetLayer();ext=layer.GetExtent();wkt=layer.GetSpatialRef().ExportToWkt();print(ext,wkt[:72],flush=True)
crops=[];allmeta={}
for R in conf['runways']:
 for i,A0 in enumerate([R['p'],R['q']]):
  dx=R['dx']*(1 if not i else -1);dz=R['dz']*(1 if not i else -1);name=R['airport']+R['ends'][i];hw=R['width']*.5
  def loc(s,w):return ll(A0['x']+s*dx-w*dz,A0['z']+s*dz+w*dx)
  ring=[loc(s,w)for s,w in[(160,-hw-1),(566,-hw-1),(566,hw+1),(160,hw+1),(160,-hw-1)]]
  P=ogr.Geometry(ogr.wkbPolygon);rr=ogr.Geometry(ogr.wkbLinearRing)
  for u,v in ring: rr.AddPoint_2D(u,v)
  P.AddGeometry(rr);layer.SetSpatialFilter(P);layer.ResetReading();tiles=[]
  for f in layer:
   if f['Provider']=='PEI' and f['Project']=='Prince_Edward_Island_2020' and P.Intersects(f.GetGeometryRef()):
    key=f['Tile_name'];tiles.append(key);allmeta[key]={'url':f['URL'],'geometry':json.loads(f.GetGeometryRef().ExportToJson())}
  print(name,tiles,flush=True)
  a,b=np.array(t.transform(*loc(0,0))),np.array(t.transform(*loc(1000,0)));c=np.array(t.transform(*loc(0,100)))
  crops.append({'name':name,'id':R['id'],'roi':ring,'sourceOrigin':a.tolist(),'sourceAlongPerM':((b-a)/1000).tolist(),'sourceAcrossPerM':((c-a)/100).tolist(),'width':R['width'],'tiles':tiles,'flip':i})
(d/'tiles.json').write_text(json.dumps({'study':crops,'source':allmeta},indent=1)+'\n')
