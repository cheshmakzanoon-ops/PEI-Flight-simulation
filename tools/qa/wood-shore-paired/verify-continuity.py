"""Additional route-continuity observation; three locked optical frames remain independent."""
from collections import Counter
import hashlib, json, math, sys
from pathlib import Path
r=Path(sys.argv[1]);raw=json.loads(r.read_bytes());assert raw['status'].startswith('CAPTURED')
trace=raw['ordinaryContinuity'];assert 5<len(trace)<1201
rows=[]
for q in trace:
 d=q['travelM'];c=q['productDraws'];phase=q['phase'];support=q['support']
 assert math.isfinite(d) and 0<=d<691
 assert c in (0,1) and (not rows or d>=rows[-1]['d']-1e-9)
 assert q['support'] in ['not-prepared','potential-visible','certified-offscreen']
 if support=='not-prepared':assert c==0 and 'maxClip' not in q
 else:
  m=q['maxClip'];assert len(m)==5 and all(math.isfinite(x) for x in m)
  assert (min(m)<-.12)==(support=='certified-offscreen')
 if c:assert phase=='mounted',q
 rows.append({'d':d,'c':c,'s':support,'phase':phase,'origin':'ordinary'})
joined=[]
for w in raw['windows']:
 s=w['record']['seat'].get('seal');n=int(s is not None)
 assert not s or s['actualProductGate']==1
 # The held QA sequence restores old stock, then its RAF ends by presenting
 # one more ordinary true product frame. Link this existing trace record;
 # do not count the intermediate QA re-renders as extra presented frames.
 partners=[e for e in rows if abs(e['d']-w['travel'])<1e-7]
 assert partners and all(e['c']==n for e in partners),('unmatched same-RAF live submit',w['travel'],n,partners)
 assert all((e['s']=='certified-offscreen')==w['clipGuard']['clipHidden'] for e in partners)
 joined.append({'sameRAFTravelM':w['travel'],'ordinaryActualSubmits':n,'matchedOrdinaryFrames':len(partners)})
assert rows[0]['d']<25 and rows[-1]['d']>=641
active=[i for i,e in enumerate(rows) if e['c']]
assert active
def spans(extract):
 out=[]
 for q in rows:
  k=extract(q)
  if out and out[-1]['key']==k:out[-1]['lastM']=q['d'];out[-1]['frames']+=1
  else:out.append({'key':k,'firstM':q['d'],'lastM':q['d'],'frames':1})
 return out
internal=[e['d'] for e in rows[min(active):max(active)+1] if not e['c'] and e['s']=='potential-visible']
missing=[e for e in rows if e['s']=='potential-visible' and not e['c']]
print(json.dumps({'rawSHA256':hashlib.sha256(r.read_bytes()).hexdigest(),'scope':'Continuity of the observed software-rendered neutral Chase route, distinct from pixel eligibility or a general smooth-FPS claim. These are actual ordinary GPU submits; the three locked measurements are aligned to the same genuinely presented RAFs and are not counted twice.',
 'ordinaryPresented':len(trace),'lockedComparisonFrames':len(raw['windows']),'lockedMatchedToLiveFrames':joined,
 'firstTravelM':rows[0]['d'],'lastTravelM':rows[-1]['d'],'maximumConsecutiveTravelGapM':max(y['d']-x['d'] for x,y in zip(rows,rows[1:])),
 'actualSubmitAndAbsentSpans':spans(lambda e:'submitted' if e['c'] else 'no-product-draw'),
 'conservativeFrustumSpans':spans(lambda e:e['s']),
 'possiblyVisibleButNoActualSubmit':{'count':len(missing),'phaseHistogram':dict(Counter(e['phase'] for e in missing)),'travelM':[e['d']for e in missing]},
 'possiblyVisibleAbsentBetweenTwoConfirmedSubmits':internal,
 'nativeSubmitPhaseInvariant':True,'caveat':'Potentially visible means no trivial whole-patch half-plane rejection using the captured geometry and frounded transforms. It does not assert that a visible stock sky sample exists, especially near the edge or when another opaque object occludes it.'},indent=2))
