"""Verify the original template, not a tokenized approximation. All old option branches remain as text."""
from pathlib import Path
import argparse,hashlib,re,subprocess,json
p=argparse.ArgumentParser();p.add_argument('repo',type=Path);p.add_argument('--baseline',default='f74b1afbf9b9e0f51a5cd2cd899e9ae9af7e7555');args=p.parse_args();r=args.repo.resolve()
def capsule(s):return s[s.index('const landFrag='):s.index('\nexport type BaywalkRegistration=')]
old=capsule(subprocess.check_output(['git','-C',str(r),'show',args.baseline+':src/render/world.ts'],text=True));new=capsule((r/'src/render/world.ts').read_text());start="aircraftCast=false,datedCyyg10=false)=>fp+(datedCyyg10?cyyg10BlockGLSL:'')+";assert new.count(start)==1;new=new.replace(start,'aircraftCast=false)=>fp+');new,n=re.subn(r"\$\{datedCyyg10\?\x60[^\x60]*\x60:''\}",'',new);assert n==1 and new==old
payload=new.encode('utf-8')
digest=hashlib.sha256(payload).hexdigest()
receipt=json.loads(Path(__file__).with_name('stock-shader.json').read_text())
assert receipt['bytes']==len(payload) and receipt['sha256']==digest,'inactive land shader receipt drift'
print(len(payload),digest,'inactive land shader generation byte-identical for every retained option set')
