#!/usr/bin/env python3
"""Independent geographic stage census. No new source, only immutable outputs from the old pipeline."""
import math, json, hashlib, sys, collections
from pathlib import Path
w,d,repo=map(Path,sys.argv[1:4]); r=w/'baseline-replay'; policy=d/'AREAS.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def get(p,want):
 assert sha(p)==want,(p,want)
 return json.loads(p.read_bytes())
a=get(policy,'17754fd9969d7403330c1aae9b6a6dabca33dc908e29b95aff54f5c4c4e7a56a')
N=get(r/'locations.json','4f205c184e9ee9abfb26aff7737780e348dd68c338327f3959e3c784fb55d16c')
L=get(r/'lines.json','20891afa173acb36c54e6b598f480e8b3f4603da58f822e281404cbc4ab58de2')
q=get(r/'qualified.json','712316a797f0f009852db9ebe9c536fd02d486e47b2ed02b329e5defc22b8e72')
D=get(r/'drops.json','186b57e6d89240b60ab49ddc0dde4973a78ef59eaa5f7aed7336b39aa28ce8fe'); D=dict(D)
W=get(r/'way-refs.json','2cb707e249f240971c013ae154cd9bb103a54291fbd454dbed6a5e52632b1c76')
assert len(N)==2220 and len(L)==1550 and len(q)==462 and len(D)==1088
q0={k['way']:k for k in q}; assert not set(q0)&set(D) and set(q0)|set(D)==set(int(k['id']) for k in L)
NS={int(p['id']):p for p in N}; LS={int(p['id']):p for p in L}
assert all(len(W[l['id']])==len(l['line']) for l in L)
nb=collections.defaultdict(list)
for ℓ in L:
 s=W[ℓ['id']]
 for i,v in enumerate(s):
  if v in NS:nb[v].append((int(ℓ['id']),i,0<i<len(s)-1))
phi=math.radians(46.5); e=0.00669437999014; c=1-e*math.sin(phi)**2
mlon=6378137*math.pi/180*math.cos(phi)/math.sqrt(c); mlat=6378137*(1-e)*math.pi/180/c**1.5
delta=lambda a,b:((a[0]-b[0])*mlon,(a[1]-b[1])*mlat)
def circle_pose(p,w):
 dx,dz=delta(p,w['center']);return dx*dx+dz*dz<=w['radiusM']**2
def segment_pulse(p,q,w):
 a,b=delta(p,w['center']),delta(q,w['center'])
 dx=b[0]-a[0];dz=b[1]-a[1];h=dx*dx+dz*dz
 t=max(0,min(1,(-a[0]*dx-a[1]*dz)/h)) if h else 0.
 return (a[0]+t*dx)**2+(a[1]+t*dz)**2<=w['radiusM']**2
def style(x):return x.get('marking') or '(none)'
known={'lines','zebra','ladder'}
def original_axis_class(v):
 p=NS[v]; ts=nb[v]
 if not ts:return 'no declared footway/crossing way uses node ID'
 if all(not mid for i,_,mid in ts):return 'only endpoints'
 u=[(i,k)for i,k,inner in ts if inner]
 if not any(style(LS[i]) in known for i,k in u):return 'interior but linked ways give no supported style'
 s=[i for i,k in u if style(p)==style(LS[i])]
 if not s:return 'interior supported style but no agreement'
 if any(i in q0 for i in s):return 'original locks qualified'
 return 'eligible style pair originally rejected: '+','.join(sorted(set(D[i] for i in s)))
shipping=json.loads((repo/'data/odbl/mapped-crossings/selected.json').read_bytes())
held=json.loads((repo/'data/odbl/mapped-crossings/history.json').read_bytes())['held']
orig={r['way']for r in shipping}
exclude=orig|{int(i)for i in held}
assert len(orig)==22 and len(exclude)==25
owners=json.loads((repo/'tools/qa/mapped-crossings/geometry.json').read_text())
old={tuple(int(s) for s in k.split(',')):len(v['mappedPanels']) for k,v in owners.items()}
panels=collections.defaultdict(list)
def panel(w):
 L=w['nativeSegmentLength'];split=math.ceil(L/500);N=split*math.ceil((L/split)/28);h=L/N
 return [(*w['nrn'][:2],k) for k in range(N) if min((k+1)*h,w['span'][1])-max(k*h,w['span'][0])>-.4]
