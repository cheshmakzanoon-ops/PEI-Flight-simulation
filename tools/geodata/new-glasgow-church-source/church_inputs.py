"""Paired 2020 NRCan-only vertical witness for the older New Glasgow church plan."""
from pathlib import Path
from osgeo import gdal,ogr,osr
import numpy as np
import hashlib,gzip,json,sys,math
gdal.UseExceptions();osr.UseExceptions();ogr.UseExceptions()
def read_inputs(root,art,study):
 sha=lambda x:hashlib.sha256(x).hexdigest()
 plan=json.loads((study/'prelock.json').read_text())
 dem=[];wire=[]
 x,y,n,m=plan['windowE0N0ColsRows']
 for kind in ('dtm','dsm'):
  assert sha((study/(kind+'.head')).read_bytes())==plan[kind+'Header']
  p=study/('2020-'+kind+'.tif');f=gdal.Open(str(p));r=f.ReadAsArray().astype('<f4')
  assert f.GetGeoTransform()==(x,1,0,y,0,-1) and f.GetSpatialRef().GetAuthorityCode(None)=='3979'
  assert r.shape==(m,n)
  dem.append(r);wire.append(sha(r.tobytes()))
 land,roof=dem;h=roof-land;valid=np.isfinite(h)&(land>-32000)&(roof>-32000)
 a=root/'public/world/buildings';j=json.loads((a/'index.json').read_text());k=next(v for v in j['tiles'] if v['id']=='q03310')
 with (a/j['file']).open('rb') as f:f.seek(k['offset']);b=f.read(k['bytes'])
 assert sha(b)==k['sha256']==plan['stockCompressedBuildingTile']
 stockrow=json.loads(gzip.decompress(b))['features'][90]
 qs=next(q for q in json.loads((art/'footprints-617.geojson').read_text())['features'] if q['properties']['OBJECTID_1']==60860)
 assert qs['properties']['SOURCEDATE'] is None
 assert sha(json.dumps(qs['geometry'],sort_keys=True,separators=(',',':')).encode())=='6e1cacc325929108de49ef5dd73aeb8b59f92646d80e28e3a5ee90edcde7200b'
 p,q=osr.SpatialReference(),osr.SpatialReference()
 for s,i in [(p,4326),(q,3979)]:s.ImportFromEPSG(i);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 t=osr.CoordinateTransformation(p,q)
 def polygon(seq):
  o=ogr.Geometry(ogr.wkbPolygon)
  for ring in seq:
   r=ogr.Geometry(ogr.wkbLinearRing)
   for l,h in ring:
    u,v,*_=t.TransformPoint(l,h);r.AddPoint_2D(u,v)
   r.CloseRings();o.AddGeometry(r)
  assert o.IsValid()
  return o
 old,new=polygon([stockrow['footprint']]),polygon(qs['geometry']['coordinates'])
 assert .60<old.Intersection(new).Area()/old.Union(new).Area()<.64
 both=old.Union(new)
 return {k:v for k,v in locals().items() if k in ('plan','x','y','n','m','land','roof','h','valid','old','new','both','wire','stockrow','sha')}
