"""Build a Kensington preview update with no changes to the original archive."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import argparse,hashlib,json,re,shutil
p=argparse.ArgumentParser()
for name in ('original','source','runtime_receipt','launcher_template','instructions','out'):p.add_argument(name,type=Path)
p.add_argument('--preflight-only',action='store_true')
q=p.parse_args();out=q.out;out.mkdir()
native=json.loads(q.runtime_receipt.read_bytes())
assert native['complete'] or q.preflight_only
a=native['served'];h=lambda b:hashlib.sha256(b).hexdigest()
assert h(json.dumps(a,sort_keys=True).encode())==native['assets']
s=q.launcher_template.read_text().replace('V2_STATIC','V3_STATIC').replace('assets-v2.zip','assets-v3.zip')
s=re.sub(r"V3_STATIC='[^']+'","V3_STATIC='"+native['assets']+"'",s)
s=s.replace(" class Static(BaseHTTPRequestHandler):"," class Static(BaseHTTPRequestHandler):\n  protocol_version='HTTP/1.1'")
s=s.replace("self.send_header('Content-Range',f'bytes */{n}');self.end_headers()", "self.send_header('Content-Range',f'bytes */{n}');self.send_header('Content-Length','0');self.end_headers()")
(out/'play-v3.py').write_text(s)
shutil.copyfile(q.instructions,out/'START-HERE.txt')
assert h(q.original.read_bytes())=='18619ff8b4b51b9c821408604c5c49c3b355060323f00b528bcb563c6168c105'
with ZipFile(q.original)as old,ZipFile(out/'assets-v3.zip','x',compression=ZIP_DEFLATED,compresslevel=6)as part:
 before=json.loads(old.read('PROVENANCE.json'))['sha256PerFile'];revised=[]
 for k,sha in a.items():
  rel='sim/'+k
  if before.get(rel)==sha:continue
  f=q.source/'dist'/k
  if not f.exists():f=q.source/k
  b=f.read_bytes();assert h(b)==sha,f
  part.writestr(rel,b);revised.append(rel)
 part.writestr('ASSETS.json',json.dumps(a,sort_keys=True).encode())
with ZipFile(out/'PEI Flight Sim - Kensington V3 update.zip','x',compression=ZIP_DEFLATED)as z:
 for n in ('play-v3.py','START-HERE.txt','assets-v3.zip'):z.write(out/n,n)
print(json.dumps({'files':len(a),'changed':len(revised),'closure':native['assets']}))
