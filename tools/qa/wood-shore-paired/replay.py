"""Build or execute the pinned Wood Islands QA fixture outside the simulator checkout."""
from pathlib import Path
from hashlib import sha256
import argparse, os, shutil, socket, subprocess, sys, time, urllib.request
from tempfile import TemporaryDirectory
import fcntl
if not __debug__: raise SystemExit("Python assertions must stay enabled for native QA.")
os.environ.pop("PYTHONOPTIMIZE",None)
D=Path(__file__).resolve().parent
P=argparse.ArgumentParser(description=__doc__)
P.add_argument('source',type=Path,help='ordinary V3 source checkout, with npm dependencies installed')
P.add_argument('output',type=Path,help='new empty work path, outside the checkout')
P.add_argument('--references',type=Path,help='repository with docs/qa/wood-islands-coast prelock/scorer; defaults to source')
P.add_argument('--chrome',type=Path,help='headless Chromium; omit to verify and build without launching any browser')
P.add_argument('--lock',type=Path,help='required host-local shared native rendering lock when running Chromium')
P.add_argument('--port',type=int,default=4712)
a=P.parse_args();source=a.source.resolve();out=a.output.resolve();refs=(a.references or source).resolve()
if out.exists()or out==source or out.is_relative_to(source):P.error('output must be a new path outside the checkout')
if a.chrome and (not a.lock or not a.chrome.is_file() or not 1024<=a.port<=65535):P.error('--chrome requires an available executable, --lock, and port 1024–65535')
h=lambda x:sha256(x.read_bytes()).hexdigest()
def verified(place,lst):
 for line in lst.read_text().splitlines():
  dig,n=line.split(maxsplit=1);x=place/n
  if not x.is_file()or h(x)!=dig:raise SystemExit(f'Source unverified: {n}; ordinary files/QA will not be patched.')
  yield n,x
fixture=list(verified(D,D/'fixture.sha256'));sources=list(verified(source,D/'plain-source.sha256'))
ref=refs/'docs/qa/wood-islands-coast'
rules,scorer=ref/'closure-prelock.json',ref/'score-wood-underlay.py'
assert h(rules)=='a0f33c122d180e2d93194227b8e344d988d53cc2987db4b186dccb4d818c7a72'
assert h(scorer)=='38ca173e74b1342b182ce8c5f0c4f8a3c49c6dc79b941009e715983d6c0ee170'
if not (source/'node_modules/vite').is_dir() or not (source/'public/world/buildings/index.json').is_file():P.error('resolve local dependencies and licensed world assets first')
out.mkdir(parents=True);qa=out/'qa';qa.mkdir()
for name,src in sources:
 target=out/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src,target)
(out/'node_modules').symlink_to((source/'node_modules').resolve(),target_is_directory=True)
(out/'public').symlink_to((source/'public').resolve(),target_is_directory=True)
for name,src in fixture:
 if name in ['serve.py','capture-paired.py','candidate-build.mjs','check-paired.py','check-stock-links.py','verify-continuity.py']:shutil.copyfile(src,qa/name)
shutil.copyfile(rules,out/'PRELOCK.json');shutil.copyfile(scorer,qa/'score-wood-underlay.py')
shutil.copyfile(D/'old-links-prelock.json',out/'PEER-SHADERS-PRELOCK.json')
shutil.copyfile(D/'paired-wood-v3.ts',out/'src/render/paired-wood-v3.ts')
def run(*cmd,stdout=None):
 return subprocess.run(list(map(str,cmd)),cwd=out,check=True,stdout=stdout)
run('git','apply','--check',D/'qa-only-draw-hook.patch');run('git','apply',D/'qa-only-draw-hook.patch')
assert h(out/'src/main.ts')=='5d9be4de83a8f210fba7d3d6031c313a99532e3deb5d29f897c634aa6eab4c3d'
run('node',out/'node_modules/typescript/bin/tsc','-p','tsconfig.json')
run('node',qa/'candidate-build.mjs')
manifest=out/'BUILD.sha256';manifest.write_text(''.join(f'{h(x)}  {x.relative_to(out)}\n'for x in sorted((out/'dist').rglob('*')) if x.is_file()))
B='f2dab86c8fd64a57feae5c0f667d0cbb33b4110ef861e858d2fb80897ca0c987'
if h(manifest)!=B:raise SystemExit(f'Built but not qualified: instrumented bundle manifest {h(manifest)}, expected {B}. No browser launched.')
print('PASS reproduced exact verified QA build',B,flush=True)
if not a.chrome:sys.exit(0)
# The following capture runs in the same isolated Linux software-rendered profile as
# the reference measurement. No external service or user profile is accessed.
os.environ['PYTHONDONTWRITEBYTECODE']='1';os.environ['OPENBLAS_NUM_THREADS']='1'
with a.lock.open('a+b') as lock, TemporaryDirectory(dir=out,prefix='browser-') as tmp:
 fcntl.flock(lock.fileno(),fcntl.LOCK_EX);os.environ['TMPDIR']=tmp
 with socket.socket() as sock:sock.bind(('127.0.0.1',a.port))
 with (out/'serve.log').open('wb')as log:
  server=subprocess.Popen([sys.executable,str(qa/'serve.py'),'--port',str(a.port)],cwd=out,stdout=log,stderr=subprocess.STDOUT)
  try:
   for _ in range(80):
    if server.poll()is not None:raise RuntimeError('private local HTTP server exited')
    try:
     with urllib.request.urlopen(f'http://127.0.0.1:{a.port}/',timeout=.6) as response:assert response.status==200
     break
    except OSError:time.sleep(.15)
   else:raise RuntimeError('local server not ready')
   run(sys.executable,qa/'capture-paired.py','native-paired',a.chrome.resolve(),a.port,B)
  finally:
   server.terminate();server.wait(timeout=10)
 receipt=out/'native-paired/receipt.json'
 run(sys.executable,'-B',qa/'check-paired.py',receipt)
 run(sys.executable,'-B',qa/'check-stock-links.py',receipt,out/'PEER-SHADERS-PRELOCK.json')
 for validator,params,filename in [('score-wood-underlay.py',[receipt,out/'PRELOCK.json',out/'paired-scored'],'paired-score.json'),('verify-continuity.py',[receipt],'continuity.json')]:
  with (out/filename).open('wb')as file:run(sys.executable,'-B',qa/validator,*params,stdout=file)
