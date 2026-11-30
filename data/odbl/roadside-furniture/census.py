"""Audit a frozen ODbL PEI extract, not a sign/location installation."""
from osgeo import gdal
from collections import Counter
from pathlib import Path
import hashlib,json,sys
gdal.UseExceptions()
p=Path(sys.argv[1]);expected='a194019961a640669474f9679a23a8fb9a7522d3ff08f0852e61c4d20d6d4bd7'
assert hashlib.sha256(p.read_bytes()).hexdigest()==expected
gdal.SetConfigOption('OGR_INTERLEAVED_READING','YES')
gdal.SetConfigOption('OSM_CONFIG_FILE',str(Path(__file__).with_name('point-osm.ini')))
d=gdal.OpenEx(str(p),gdal.OF_VECTOR|gdal.OF_READONLY);q=d.GetLayerByName('points')
q.SetAttributeFilter("traffic_sign IS NOT NULL OR highway IN ('stop','give_way','traffic_signals','street_lamp')")
l=[]
while True:
 v=d.GetNextFeature()
 a,layer=v[:2]
 if a is None:break
 if layer.GetName()!='points':continue
 z=a.GetGeometryRef();assert z.GetGeometryName()=='POINT'
 fields=['osm_id','highway','traffic_sign','direction','traffic_sign:direction','traffic_signals:direction','other_tags']
 f={}
 for k in fields:
  if a.GetFieldIndex(k)<0:continue
  v=a.GetField(k)
  if v is not None:f[k]=v
 f['ll']=[round(z.GetX(),7),round(z.GetY(),7)]
 l.append(f)
l.sort(key=lambda a:int(a['osm_id']))
h=Counter(a.get('highway','(none)')for a in l)
s=Counter(a['traffic_sign']for a in l if 'traffic_sign'in a)
u=Counter((a.get('highway','(none)'),a.get('traffic_sign'))for a in l if 'direction'in a or 'traffic_sign:direction'in a or 'traffic_signals:direction'in a)
out={'inputSHA256':expected,'editTimestamp':'2026-11-01T21:21:36Z','scope':'Historical database node roles. No interpretation as installed hardware, sign or driver guidance.',
 'summary':{'allPoints':len(l),'highwayNodes':dict(h),'trafficSignValues':dict(s),'directioned':[[a,b,v]for (a,b),v in sorted(u.items(),key=lambda q:str(q[0]))]},
 'sources':'OpenStreetMap contributors; ODbL 1.0; Geofabrik PEI region archived extract.',
 'rows':l}
print(json.dumps(out,indent=2,sort_keys=True))
