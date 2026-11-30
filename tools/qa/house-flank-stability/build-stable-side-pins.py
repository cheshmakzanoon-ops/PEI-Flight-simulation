"""Generate source-owned stable side intent, preserving original Chromium."""
from pathlib import Path
import hashlib,json,sys
p=Path(sys.argv[1])
def load(v,k):
 return {r['key']:r for r in json.loads((p/f'{v}-{k}.json').read_bytes())['rows']}
b=load('observedChromium','old')
other=[load('nativeNode','old'),load('independentHigh','old'),load('observedChromium','lowTie'),load('observedChromium','highTie')]
def choices(r):return r['front'],r['flank']
rows={k:choices(b[k]) for k in sorted(b) if any(choices(v[k])!=choices(b[k]) for v in other)}
assert len(b)==928 and rows['q032001/388']==(1,2)
(p/'stable-side-pins.json').write_text(json.dumps(rows,separators=(',',':'))+'\n')
print(len(rows),hashlib.sha256((p/'stable-side-pins.json').read_bytes()).hexdigest())
