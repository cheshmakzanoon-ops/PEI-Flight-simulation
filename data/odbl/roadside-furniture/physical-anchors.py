"""Separate mapped lamp anchors from traffic-control nodes and unknown signs."""
from pathlib import Path
import re,sys,json,math,hashlib
from collections import Counter
p=Path(sys.argv[1]);data=p.read_bytes();r=json.loads(data)
assert r['inputSHA256']=='a194019961a640669474f9679a23a8fb9a7522d3ff08f0852e61c4d20d6d4bd7'
rows=r['rows'];assert len(rows)==493 and len({x['osm_id']for x in rows})==len(rows)
def metadata(tags):
 # OGR default hstore quoting. Keep only declared object family,
 # not text or names in omitted metadata.
 return dict(re.findall(r'"([a-z_]+)"=>"([a-z_]+)"',tags or ''))
def closed_number(v):
 if v is None or not re.fullmatch(r'(?:0|[1-9][0-9]{0,2})(?:\.[0-9]+)?',v):return
 n=float(v)
 return n if math.isfinite(n) and 0<=n<360 else None
allowed={'high_mast','floodlight','lantern','floodlight_fixture'}
explicit=[];lamp=[];anchors=[]
for a in rows:
 ll=a['ll'];assert len(ll)==2 and -64.6<=ll[0]<=-61.6 and 45.85<=ll[1]<=47.2
 tag=a.get('traffic_sign','')
 if tag:
  d=closed_number(a.get('traffic_sign:direction',a.get('direction')))
  explicit.append({'id':a['osm_id'],'type':tag,'anchor':ll,'azimuthDegrees':d,
    'sourceScope':'candidate post tag; no independent optical support location or actual sign assembly yet'})
 if a.get('highway')!='street_lamp':continue
 v=metadata(a.get('other_tags')).get('street_lamp')
 family=v if v in allowed else 'unclassified'
 kind={'id':a['osm_id'],'anchor':ll,'modelType':family}
 lamp.append(kind)
 if family!='unclassified':anchors.append(kind)
print(json.dumps({'sourceExtractSHA256':r['inputSHA256'],'sourceCensusSHA256':hashlib.sha256(data).hexdigest(),
 'scope':'Dated OpenStreetMap source anchors only. No current physical post, traffic control operation, as-built dimensions, visual model, release or navigation claim.',
 'lampFamilies':dict(Counter(x['modelType']for x in lamp)),
 'lampCandidateAnchors':lamp,'explicitTrafficSignTaggedNodes':explicit,
 'logicalStopOrYieldNodes':sum(x.get('highway')in ('stop','give_way')for x in rows),
 'logicalTrafficSignalNodes':sum(x.get('highway')=='traffic_signals'for x in rows),
 'narrowTypedLampProposals':anchors},indent=2,sort_keys=True))
