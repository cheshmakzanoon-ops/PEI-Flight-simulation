"""Reproducible, local-only continuation of the exact V5 archive."""
from argparse import ArgumentParser
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json,re
p=ArgumentParser()
for n in ('original','prior','source','out'):p.add_argument(n,type=Path)
q=p.parse_args()
H=lambda b:sha256(b).hexdigest()
assert H(q.original.read_bytes())=='18619ff8b4b51b9c821408604c5c49c3b355060323f00b528bcb563c6168c105'
assert H(q.prior.read_bytes())=='1b3036802cc4f537ad6112c260c749e370334d905289a8a4dec1eef860e5ec1a'
q.out.mkdir()
def add(z,n,b):
 info=ZipInfo(n,date_time=(2026,11,30,0,0,0))
 info.compress_type=ZIP_DEFLATED;info.external_attr=0o100644<<16
 z.writestr(info,b,compress_type=ZIP_DEFLATED,compresslevel=6)
def canonical(x):return json.dumps(x,sort_keys=True).encode()
with ZipFile(q.original)as base,ZipFile(q.prior)as old,ZipFile(BytesIO(old.read('assets-v5.zip')))as v5:
 prior=json.loads(v5.read('ASSETS.json'));assert H(canonical(prior))=='a91011720deb52df2dc7a9e8c3427146df5d3f47eba2f43e027e772fda00ad48'
 original=json.loads(base.read('PROVENANCE.json'))['sha256PerFile']
 assert len(v5.namelist())==len(set(v5.namelist()))
 made={x.relative_to(q.source/'dist').as_posix():x.read_bytes()for x in (q.source/'dist').rglob('*')if x.is_file()}
 assert 'index.html'in made and all(k=='index.html'or k.startswith('assets/')for k in made)
 inherited={k:h for k,h in prior.items()if k!='index.html'and not k.startswith('assets/')}
 manifest={**inherited,**{k:H(b)for k,b in made.items()}};closure=H(canonical(manifest))
 launcher=old.read('play-v5.py').decode().replace('V5_STATIC','V6_STATIC').replace('assets-v5.zip','assets-v6.zip')
 launcher=launcher.replace('verified Kensington update','verified PEI Flight Sim update').replace('The Kensington update archive','The PEI Flight Sim update archive')
 launcher,n=re.subn(r"(?m)^V6_STATIC='[a-f0-9]{64}'$",f"V6_STATIC='{closure}'",launcher)
 assert n==1
 (q.out/'play-v6.py').write_text(launcher)
 (q.out/'START-HERE.txt').write_bytes((q.source/'START-HERE.txt').read_bytes())
 changed=[]
 with ZipFile(q.out/'assets-v6.zip','x')as update:
  for k,sha in sorted(manifest.items()):
   name='sim/'+k
   if original.get(name)==sha:continue
   data=made[k]if k in made else v5.read(name);assert H(data)==sha,name
   add(update,name,data);changed.append(name)
  add(update,'ASSETS.json',canonical(manifest))
 target=q.out/'PEI Flight Sim - Cornwall and Kensington V6 update.zip'
 with ZipFile(target,'x')as z:
  for n in ('play-v6.py','START-HERE.txt','assets-v6.zip'):add(z,n,(q.out/n).read_bytes())
 print(json.dumps({'files':len(manifest),'changed':len(changed),'closure':closure,'archiveSHA256':H(target.read_bytes())}))