for x in q:
 for y in panel(x):panels[y].append(x['way'])
same_panel_hold={y for v in panels.values() if len(v)>1 for y in v}
assert same_panel_hold=={1444012860,1444012861}
def clean(q):
 for f in (NS[q['node']],LS[q['way']]):
  for k,v in f['other'].items():
   if ('colo' in k and v!='white') or 'artwork' in k or ('markings' in k and not 'colo' in k):return False
 return True
full=[]
for s in a['kings']:
 nodes=[p for p in N if circle_pose((p['lon'],p['lat']),s)]
 ways=[p for p in L if any(segment_pulse(u,v,s)for u,v in zip(p['line'],p['line'][1:]))]
 rawq=[p for p in q if circle_pose(p['sourceCoords'],s)]
 styleN=[v for v in nodes if style(v) in known]
 diagnostic=[(p,original_axis_class(int(p['id']))) for p in styleN]
 full.append({'window':s,'nodeStyles':dict(collections.Counter(style(v)for v in nodes)), 'simpleFootwayStyles':dict(collections.Counter(style(v)for v in ways)),
 'wayFrozenDropReasons':dict(collections.Counter(D.get(int(v['id']),'qualified')for v in ways)),
 'inWindowStrictQualified':len(rawq),'explicitStyleNodes':len(styleN),'explicitStyleNodeJoiningRoles':dict(collections.Counter(k for v,k in diagnostic)),
 'declaredSupportedWayDetails':[{'way':v['id'],'style':v['marking'],'exactAllProvinceRefsPointCount':len(W[v['id']]),
 'originalLock':D.get(int(v['id']),'qualified'),'literalCrossingNodeMembers':[{'node':n,'index':i,'style':style(NS[n]),'inThisCircle':circle_pose([NS[n]['lon'],NS[n]['lat']],s)}for i,n in enumerate(W[v['id']]) if n in NS]} for v in ways if style(v) in known]})
alt=[]
for s in a['nonKingsAlternateDiscovery']:
 rawq=[p for p in q if circle_pose(p['sourceCoords'],s)]
 new=[p for p in rawq if p['way'] not in exclude and p['way']not in same_panel_hold and clean(p) and not p['sourceWidth']]
 if s['id']=='summerside-centre-390':new=[p for p in new if not circle_pose(p['sourceCoords'],{'center':[-63.7867,46.3909],'radiusM':350})]
 tiles={}
 for w0 in new:
  k=tuple(w0['tileOwner'])
  ti=tiles.setdefault(k,[0,0]);ti[0]+=1;ti[1]+=len(panel(w0))
 alt.append({'window':s,'oldFullRegionStrictQualified':len(rawq),'priorPublishedRowsOverlap':sum(x['way'] in orig for x in rawq),
  'afterOldHoldsNoWidthAndWhiteSupportCount':len(new),'candidateSourceStylesOnly':dict(collections.Counter(style(v) if 'marking'in v else v['style'] for v in new)),
  'approxFullChordTileCapacityOnly':[{ 'tile':k,'newRows':v[0],'predictedNativePanelClaims':v[1],
   'existingAuthoritativeUsedSlots':old.get(k,0),'combinedIndicative':old.get(k,0)+v[1],'sameUnmodifiedLimit':12}for k,v in sorted(tiles.items())],
  'needsActualFiveHundredMetreTileMembership':'Counts use original unsplit chord geographic owner only, not a CPU or actual shader admission. Must rerun real nrn-panels with original guards.'})
look_e=max(p['sourceCoords'][0] for p in q)
print(json.dumps({'artifactIntent':'Read-only, no acquisition, no stage. Historical candidate lengths and exact graph in the signed original reduced source; no exact current traffic evidence.',
'authority':{'archiveSHA256':sha(w/'prince-edward-island-261101.osm.pbf'),'areaPrelockSHA256':sha(policy),'noRawSourceFetch':True,
'strictOriginalRows':len(q),'strictMaxEastLongitude':look_e},
'kingsTownReadout':full,'otherSourceDiscoveryOnly':alt},indent=2,ensure_ascii=False,sort_keys=True))
