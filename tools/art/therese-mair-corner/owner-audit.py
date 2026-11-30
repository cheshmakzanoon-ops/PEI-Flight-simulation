"""Independent historical signed-stock locator (no artwork or raw polygon export)."""
import gzip,hashlib,io,json,math,struct,sys,zipfile
from pathlib import Path
from osgeo import ogr,osr
ogr.UseExceptions()
P=Path(__file__).resolve().parent
base,oldzip,rolesdb=map(Path,sys.argv[1:])
H=lambda b:hashlib.sha256(b).hexdigest()
def pinned(f,digest):
 b=f.read_bytes();assert H(b)==digest,str(f);return json.loads(b)
civic=pinned(P/'inputs/CIVIC.json','76ca92f6a16196d1e5d853b28b21762b7db5224d1934b8237e813b2f86fb9065')
join=pinned(P/'inputs/CIVIC-OWNER-SOURCE-RECEIPT.json','df44ddd7e466d8342bffb37e55dfa7df12a44fe64d4ca207aaff6f3973f30473')
c,=civic['features'];assert c['attributes']=={'STREET_NO':20,'STREET_NM':'KENT ST','COMM_NM':'GEORGETOWN'}
c=c['geometry'];mx=76762.59317717304;my=111161.08375388647
def pr(x,y):return (x-c['x'])*mx,(c['y']-y)*my
def point(x,y):
 a=ogr.Geometry(ogr.wkbPoint);a.AddPoint_2D(x,y);return a
def polygon(o):
 g=ogr.Geometry(ogr.wkbPolygon)
 for xs in (o['footprint'],*(o.get('holes') or ())):
  r=ogr.Geometry(ogr.wkbLinearRing)
  for x,y in xs:r.AddPoint_2D(*pr(x,y))
  r.CloseRings();g.AddGeometry(r)
 return g

i=base/'public/world/buildings/index.json';j=json.loads(i.read_bytes());assert H(i.read_bytes())=='fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0'
pack=i.with_name(j['file']).read_bytes();assert H(pack)==j['sha256']=='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'
pool=[];candidate=None
for t in j['tiles']:
 a,b,x,y=t['bounds']
 if not (a-.001<=c['x']<=x+.001 and b-.001<=c['y']<=y+.001):continue
 w=pack[t['offset']:t['offset']+t['bytes']]
 assert H(w)==t['sha256']
 for r,o in enumerate(json.loads(gzip.decompress(w))['features']):
  g=polygon(o);d=g.Distance(point(0,0))
  if g.IsValid() and 0<=d<60:
   pool.append({'tile':t['id'],'row':r,'pointToOutlineM':d,'contains':g.Contains(point(0,0))})
   if t['id']=='q11220' and r==90:candidate=(t,o,g)
pool.sort(key=lambda x:x['pointToOutlineM'])
assert [(a['tile'],a['row'])for a in pool[:2]]==[('q11220',90),('q11220',182)]
assert 6.2209<pool[0]['pointToOutlineM']<6.2210 and 32.9924<pool[1]['pointToOutlineM']<32.9925
t,o,land=candidate;assert t['sha256']=='44a3bb73d0752c7c7416ced2240a7ec9d65756cbf1ec4cf1b988f02f2ca9a849'
z=oldzip.read_bytes()
assert H(z)=='c39fe4d569cc70090f14706b76a6626db03f1784e77988fe88225442e926f2bd'
with zipfile.ZipFile(io.BytesIO(z))as f:n,=[p for p in f.namelist() if p.endswith('_en.gpkg')]
g=ogr.Open('/vsizip/'+str(oldzip.resolve())+'/'+n);layer=g.GetLayerByName('NRN_PE_22_1_ROADSEG')
a=layer.GetSpatialRef();a.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
b=osr.SpatialReference();b.ImportFromEPSG(4326);b.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
T=osr.CoordinateTransformation(a,b)
classes={'Expressway / Highway':4,'Arterial':3,'Collector':2,'Ramp':2,'Local / Street':1,'Local / Strata':1,'Local / Unknown':1}
out=io.BytesIO();count=0;want={}
for e in layer:
 line=e.GetGeometryRef().Clone();line.Transform(T);line=line.Simplify(.000022)
 points=[]
 for x,y,*_ in line.GetPoints():
  p=(round((x+65)*100000),round((y-45)*100000))
  if not points or p!=points[-1]:points.append(p)
 if len(points)<2:continue
 u=classes.get(e['ROADCLASS'],0)|(8 if e['PAVSTATUS']=='Paved' else 0)|(16 if e['STRUCTTYPE']=='Bridge' else 0)
 out.write(struct.pack('>HB',len(points),u))
 for p in points:out.write(struct.pack('>II',*p))
 if e.GetFID() in [14585,14576,14609]:
  want[e.GetFID()]={'ordinal':count,'nid':e['NID'],'street':e['R_STNAME_C'],'rightRange':[e['R_HNUMF'],e['R_HNUML']],
                   'endpointsPacked':[points[0],points[-1]]}
 count+=1
