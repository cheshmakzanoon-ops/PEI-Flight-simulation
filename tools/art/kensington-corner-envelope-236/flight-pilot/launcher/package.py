"""Package the exact, already-flown static byte closure with a loopback launcher."""
from pathlib import Path
from hashlib import sha256
import argparse,json,os,subprocess,sys,zipfile
def h(data):return sha256(data).hexdigest()
p=argparse.ArgumentParser();p.add_argument('app',type=Path);p.add_argument('repo',type=Path);p.add_argument('output',type=Path)
a=p.parse_args();A=a.app.resolve();C=a.repo.resolve();base=Path(__file__).resolve().parent;dest=a.output.resolve()
r=(A/'smoke-result/receipt.json').read_bytes()
assert h(r)=='7f860ac8d683db19a0ee2c0562f1bebee2dce930fe7e7bde74ad64977d8ccbd1'
q=json.loads(r);assert q['complete'] and q['actualPair']['mounted']
names={n:(A/n if n.startswith('pilot/') else A/'dist'/n)for n in q['served']}
for n in subprocess.check_output(['git','-C',str(C),'ls-files','-z','public']).decode().strip('\0').split('\0'):
 assert n.removeprefix('public/') in names
 names[n.removeprefix('public/')]=C/n
assert not dest.exists()
files={}
with zipfile.ZipFile(dest,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
 def add(name,data):
  assert name not in files;files[name]=h(data)
  x=zipfile.ZipInfo(name,date_time=(2026,11,30,0,0,0));x.external_attr=0o100644<<16;x.compress_type=zipfile.ZIP_DEFLATED
  z.writestr(x,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=5)
 for n,pth in sorted(names.items()):
  b=pth.read_bytes();assert h(b)==q['served'][n],n
  add('sim/'+n,b)
 for n in ('play.py','START-HERE.txt'):
  add(n,(base/n).read_bytes())
 add('PROVENANCE.json',(json.dumps({'physicalFlightReceiptSHA256':h(r),'unchangedServedClosureSHA256':q['assets'],
   'scope':'Internal Kensington one-route playtest; launcher only added','sha256PerFile':files},indent=2)+'\n').encode())
with zipfile.ZipFile(dest) as z:
 assert z.testzip() is None and set(z.namelist())==set(files)
 assert all(h(z.read(n))==sha for n,sha in files.items())
print(json.dumps({'path':str(dest),'bytes':dest.stat().st_size,'SHA256':h(dest.read_bytes()),'members':len(files)}))
