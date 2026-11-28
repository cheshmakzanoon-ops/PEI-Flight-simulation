"""Recover only the original check cell centres, never elevation fitting data."""
from pathlib import Path
import json,sys,math
from osgeo import osr
osr.UseExceptions();src=Path(sys.argv[1]);f=json.loads(src.read_bytes())
s,t=osr.SpatialReference(),osr.SpatialReference()
for q,n in [(s,3979),(t,4326)]:q.ImportFromEPSG(n);q.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
project=osr.CoordinateTransformation(s,t);a=6378137;e=6.69437999014e-3;r=math.pi/180;phi=46.5*r;b=1-e*math.sin(phi)**2;dx=a*r*math.cos(phi)/math.sqrt(b);dz=a*(1-e)*r/b**1.5
controls=[]
for i,row in enumerate(f['rows']):
 lon,lat,_=project.TransformPoint(*row[1:3]);controls.append({'i':i,'side':row[0],'xz':[(lon+63.2)*dx,(46.5-lat)*dz]})
assert len(controls)==66;print(json.dumps({'controls':controls},indent=2))
