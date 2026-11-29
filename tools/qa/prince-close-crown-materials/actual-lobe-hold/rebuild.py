"""Build the exact historical stock-route host and dormant one-term lab; never run a browser."""
from pathlib import Path
import argparse,shutil,subprocess,sys
BASE=Path(__file__).resolve().parent
def run(argv,cwd=None):subprocess.run(argv,cwd=cwd,check=True)
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--checkout',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 repo=a.checkout.resolve(strict=True);out=a.out.resolve()
 assert not out.exists()
 q=repo/'tools/qa/prince-woodland-old-roles/prepare.py'
 run([sys.executable,str(q),str(out),str(repo)])
 for line in (BASE/'SOURCE.sha256').read_text().splitlines():
  _,n=line.split(None,1);old=BASE/n;dest=out/n
  if old.is_file():
   dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(old,dest)
  elif 'prince-lobe-recipe/' in n:
   r=n.split('prince-lobe-recipe/',1)[1]
   orig=BASE.parent/'lobe-prospective'/r
   dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(orig,dest)
 for n in ('SOURCE.sha256','COMPILED.sha256'):shutil.copy2(BASE/n,out/n)
 run(['sha256sum','-c','SOURCE.sha256'],out)
 run([str((repo/'node_modules/.bin/tsc').resolve()),'-p','app/tsconfig.json'],out)
 run(['node','build.mjs'],out)
 run(['sha256sum','-c','COMPILED.sha256'],out)
if __name__=='__main__':main()
