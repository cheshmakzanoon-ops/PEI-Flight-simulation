"""Additional enforceable gate: prose lock's >80% support in each width/station quarter. Never weakens original."""
import json,sys,hashlib
from pathlib import Path
d=Path(sys.argv[1]);r=json.loads((d/'blind.json').read_text());o={}
for n,pairs in r['ends'].items():
 o[n]=[]
 for p in pairs:
  r0=min(min(rate)for x in p['boxes'] if 'quarters'in x for _,rate in x['quarters']);o[n].append({'minBrightQuarterCellFraction':r0,'ordinaryBlind':p['pass'],'strictQuarterPass':r0>=.8,'spatialAcceptance':p['pass'] and r0>=.8})
(d/'quarters.json').write_text(json.dumps(o,indent=1)+'\n')
