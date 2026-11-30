"""Build a local Kensington V4 update against the exact original archive."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import argparse,hashlib,json,re
p=argparse.ArgumentParser()
for name in ('original','source','v3_manifest_zip','launcher_template','out'):p.add_argument(name,type=Path)
q=p.parse_args();out=q.out;out.mkdir()
h=lambda b:hashlib.sha256(b).hexdigest()
assert h(q.original.read_bytes())=='18619ff8b4b51b9c821408604c5c49c3b355060323f00b528bcb563c6168c105'
with ZipFile(q.v3_manifest_zip)as v3:
 prior=json.loads(v3.read('ASSETS.json'))
# Carry the tested V3 public inputs, not public files that entered a different
# unrelated local checkout since that build.
a={k:v for k,v in prior.items() if not k.startswith('assets/') and k!='index.html'}
made={str(f.relative_to(q.source/'dist')):f for f in (q.source/'dist').rglob('*')if f.is_file()}
for k,f in made.items():
 assert k=='index.html' or k.startswith('assets/')
 a[k]=h(f.read_bytes())
closure=h(json.dumps(a,sort_keys=True).encode())
s=q.launcher_template.read_text().replace('V3_STATIC','V4_STATIC').replace('assets-v3.zip','assets-v4.zip')
s=re.sub(r"V4_STATIC='[^']+'","V4_STATIC='"+closure+"'",s)
s=s.replace("URL_QUERY='?departure=kensington-broadway-low&kensingtonEnvelope={}&sceneryObserver'",
"""URL_QUERY='?departure=kensington-broadway-low&terrainLookout=port&portBuildings={}&sceneryObserver'
BROADWAY='?departure=kensington-broadway-low&kensingtonEnvelope=1&sceneryObserver'""")
s=s.replace(" a=p.parse_args()"," p.add_argument('--broadway',action='store_true',help='Open the previous Broadway detail pass')\n a=p.parse_args()\n if a.broadway and a.original_building:p.error('Choose one preview option.')")
s=s.replace("  url=f'http://127.0.0.1:{server.server_port}/'+URL_QUERY.format(0 if a.original_building else 1)",
"  url=f'http://127.0.0.1:{server.server_port}/'+(BROADWAY if a.broadway else URL_QUERY.format(0 if a.original_building else 1))")
(out/'play-v4.py').write_text(s)
(out/'START-HERE.txt').write_bytes((q.source/'START-HERE.txt').read_bytes())
with ZipFile(q.original)as old,ZipFile(out/'assets-v4.zip','x',compression=ZIP_DEFLATED,compresslevel=6)as part:
 before=json.loads(old.read('PROVENANCE.json'))['sha256PerFile'];revised=[]
 for k,sha in sorted(a.items()):
  path='sim/'+k
  if before.get(path)==sha:continue
  f=made.get(k)or(q.source/k)
  if not f.exists(): f=q.source/'public'/k
  data=f.read_bytes();assert h(data)==sha,f
  part.writestr(path,data);revised.append(path)
 part.writestr('ASSETS.json',json.dumps(a,sort_keys=True).encode())
with ZipFile(out/'PEI Flight Sim - Kensington V4 update.zip','x',compression=ZIP_DEFLATED)as z:
 for n in ('play-v4.py','START-HERE.txt','assets-v4.zip'):z.write(out/n,n)
print(json.dumps({'files':len(a),'changed':len(revised),'closure':closure,'archiveSHA256':h((out/'PEI Flight Sim - Kensington V4 update.zip').read_bytes())}))
