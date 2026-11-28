"""Attach real draw vertex addresses to complete separately reconstructed, bit-identical source rows."""
from pathlib import Path
import collections,hashlib,json,sys
import numpy as np
capture,proof,reg=map(Path,sys.argv[1:4]);R=json.loads(capture.read_bytes());P=json.loads(proof.read_bytes());I=json.loads(reg.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(p,s,tail,n):
 assert s['file']==s['sha256']+tail and '/' not in s['file'];b=(p/s['file']).read_bytes();assert sha(b)==s['sha256'] and len(b)==s['bytes'];return np.frombuffer(b,dtype='<u4').reshape(-1,n)
def hits(whole,needle):
 if len(needle)>len(whole):return []
 starts=np.flatnonzero((whole[:len(whole)-len(needle)+1:3]==needle[0]).all(1))*3
 return [int(n) for n in starts if np.array_equal(whole[n:n+len(needle)],needle)]
def run(w,scores):
 out={};assert w['travel']==scores['travelM']
 for owner in ('parking','road'):
  a=w['seen'][owner]['atts'];old=load(capture.parent,a['position'],'.typed',3)[:,[0,2]];spans=[];park=None;allParts=[];allLayers=[]
  if owner=='parking':park=load(capture.parent,a['parkLayer'],'.typed',2);assert len(park)==len(old)
  for n,roster in enumerate(I['emitted']):
   kind=roster['kind']
   if not (kind.startswith(owner)):continue
   xz=load(reg.parent,roster['xz'],'.xz',2);assert len(xz)==roster['count'] and len(xz)%3==0
   rows=hits(old,xz);layer=None
   if park is not None:
    layer=load(reg.parent,roster['parkLayer'],'.park',2);assert len(layer)==len(xz);rows=[j for j in rows if np.array_equal(park[j:j+len(xz)],layer)];allParts.append(xz);allLayers.append(layer)
   if not rows and owner=='road':continue # must be exclusively the actual seated/unseated per row
   assert len(rows)==1,(owner,n,roster['id'],rows)
   first=rows[0];spans.append({'sourceRosterOrdinal':n,'id':roster['id'],'kind':kind,'firstVertex':first,'beyondVertex':first+len(xz),'xz':roster['xz']['sha256'],**({'parkLayer':roster['parkLayer']['sha256']} if layer is not None else {})})
  if owner=='parking':assert np.array_equal(np.concatenate(allParts),old) and np.array_equal(np.concatenate(allLayers),park)
  else:assert sorted(q['id'] for q in spans)==['2822','2841']
  physical=scores['sourceStage'][owner];rows=[];counts=collections.Counter();summary=collections.defaultdict(list);outside=[]
  for pt in physical['points']:
   tags=[]
   for h in pt['hits']:
    first=h['nativeTriangle']*3;matching=[q for q in spans if q['firstVertex']<=first and first+3<=q['beyondVertex']]
    if not matching:outside.append({'row':pt['row'],'nativeTriangle':h['nativeTriangle']});continue
    assert len(matching)==1;sp=matching[0];tags.append({'id':sp['id'],'sourceRosterOrdinal':sp['sourceRosterOrdinal'],'relativeTriangle':(first-sp['firstVertex'])//3,'triangle':h['nativeTriangle'],'topM':h['interpolatedTopM'],'onScreen':h['onScreen'],**({'alphaEdge':h['edgeSmoothstep']} if owner=='parking' else {})})
   if tags:
    rows.append({'row':pt['row'],'side':pt['side'],'hits':tags});seen=set((j['id'],j['sourceRosterOrdinal']) for j in tags)
    for id,i in seen:counts[(pt['side'],id,i)]+=1;summary[(pt['side'],id,i)].append(pt['row'])
  out[owner]={'positionSHA256':a['position']['sha256'],'nativeInputDrawVertices':len(old),'matches':spans,'addressedControlRows':len(rows),'summary':[{'side':s,'id':k,'piece':n,'n':c,'rows':summary[(s,k,n)]} for (s,k,n),c in sorted(counts.items())],'hitsOutsideAdmittedSpans':outside,'points':rows}
 return dict(travel=w['travel'],draws=out)
assert P['receiptSHA256']==sha(capture.read_bytes())
out={'scope':'Whole native upload bitwise source address. Physical plan containment and original screen projection only. Not frontmost visibility, reconstructed survey identities or a correction. Road ids are pinned binary row ordinals, not OSM IDs. Parking ids refer to linked ODbL source roster; duplicate multipolygon pieces retained independently.','receiptSHA':P['receiptSHA256'],'physicalScorerOutputSHA':sha(proof.read_bytes()),'registrySHA':sha(reg.read_bytes()),'inputFacts':{k:v for k,v in I.items() if k not in ['scope','emitted']},'windows':[run(w,p) for w,p in zip(R['windows'],P['windows'])]};print(json.dumps(out,indent=2))
