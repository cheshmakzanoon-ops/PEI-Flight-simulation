"""Recreate the exact optional adapter inputs from checked published evidence."""
from pathlib import Path
from hashlib import sha256
import tarfile, gzip, json, sys

def digest(x):return sha256(x).hexdigest()
origin=Path(__file__).resolve().parent
t,dst=map(Path,sys.argv[1:])
plan=json.loads((origin.parent/'evidence/NEUTRAL-FIXED-ORIGINAL-BANK.json').read_bytes())
assert digest(t.read_bytes())==(origin/'Q797-ARCHIVE.sha256').read_text().strip()
dst.mkdir(parents=False,exist_ok=False)
with tarfile.open(t,'r:gz') as z:
 def fixed(name):return z.extractfile('input/'+name).read()
 for k,e in plan['roadOld'].items():
  b=fixed('road-position.bin' if k=='position' else 'combined-'+k+'.bin')[:e['bytes']]
  assert len(b)==e['bytes'] and digest(b)==e['sha256']
  (dst/e['file']).write_bytes(b)
 for k,e in plan['ground'].items():
  b=gzip.decompress((origin/'art/16-16-uv.bin.gz').read_bytes()) if k=='uv' else fixed(e['file'])
  assert len(b)==e['bytes'] and digest(b)==e['sha256']
  (dst/e['file']).write_bytes(b)
