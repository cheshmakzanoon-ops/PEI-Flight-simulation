"""Generate a small upgrade from the original archive and exact tested V2 closure."""
import argparse,hashlib,json
from pathlib import Path
from zipfile import ZIP_DEFLATED,ZipFile
p=argparse.ArgumentParser();p.add_argument('original',type=Path);p.add_argument('frozen',type=Path)
a=p.parse_args();D=a.frozen.resolve();here=Path(__file__).resolve().parent
h=lambda b:hashlib.sha256(b).hexdigest()
src=(D/'lifecycle-result-1200x760/receipt.json').read_bytes()
assert h(src)=='ab3327eefd35d3209795566accdc7d8677ca3b2344320d69cb054b8b84448c0c'
r=json.loads(src);assert r['complete']
assets=r['served'];changed=[]
with ZipFile(a.original)as old,ZipFile(here/'assets-v2.zip','x',compression=ZIP_DEFLATED,compresslevel=6)as part:
 before=json.loads(old.read('PROVENANCE.json'))['sha256PerFile']
 for k,sha in assets.items():
  rel='sim/'+k
  if before.get(rel)==sha:continue
  b=(D/'dist'/k).read_bytes()
  assert h(b)==sha
  part.writestr(rel,b);changed.append(rel)
 part.writestr('ASSETS.json',json.dumps(assets,sort_keys=True).encode())
with ZipFile(here/'PEI Flight Sim - Kensington V2 update.zip','x',compression=ZIP_DEFLATED,compresslevel=6)as answer:
 for n in ('play-v2.py','START-HERE.txt','assets-v2.zip'):answer.write(here/n,n)
print(json.dumps({'changedFiles':changed,'totalRuntimeFiles':len(assets)}))
