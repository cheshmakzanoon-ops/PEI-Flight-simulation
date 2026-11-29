"""Independent fixed-radius discovery; uses the exact unmodified archived candidate semantics."""
from pathlib import Path
import hashlib,json,math,collections,sys
W,C,N=map(Path,sys.argv[1:4]);L=json.loads((W/'qualified.json').read_bytes())
assert len(L)==462
assert hashlib.sha256((W/'qualified.json').read_bytes()).hexdigest()=='712316a797f0f009852db9ebe9c536fd02d486e47b2ed02b329e5defc22b8e72'
D=C/'data/odbl/mapped-crossings'; old=json.loads((D/'selected.json').read_bytes())
hist=json.loads((D/'history.json').read_bytes())
existing={x['way'] for x in old}|set(map(int,hist['held']))
n={int(x['id']):x for x in json.loads((W/'locations.json').read_bytes())}
m={int(x['id']):x for x in json.loads((W/'lines.json').read_bytes())}
g=json.loads((W/'tile-geometry.json').read_bytes())
count={k:len(v['mappedPanels']) for k,v in g.items()}
def idx(q):
    L=q['nativeSegmentLength'];g=math.ceil(L/500);s=g*math.ceil((L/g)/28);h=L/s
    return [k for k in range(s) if min((k+1)*h,q['span'][1])-max(k*h,q['span'][0])>-.4]
assert all(idx(q) for q in L)
touch=collections.defaultdict(set)
for q in L:
    for k in idx(q):touch[(*q['nrn'][:2],k)].add(q['way'])
clash={v for xs in touch.values()if len(xs)>1 for v in xs}
civic=(-63.125295,46.233718)
radius=lambda x:math.hypot((x[0]-civic[0])*76765,(x[1]-civic[1])*111175)
def clean(q):
    return all(not (('colo'in k and v!='white')or 'artwork'in k or ('markings'in k and 'colo'not in k))
        for s in (n[q['node']],m[q['way']])for k,v in s['other'].items())
local=sorted((radius(q['sourceCoords']),q['way'],q)for q in L if radius(q['sourceCoords'])<330)
chosen=[];elig=[]
for r,w,q in local:
    owner=','.join(map(str,q['tileOwner']));d=len(idx(q))
    why='eligible'
    if w in existing:why='existing or historical visual hold'
    elif w in clash:why='shared original physical panel'
    elif not clean(q) or q['sourceWidth']:why='art/color/width exclusion'
    elif count.get(owner,0)+d>12:why='fixed tile physical cap'
    elif len(chosen)>=3:why='fixed scope cap (three ways)'
    else:
        q=dict(q);q['cohort']='Historic Charlottetown waterfront study'
        chosen.append(q);count[owner]=count.get(owner,0)+d;why='selected for source-only visibility'
    elig.append({'way':w,'node':q['node'],'datedStyle':q['style'],'civicDistanceM':r,'proposedPhysicalPanels':d,
      'geometryTileOwner':owner,'sourceCoords':q['sourceCoords'],'disposition':why})
(N/'selected-supplement.json').write_text(json.dumps(chosen,indent=2)+'\n')
(N/'source-audition.json').write_text(json.dumps({'scope':'Geographic source cohort only, no product render or contemporary marking status.',
 'qualifiersWholeProvince':len(L),'withinFixedCivic330M':len(local),'decisions':elig,
 'originalStockRows':len(old),'candidateRows':len(chosen),'tileSlotBudget':count},indent=2)+'\n')
print('geographic count',len(local)); print('source selected',[(q['style'],q['way'],q['sourceCoords'],q['nrn'])for q in chosen])
