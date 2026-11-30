import hashlib,json,math,sys
from pathlib import Path
from osgeo import ogr
D=Path(sys.argv[1])
h=lambda b:hashlib.sha256(b).hexdigest()
raw=(D/'EXTRACTED-PLAN.json').read_bytes()
j=json.loads(raw);assert len(j['positions'])==4 and [p['id'] for p in j['apiNodes']]==[11921082128,11921082129,11921082130,11921082131]
assert j['footway']==1285029105
assert j['stockRoads']=='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1'
assert j['stockAEB']=='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'
def poly(loops):
 g=ogr.Geometry(ogr.wkbPolygon)
 for ring in loops:
  a=ogr.Geometry(ogr.wkbLinearRing)
  for x,z in ring:a.AddPoint_2D(x,z)
  a.CloseRings();g.AddGeometry(a)
 if g.GetArea()<1e-7:return
 if not g.IsValid():
  g=g.MakeValid()
  assert g and not g.IsEmpty() and g.IsValid()
 return g
a=ogr.Geometry(ogr.wkbMultiPolygon)
houses=[p for r in j['buildingPolygons'] if (p:=poly(r['p']))]
roads=[p for r in j['roadTriangles'] if (p:=poly([r['p']]))]
def makeup(gs):
 # Union by accumulator, then buffered polygon includes the actual full
 # emitted XY lane, a hypothetical half-width, and a model-only reserve.
 f=None
 for q in gs:f=q.Clone() if f is None else f.Union(q)
 assert not f.IsEmpty() and f.IsValid()
 return f.Buffer(.8001,64)
red=makeup(roads);brown=makeup(houses);blocked=red.Union(brown);assert blocked and blocked.IsValid()
r0=Path(sys.argv[2]).read_bytes()
assert h(r0)=='2eda5e5ff70768895c827e3ec5747b1f3f5537e51d07733533058e50e3a6001e'
r=json.loads(r0);assert r['pins']['road']==j['stockRoads'] and r['pins']['building']==j['stockAEB']
assert r['pins']['walk']=='e2dce7c86c4b5cd45ea45fb92ed89c2ae504306e4349e1291e627a669630e384'
assert r['pins']['park']=='071f8b599e27afcda8a1924cb152135f342c47756de1667fea28c0fdbb294303'
assert r['pins']['trail']=='2848f6ba638caaaa7bcd9d355289aa6712e05148a433f57335eaa4d3639da1ab'
v=j['positions']; xmin=min(q[0]for q in v)-12; xmax=max(q[0]for q in v)+12
zmin=min(q[1]for q in v)-12; zmax=max(q[1]for q in v)+12
inside=lambda points:min(x for x,z in points)<=xmax and max(x for x,z in points)>=xmin and min(z for x,z in points)<=zmax and max(z for x,z in points)>=zmin
side_counts={'walk':0,'trail':0,'parking':0}
for label in ('walk','trail'):
 for row in r[label]:
  if len(row['points'])<2 or not inside(row['points']):continue
  L=ogr.Geometry(ogr.wkbLineString)
  for xx,zz in row['points']:L.AddPoint_2D(xx,zz)
  assert 0.2<row['width']<15
  # Overreserve one full original stored width. No new boundary claim
  # about old joins/caps, still safe if width convention differs.
  g=L.Buffer(.8001+row['width'],64)
  blocked=blocked.Union(g);side_counts[label]+=1
for row in r['parking']:
 for g in row['rings']:
  if not inside(g[0]):continue
  shape=poly(g)
  if shape:blocked=blocked.Union(shape.Buffer(.8001,64));side_counts['parking']+=1
assert blocked.IsValid()
def line(p,q):
 l=ogr.Geometry(ogr.wkbLineString);l.AddPoint_2D(*p);l.AddPoint_2D(*q);return l
def lines(g):
 if g.IsEmpty():return []
 if g.GetGeometryType()==ogr.wkbLineString:return [g]
 if g.GetGeometryName() in ('MULTILINESTRING','GEOMETRYCOLLECTION'):
  return [q for i in range(g.GetGeometryCount())for q in lines(g.GetGeometryRef(i))]
 return []
def spans(union,l,p,q,S,L):
 e=[q[i]-p[i]for i in [0,1]]
 def at(a):
  px=[a[i]-p[i]for i in [0,1]]
  t=sum(x*y for x,y in zip(px,e))/L**2
  assert -1e-8<=t<=1+1e-8
  assert abs(px[0]*e[1]-px[1]*e[0])/L<2e-8
  return S+min(1,max(0,t))*L
 out=[]
 for b in lines(l.Difference(union)):
  p0,p1=at(b.GetPoint(0)),at(b.GetPoint(b.GetPointCount()-1))
  if abs(p0-p1)>1e-7:out.append([min(p0,p1),max(p0,p1)])
 return sorted(out)
p=j['positions'];rows=[];S=0
for k,(x,y)in enumerate(zip(p,p[1:])):
 L=math.dist(x,y);L0=line(x,y)
 drops=spans(blocked,L0,x,y,S,L)
 road=spans(red,L0,x,y,S,L)
 rows.append({'index':k,'fullOriginalM':[S,S+L],'fullChordLengthM':L,'strictOriginalOwnersIntervalsM':drops,
 'roadOnlyIntervalsM':road,'retainedPlanLengthM':sum(b-a for a,b in drops),
 'fragmentCount':len(drops),'sourceNodes':[j['apiNodes'][k]['id'],j['apiNodes'][k+1]['id']]})
 S+=L
def nodes(r):
 a=[{'osmWay':x['id'],'kind':x['kind'],'name':x['name'],'crossingTag':x['crossing']} for x in r['facts']if x['id']!=j['footway']]
 return {'node':r['id'],'registeredSharedWith':a,'hasDistinctTaggedCrossingWay':any(x['kind']=='footway' and x['crossing'] for x in a)}
r={'scope':'Literal source topology and original-geometry 2D exclusions; no curb, measured width, grade, realistic connection or in-flight/crosswalk claim',
 'oldPeerSource':h(r0),'sourcePeerCounts':side_counts,'inputReceipt':h(raw),'currentSource':j['source'],'footway':j['footway'],'fullLengthM':S,'wayEndpointsAndJunctions':[nodes(r)for r in j['apiNodes']],
 'signedOldRoadTrianglesUsed':len(roads),'sameSourceOldPolys':len(houses),'matchedOldAEBTiles':j['used'],
 'widthHypothesisM':1.35,'reserveM':.125,'computationalExtraM':.0001,'perOriginalChord':rows,
 'stillHeld':'Actual peer per-draw appearance/contact, local grade joins, actual curb/crossings, north connection, any player output.'}
out=D/'BROADWAY-PROTECTED-CONTINUATIONS.json'
with out.open('x')as f:f.write(json.dumps(r,indent=2)+'\n')
print(json.dumps(r,indent=2));print(h(out.read_bytes()))
