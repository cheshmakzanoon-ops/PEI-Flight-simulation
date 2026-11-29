"""Build the exact detached Western Prince host from Q660 and run the fixed test."""
from pathlib import Path
import argparse, hashlib, json, platform, shutil, subprocess, sys
from importlib.metadata import version

FIX=Path(__file__).resolve().parent
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(args,cwd=None):subprocess.run(args,cwd=cwd,check=True,stdin=subprocess.DEVNULL)
def validate_playback(chromium):
 if not __debug__:raise RuntimeError('Safety checks require normal Python mode.')
 exact=json.loads((FIX/'environment.json').read_text())
 failures=[]
 packages=(line.split('==') for line in (FIX/'requirements-replay.txt').read_text().splitlines()
           if line and not line.startswith('#'))
 for name,wanted in packages:
  try:current=version(name)
  except Exception:current='not installed'
  if current!=wanted:failures.append(f'{name} expected {wanted}, got {current}')
 if platform.python_version()!=exact['python']:failures.append('Python version')
 if subprocess.check_output(['node','--version'],text=True).strip()!=exact['node']:failures.append('Node version')
 if not chromium.is_file() or h(chromium)!=exact['chromeHeadlessShellLinuxX64ExecutableSHA256']:
  failures.append('headless-shell executable SHA256')
 if not failures:
  from PIL import _imaging
  if h(Path(_imaging.__file__))!=exact['PillowImagingBinarySHA256']:failures.append('Pillow native raster binary SHA256')
 if failures:
  raise SystemExit('Original evidence environment HOLD: '+', '.join(failures)+'; no native attempt')
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--checkout',required=True,type=Path)
 p.add_argument('--out',required=True,type=Path);p.add_argument('--chromium',required=True)
 p.add_argument('--stage-only',action='store_true')
 p.add_argument('--environment-only',action='store_true')
 a=p.parse_args()
 if a.environment_only or not a.stage_only:validate_playback(Path(a.chromium))
 if a.environment_only:
  print('Exact replay environment verified; no output or browser started.')
  return
 c=a.checkout.resolve(strict=True);dest=a.out.resolve();dest.mkdir(parents=True,exist_ok=False)
 deps=(c/'node_modules').resolve(strict=True)
 assert (deps/'three/package.json').is_file() and (deps/'typescript/package.json').is_file()
 s=dest/'app';s.mkdir()
 shutil.copytree(c/'src',s/'src')
 for n in ('index.html','package.json','package-lock.json','vite.config.ts','tsconfig.json'):
  shutil.copy2(c/n,s/n)
 for n,q in [('public',c/'public'),('tools',c/'tools'),('node_modules',deps)]:
  (s/n).symlink_to(q,target_is_directory=True)
 run(['patch','--batch','--fuzz=0','-p1','-i',str(FIX/'detached-host.patch')],s)
 shutil.copy2(FIX/'west-relief-view-audit.ts',s/'src/render/west-relief-view-audit.ts')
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
 run([sys.executable,str(FIX/'score.py'),str(dest/'raw'),str(dest/'optical-score.json')])
if __name__=='__main__':main()
