"""Verify the original template, not a tokenized approximation. All old option branches remain as text."""
from pathlib import Path
import argparse,hashlib,re,subprocess,json
p=argparse.ArgumentParser();p.add_argument('repo',type=Path);p.add_argument('--baseline',default='f74b1afbf9b9e0f51a5cd2cd899e9ae9af7e7555');args=p.parse_args();r=args.repo.resolve()
def capsule(s):return s[s.index('const landFrag='):s.index('\nexport type BaywalkRegistration=')]
old=capsule(subprocess.check_output(['git','-C',str(r),'show',args.baseline+':src/render/world.ts'],text=True));new=capsule((r/'src/render/world.ts').read_text());start="aircraftCast=false,datedCyyg10=false)=>fp+(datedCyyg10?cyyg10BlockGLSL:'')+";assert new.count(start)==1;new=new.replace(start,'aircraftCast=false)=>fp+');new,n=re.subn(r"\$\{datedCyyg10\?\x60[^\x60]*\x60:''\}",'',new);assert n==1 and new==old
print(len(new.encode()),hashlib.sha256(new.encode()).hexdigest(),'inactive land shader generation byte-identical for every retained option set')
