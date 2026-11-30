"""Pack existing classified wall candidates without changing original geography."""
from pathlib import Path
from collections import defaultdict, Counter
import hashlib,json,re,struct,sys
C=Path(sys.argv[1]);d=Path(sys.argv[2])
r=json.loads((d/'PROVINCE-EXACT-ROLE-INTAKE.json').read_bytes())
asset=json.loads((C/'public/world/buildings/index.json').read_bytes())
assert r['sourceAEB']==asset['sha256']
index={q['id']:q for q in asset['tiles']}; grouped=defaultdict(list)
codes={'house':1,'residential':2,'row':3,'apartments':4,'school':5}
for row in r['rows']:
 k,n,role=row['tile'],row['ordinal'],codes[row['kind']]
 assert k!='q1200031' and 0<=n<index[k]['count'] and index[k]['sha256']==row['wire']
 grouped[k].append((n,role))
assert len(grouped)==r['districts'] and sum(map(len,grouped.values()))==r['count']
out=b'PEF1'+struct.pack('<BHI',1,len(grouped),r['count'])+bytes.fromhex(r['sourceAEB'])+bytes.fromhex(r['sourceODbL'])
for k,pairs in sorted(grouped.items()):
 assert re.fullmatch('q[0-3]{1,14}',k) and 0<len(pairs)<=index[k]['count']<8192 and len({n for n,t in pairs})==len(pairs)
 out+=bytes([len(k)])+k.encode()+struct.pack('<HH',index[k]['count'],len(pairs))+bytes.fromhex(index[k]['sha256'])
 out+=b''.join(struct.pack('<H',n<<3|t)for n,t in sorted(pairs))
with (d/'role-census.bin').open('xb')as f:f.write(out)
byRegion=Counter()
for k,a in grouped.items():
 q=index[k];lon=(q['bounds'][0]+q['bounds'][2])/2
 byRegion['west' if lon<-63.7 else 'central' if lon<-63.0 else 'east']+=len(a)
check={'format':'PEF1','bytes':len(out),'sha256':hashlib.sha256(out).hexdigest(),'rows':r['count'],'tiles':len(grouped),
 'largeGeographicBandsNotCounties':dict(byRegion),'sourceCandidateSha256':hashlib.sha256((d/'PROVINCE-EXACT-ROLE-INTAKE.json').read_bytes()).hexdigest(),
 'meaning':'Bounded original wall category candidates, not authenticated rendered meshes or playable art.'}
(d/'role-census.receipt.json').write_text(json.dumps(check,indent=2)+'\n')
print(json.dumps(check))
