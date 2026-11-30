"""Independently reject reverse competition against ALL signed original roofs."""
import gzip,hashlib,json,sys
from collections import Counter
from pathlib import Path
from osgeo import ogr
ogr.UseExceptions()
D,C=map(Path,sys.argv[1:])
H=lambda b:hashlib.sha256(b).hexdigest()
raw=(D/'PROVINCE-EXACT-ROLE-INTAKE.json').read_bytes();data=json.loads(raw)
byid={r['mappedID']:r for r in data['rows']};assert len(byid)==len(data['rows'])
d=ogr.Open(str(D/'buildings.gpkg'));l=d.GetLayer(0)
registry={}
for f in l:
 name=f['osm_way_id'] or 'r'+str(f['osm_id'])
 if name not in byid:continue
 g=f.GetGeometryRef().Clone()
 assert g.IsValid()and g.GetArea()>0 and name not in registry
 registry[name]=(g.GetEnvelope(),g.GetArea(),g)
assert registry.keys()==byid.keys()
def share(a,b):return max(0.,min(a[1],b[1])-max(a[0],b[0]))*max(0.,min(a[3],b[3])-max(a[2],b[2]))
def gpoly(r):
 p=ogr.Geometry(ogr.wkbPolygon)
 for points in (r['footprint'],*(r.get('holes')or[])):
  if len(points)<3:return
  ring=ogr.Geometry(ogr.wkbLinearRing)
  for x,y in points:ring.AddPoint_2D(x,y)
  ring.CloseRings();p.AddGeometry(ring)
 return p
owner=C/'public/world/buildings';index=json.loads((owner/'index.json').read_bytes());pack=(owner/'tiles.pack').read_bytes()
assert H(pack)==index['sha256']==data['sourceAEB']
bad={};tests=0
for q in index['tiles']:
 left,bottom,right,top=q['bounds'];bound=(left-.003,right+.003,bottom-.003,top+.003)
 near=[(name,*sep)for name,sep in registry.items()if share(bound,sep[0])]
 if not near:continue
 p=pack[q['offset']:q['offset']+q['bytes']];assert H(p)==q['sha256']
 for i,old in enumerate(json.loads(gzip.decompress(p))['features']):
  if len(old['footprint'])<3:continue
  oldP=gpoly(old)
  if not oldP or oldP.IsEmpty():continue
  e=oldP.GetEnvelope()
  for name,edge,area,osm in near:
   if not share(e,edge)>.2*area or (q['id']==byid[name]['tile']and i==byid[name]['ordinal']):continue
   g=oldP
   if not oldP.IsValid():
    g=oldP.MakeValid()
   if not g or g.IsEmpty():continue
   tests+=1
   overlap=g.Intersection(osm).GetArea()/area
   if overlap>.2:
    bad.setdefault(name,[]).append({'otherTile':q['id'],'otherOrdinal':i,'mapOverlap':round(overlap,6)})
good=[r for r in data['rows']if r['mappedID']not in bad]
report={'candidateSource':H(raw),'atlas':data['sourceAEB'],'minReverseMapOverlapExclusion':.2,'exactIntersections':tests,
 'input':len(byid),'unambiguous':len(good),'rejected':bad,'confirmedRoles':dict(Counter(r['kind']for r in good))}
(D/'REVERSE-PROVINCE-RESULT.json').write_text(json.dumps(report,indent=2)+'\n')
(D/'ROLE-INTAKE-UNAMBIGUOUS.json').write_text(json.dumps({**data,'rows':good,'count':len(good),
 'districts':len({r['tile']for r in good}),'candidatesByKind':report['confirmedRoles'],'reverseScreenSha256':H((D/'REVERSE-PROVINCE-RESULT.json').read_bytes())},
 separators=(',',':')))
print({k:v for k,v in report.items()if k!='rejected'},'rejected',len(bad))
