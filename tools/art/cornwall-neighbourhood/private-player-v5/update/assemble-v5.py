"""Create a reproducible loopback-only V5 patch against the original archive."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import argparse,hashlib,json,re
p=argparse.ArgumentParser()
for name in ('original','source','v4_archive','launcher_template','out'):p.add_argument(name,type=Path)
q=p.parse_args();out=q.out;out.mkdir()
h=lambda b:hashlib.sha256(b).hexdigest()
assert h(q.original.read_bytes())=='18619ff8b4b51b9c821408604c5c49c3b355060323f00b528bcb563c6168c105'
with ZipFile(q.v4_archive)as v4:
 prior=json.loads(v4.read('ASSETS.json'))
assert h(json.dumps(prior,sort_keys=True).encode())=='b969e7edce1135c29aa814657af7bdf6a88722230d6f92fffcc7723285cf79db'
a={k:s for k,s in prior.items() if not k.startswith('assets/') and k!='index.html'}
made={str(f.relative_to(q.source/'dist')):f for f in (q.source/'dist').rglob('*')if f.is_file()}
assert all(k=='index.html' or k.startswith('assets/') for k in made)
for k,f in made.items():a[k]=h(f.read_bytes())
closure=h(json.dumps(a,sort_keys=True).encode())
s=q.launcher_template.read_text().replace('V4_STATIC','V5_STATIC').replace('assets-v4.zip','assets-v5.zip')
s=re.sub(r"V5_STATIC='[^']+'","V5_STATIC='"+closure+"'",s)
s=s.replace("URL_QUERY='?departure=kensington-broadway-low&terrainLookout=port&portBuildings={}&sceneryObserver'",
"""URL_QUERY='?departure=cornwall-roof-low&cornwallRoof={}&sceneryObserver'
KENSINGTON='?departure=kensington-broadway-low&terrainLookout=port&portBuildings={}&sceneryObserver'""")
s=s.replace(" a=p.parse_args()"," p.add_argument('--kensington',action='store_true',help='Open the four Kensington facades')\n a=p.parse_args()")
s=s.replace(" if a.broadway and a.original_building:p.error('Choose one preview option.')",
" if a.broadway and (a.original_building or a.kensington):p.error('Choose one preview option.')")
s=s.replace("(BROADWAY if a.broadway else URL_QUERY.format(0 if a.original_building else 1))",
"(BROADWAY if a.broadway else (KENSINGTON if a.kensington else URL_QUERY).format(0 if a.original_building else 1))")
(out/'play-v5.py').write_text(s)
(out/'START-HERE.txt').write_bytes((q.source/'START-HERE.txt').read_bytes())
def add(z,name,data):
 info=ZipInfo(name,date_time=(2026,11,30,0,0,0));info.compress_type=ZIP_DEFLATED;info.external_attr=0o100644<<16
 z.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=6)
with ZipFile(q.original)as old,ZipFile(out/'assets-v5.zip','x')as part:
 before=json.loads(old.read('PROVENANCE.json'))['sha256PerFile'];revised=[]
 for k,sha in sorted(a.items()):
  rel='sim/'+k
  if before.get(rel)==sha:continue
  f=made.get(k)or(q.source/k)
  if not f.exists():f=q.source/'public'/k
  b=f.read_bytes();assert h(b)==sha,f
  add(part,rel,b);revised.append(rel)
 add(part,'ASSETS.json',json.dumps(a,sort_keys=True).encode())
name='PEI Flight Sim - Cornwall and Kensington V5 update.zip'
with ZipFile(out/name,'x')as z:
 for n in ('play-v5.py','START-HERE.txt','assets-v5.zip'):add(z,n,(out/n).read_bytes())
print(json.dumps({'files':len(a),'changed':len(revised),'closure':closure,'archiveSHA256':h((out/name).read_bytes())}))
