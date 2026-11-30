"""Restore the three original binary objects in a writable scratch copy."""
import hashlib,json,re
from pathlib import Path

ROOT=Path(__file__).resolve().parent
PACK=ROOT/'sealed-binary'
def sha(value):return hashlib.sha256(value).hexdigest()
def require(ok,msg):
 if not ok:raise RuntimeError(msg)

def main():
 manifest=json.loads((PACK/'manifest.json').read_text())
 expected={'east-193-inset-sheltered-course.glb','prior/east-193-inset-weathered.glb','wall-base.png'}
 require(set(manifest)==expected,'unexpected restoration inventory')
 declared={}
 for x in (ROOT/'OUTPUT.sha256').read_text().splitlines()+(ROOT/'prior/OUTPUT.sha256').read_text().splitlines():
  h,n=x.split('  ',1)
  if n not in declared:declared[n]=h
 require(all(declared.get(Path(k).name if k.startswith('prior/')else k)==d['sha256']for k,d in manifest.items()),'declared output hash differs')
 decoded={}
 for output,d in manifest.items():
  target=ROOT/output
  require(target.parent.resolve().is_relative_to(ROOT)and not target.is_symlink(),'unsafe target path')
  parts=[]
  for p in d['pieces']:
   name=p['file'];require(re.fullmatch(r'[a-z0-9-]+[.]\d{2}[.]part',name),'unsafe chunk path')
   f=PACK/name;require(not f.is_symlink()and f.is_file(),'chunk is not a regular file');b=f.read_bytes()
   require(len(b)==p['bytes']and sha(b)==p['sha256'],'invalid binary chunk')
   parts.append(b)
  b=b''.join(parts);require(len(b)==d['bytes']and sha(b)==d['sha256'],'reassembled object hash differs')
  require(not target.exists()or( target.is_file()and sha(target.read_bytes())==d['sha256']),'will not replace a different file')
  decoded[target]=b
 for target,b in decoded.items():
  if not target.exists():
   with target.open('xb')as out:out.write(b)
  print(sha(b),target.relative_to(ROOT))
if __name__=='__main__':main()
