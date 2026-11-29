from pathlib import Path
import json,math,collections,hashlib
D=Path('.');raw=json.loads((D/'qualified.json').read_text());nodes={int(q['id']):q for q in json.loads((D/'locations.json').read_text())};ways={int(q['id']):q for q in json.loads((D/'lines.json').read_text())}
def clean(q):
 for f in (nodes[q['node']],ways[q['way']]):
  for k,v in f['other'].items():
   if ('colo' in k and v!='white') or 'artwork' in k or ('markings' in k and not 'colo' in k):return False
 return True
assert hashlib.sha256((D/'colour-guard.md').read_bytes()).hexdigest()=='f5e79bcf08d51093be61802cd635b09bf41e47f2653c5d0bf9c55bb03ddd2744'
panels=collections.defaultdict(list)
for q in raw:
 L=q['nativeSegmentLength'];n=math.ceil(L/500)*math.ceil((L/math.ceil(L/500))/28);h=L/n
 for k in range(n):
  if min((k+1)*h,q['span'][1])-max(k*h,q['span'][0])>-.4:panels[(*q['nrn'][:2],k)].append(q)
bad={q['way']for rows in panels.values() if len(rows)>1 for q in rows};print('shared panel hold',sorted(bad))
pr=lambda a,b:math.hypot((a[0]-b[0])*76765,(a[1]-b[1])*111175)
cohorts=[('Northern Charlottetown',(-63.1182553499,46.2433207323),260),('Summerside waterfront',(-63.7867,46.3909),350),('Hunter River',(-63.35065736,46.3523806),450)]
selected=[]
for q in raw:
 if q['way'] in bad or not clean(q):continue
 for label,origin,rad in cohorts:
  if pr(q['sourceCoords'],origin)<rad:
   assert not q['sourceWidth'];q['cohort']=label;selected.append(q)
print('selected',len(selected),collections.Counter(q['cohort']for q in selected),collections.Counter(q['style']for q in selected));(D/'selected.json').write_text(json.dumps(selected,indent=1)+'\n')
