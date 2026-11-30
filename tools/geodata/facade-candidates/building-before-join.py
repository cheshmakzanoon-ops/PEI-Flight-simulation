"""Independent province-wide original footprint type joins; not art/deployment."""
import collections,gzip,hashlib,json,math,sys
from pathlib import Path
from osgeo import ogr
ogr.UseExceptions()
D,C,P=map(Path,sys.argv[1:])
H=lambda b:hashlib.sha256(b).hexdigest()
map_hash=H(P.read_bytes())
assert map_hash=='a194019961a640669474f9679a23a8fb9a7522d3ff08f0852e61c4d20d6d4bd7'
a=C/'public/world/buildings';source=json.loads((a/'index.json').read_bytes());wire=(a/'tiles.pack').read_bytes()
assert H(wire)==source['sha256']
older=json.loads(gzip.decompress((C/'data/residential-architecture/native-window-houses.json.gz').read_bytes()))
old_ids={(r['tile'],r['i'])for r in older}
roles=ogr.Open(str(D/'buildings.gpkg'));layer=roles.GetLayer(0)
FAMILIES={'house':'house','detached':'house','semidetached_house':'house','terrace':'row','apartments':'apartments',
          'residential':'residential','school':'school','kindergarten':'school'}
def inside(b,c):return b[0]<=c[1] and c[0]<=b[1] and b[2]<=c[3] and c[2]<=b[3]
def area_overlap_bounds(a,b):return max(0.,min(a[1],b[1])-max(a[0],b[0]))*max(0.,min(a[3],b[3])-max(a[2],b[2]))
def poly(rec):
 p=ogr.Geometry(ogr.wkbPolygon)
 for points in (rec['footprint'],*(rec.get('holes')or[])):
  ring=ogr.Geometry(ogr.wkbLinearRing)
  for x,y in points:ring.AddPoint_2D(x,y)
  ring.CloseRings();p.AddGeometry(ring)
 return p
def settle(f,kind,area):
 h=f['height']
 if not math.isfinite(h) or h<2.4:return False
 if kind in ('house','residential'):return h<=13 and 34<=area<=650
 if kind=='row':return h<=15 and 85<=area<=900
 if kind=='apartments':return h<=26 and 86<=area<=2700
 if kind=='school':return h<=22 and area>=160
 return False
aa=6378137;ee=6.69437999014e-3;phi=math.radians(46.5);tt=1-ee*math.sin(phi)**2
lonM=aa*math.pi/180*math.cos(phi)/math.sqrt(tt)
latM=aa*(1-ee)*math.pi/180/tt**1.5
record=[];stats=collections.Counter();support=collections.Counter()
for q in source['tiles']:
 k=q['id']
 if k in ('q1200031',):continue # all previously held Gower/Parkdale separate
 left,bottom,right,top=q['bounds']
 layer.SetSpatialFilterRect(left-.001,bottom-.001,right+.001,top+.001);layer.ResetReading()
 rows=[]
 for f in layer:
  g=f.GetGeometryRef()
  if not g or not g.IsValid()or g.IsEmpty()or g.GetArea()<=1e-10:continue
  exact=g.Clone()
  rows.append((exact.GetEnvelope(),exact.GetArea(),exact,f['building'],f['osm_way_id'] or 'r'+str(f['osm_id'])))
 if not rows:continue
 part=wire[q['offset']:q['offset']+q['bytes']];assert H(part)==q['sha256']
 for i,r in enumerate(json.loads(gzip.decompress(part))['features']):
  if (k,i)in old_ids or len(r['footprint'])<3:continue
  p=poly(r);aa=p.GetArea();e=p.GetEnvelope()
  if aa<4e-9 or len(r.get('holes')or[]) or not p.IsValid():continue
  got=[]
  for bbox,bb,g,cat,ident in rows:
   if not inside(e,bbox) or area_overlap_bounds(e,bbox)<aa*.18:continue
   m=p.Intersection(g).GetArea()
   if m/aa<.18:continue
   got.append((m,bb,g,cat,ident))
  if not got:continue
  got.sort(key=lambda a:-a[0]);m,bb,g,cat,ident=got[0]
  kind=FAMILIES.get(cat)
  if not kind:continue
  region=aa*lonM*latM
  if not settle(r,kind,region):continue
  if len(got)>1 and got[1][0]/aa>.20:
   stats['competing mapped cover']+=1;continue
  iou=m/(aa+bb-m)
  if iou<.84 or m/aa<.90 or m/bb<.90:
   stats['shape support']+=1;continue
  a0,b0=p.Centroid().GetPoint_2D();a1,b1=g.Centroid().GetPoint_2D()
  delta=math.hypot((a0-a1)*lonM,(b0-b1)*latM)
  if delta>1.4:
   stats['centre reason']+=1;continue
  support[kind]+=1
  record.append({'tile':k,'ordinal':i,'kind':kind,'mapsourceKind':cat,'mappedID':ident,'wire':q['sha256'],
    'heightM':r['height'],'areaM2':round(region,3),'iou':round(iou,6),'coverage':[round(m/aa,6),round(m/bb,6)],'offsetM':round(delta,6)})
counts=collections.Counter(r['mappedID']for r in record)
records=[r for r in record if counts[r['mappedID']]==1]
tot=collections.Counter(r['kind']for r in records)
out={'scope':'additional strongly typed old AEB plans only, not current openings, cladding, floor count, silhouette improvement or optical support',
 'sourceODbL':map_hash,'sourceAEB':source['sha256'],'sourceStrictMinimum':[.84,.90,.90,1.4],
 'excludedExistingSurveyHomes':len(old_ids),'count':len(records),'candidatesByKind':dict(tot),'otherRejections':dict(stats),
 'districts':len({r['tile']for r in records}),'rows':records}
with (D/'PROVINCE-EXACT-ROLE-INTAKE.json').open('x')as f:json.dump(out,f,separators=(',',':'))
print({k:v for k,v in out.items()if k!='rows'})
