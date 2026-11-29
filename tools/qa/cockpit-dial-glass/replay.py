"""Build and test the actual PEI Flight Sim cockpit in an isolated checkout; no repo writes."""
import argparse, http.server, importlib.util, shutil, subprocess, sys, threading
from pathlib import Path
if sys.flags.optimize:raise SystemExit('Run without Python optimization so all QA assertions execute.')
sys.dont_write_bytecode=True
here=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('--root',type=Path,default=here.parents[2])
parser.add_argument('--out',required=True,type=Path)
parser.add_argument('--chromium',required=True,type=Path)
args=parser.parse_args()
repo=args.root.resolve();out=args.out.resolve();chrome=args.chromium.resolve()
if out.exists():raise SystemExit('Use a new output directory.')
if out.is_relative_to(repo):raise SystemExit('The output must be outside the input checkout.')
if not chrome.is_file() or not (repo/'node_modules/vite/dist/node/index.js').is_file():
 raise SystemExit('Install the locked npm dependencies and specify a Chromium executable.')
out.mkdir(parents=True)
app=out/'app';app.mkdir()
for key in ['src','tools']:shutil.copytree(repo/key,app/key)
for key in ['public','node_modules']:(app/key).symlink_to(repo/key,target_is_directory=True)
for key in ['index.html','package.json','tsconfig.json','vite.config.ts']:shutil.copy2(repo/key,app/key)
m=app/'src/main.ts'
s=m.read_text()
start=' const drawWorld=()=>{\n'
tail='  if(beforeWoodPaint&&!beforeWoodPaint())return;'
assert s.count(start+tail)==1
assert "const aircraft=createAircraft(sky);" in s and "qaDialResult" not in s
m.write_text(s.replace(start+tail,start+(here/'same-frame-snippet.txt').read_text()+tail))
launcher="import{build}from'./node_modules/vite/dist/node/index.js';await build({root:'.',build:{outDir:'dist',emptyOutDir:true,copyPublicDir:false}});"
with (out/'build.log').open('wb')as log:
 subprocess.run(['node','--input-type=module','-e',launcher],cwd=app,check=True,stdout=log,stderr=subprocess.STDOUT)
spec=importlib.util.spec_from_file_location('range_readonly',app/'tools/qa/tignish-neighbour-roof/serve.py')
serving=importlib.util.module_from_spec(spec)
spec.loader.exec_module(serving)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),serving.Handler)
server.daemon_threads=True
server.build=(app/'dist').resolve();server.public=(repo/'public').resolve()
t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
try:
 subprocess.run([sys.executable,str(here/'capture.py'),str(out),str(chrome),f'http://127.0.0.1:{server.server_port}'],check=True)
finally:
 server.shutdown();server.server_close();t.join()
