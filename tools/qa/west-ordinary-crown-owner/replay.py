"""Build the exact detached Western Prince stock-only crown input observer."""
from pathlib import Path
import argparse, hashlib, shutil, subprocess, sys

FIX=Path(__file__).resolve().parent
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(args,cwd=None):subprocess.run(args,cwd=cwd,check=True,stdin=subprocess.DEVNULL)
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--checkout',required=True,type=Path)
 p.add_argument('--out',required=True,type=Path);p.add_argument('--chromium',required=True)
 p.add_argument('--stage-only',action='store_true')
 a=p.parse_args()
 c=a.checkout.resolve(strict=True);dest=a.out.resolve();dest.mkdir(parents=True,exist_ok=False)
 deps=(c/'node_modules').resolve(strict=True)
 assert (deps/'three/package.json').is_file() and (deps/'typescript/package.json').is_file()
 s=dest/'app';s.mkdir()
 shutil.copytree(c/'src',s/'src')
 for n in ('index.html','package.json','package-lock.json','vite.config.ts','tsconfig.json'):
  shutil.copy2(c/n,s/n)
 for n,q in [('public',c/'public'),('tools',c/'tools'),('node_modules',deps)]:
  (s/n).symlink_to(q,target_is_directory=True)
 run(['patch','--batch','--fuzz=0','-p1','-i',str(FIX/'detached-stock.patch')],s)
 for leaf in ('west-original-crown-witness.ts','west-original-crown-roots.ts'):
  shutil.copy2(FIX/leaf,s/'src/render'/leaf)
 run([str(deps/'.bin/tsc'),'-p','tsconfig.json'],s)
 run(['node','--input-type=module','-e','import {build} from "vite"; await build({build:{copyPublicDir:false}})'],s)
 for n in ('art','world','wing.svg'):
  (s/'dist'/n).symlink_to((c/'public'/n).resolve())
 batch=FIX/'EXPECTED-BUILD.sha256'
 for line in batch.read_text().splitlines():
  sha,n=line.split(None,1)
  if h(s/n)!=sha:raise ValueError('detached exact compilation mismatch: '+n)
 if a.stage_only:return
 run([sys.executable,str(FIX/'capture.py'),'--dist',str(s/'dist'),
      '--out',str(dest/'raw'),'--chromium',a.chromium])
 reference=FIX/'../../art/western-prince-woodland/source.json'
 run([sys.executable,str(FIX/'score_native.py'),str(dest/'raw'),str(reference.resolve()),str(dest/'stock-owner-readback.json')])
if __name__=='__main__':main()