road=b'PEIR'+struct.pack('>HI',1,count)+out.getvalue()
assert count==19465 and H(road)=='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1'
assert want[14585]['rightRange']==[20,20] and want[14585]['street']=='Kent St'
both=set(want[14585]['endpointsPacked'])&set(want[14576]['endpointsPacked'])&set(want[14609]['endpointsPacked']);assert len(both)==1
roles=ogr.Open(str(rolesdb));l=roles.GetLayer(0);l.SetAttributeFilter("osm_way_id='824276879'")
match,=l
h=match.GetGeometryRef().Clone();p=ogr.Geometry(ogr.wkbMultiPolygon)
for sub in h:
 q=ogr.Geometry(ogr.wkbPolygon)
 for row in sub:
  a=ogr.Geometry(ogr.wkbLinearRing)
  for x,y,*_ in row.GetPoints():a.AddPoint_2D(*pr(x,y))
  a.CloseRings();q.AddGeometry(a)
 p.AddGeometry(q)
assert p.IsValid();x=p.Intersection(land).GetArea();assert x>30
print(json.dumps({
 'publicSubject':'20 Kent Street, Georgetown, Mair Family Museum',
 'scope':'Unique strongest stock locator only; no actual dimensions, ownership or model mount',
 'primaryCivicSourceSHA256':H((P/'inputs/CIVIC.json').read_bytes()),
 'independentProvincialGeometrySummarySHA256':H((P/'inputs/CIVIC-OWNER-SOURCE-RECEIPT.json').read_bytes()),
 'currentAtlasSHA256':j['sha256'],'matchedTileWireSHA256':t['sha256'],'nearStockSummary':pool[:2],
 'oldRoofOutlineOnly':{'row':90,'count':len(o['footprint']),'areaM2':land.GetArea(),'oldHeightFieldM':o['height']},
 'modernCorridorAndParcel':{'exactModernNRNStreetTie':join['streetTie'],'nearestPEIFootprint':join['nearProvince'][0],
    'secondaryPotentialStockMerge':next(y for y in join['nearProvince'] if y['row']==109784)},
 'oldNRNDecodedSHA256':H(road),'knownKentStockHistorical':want[14585],
 'namedRichmondOldOrdinals':[want[14576]['ordinal'],want[14609]['ordinal']],
 'signedPackedIntersection':[list(a)for a in both],
 'ODbLCorroborationWithoutSemanticUse':{'datedWay':824276879,'derivativeDBSHA256':H(rolesdb.read_bytes()),
  'stockOverlapM2':x,'proportionOfMapped':x/p.GetArea(),'proportionOfAtlas':x/land.GetArea()},
 'declined':['transfer complete stock outline into model','align any opening, ridge axis, toe, yard or current palette','game placement'],
 'usesNoPhotographs':True,'sourcedPolygonsCopied':False,
},indent=2))
