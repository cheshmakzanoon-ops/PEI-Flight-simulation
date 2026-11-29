#!/usr/bin/env python3
"""Build a private harness from an already installed checkout; no change to the game."""
import argparse,os,shutil,socket,subprocess,sys,time,urllib.request
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--repo',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chrome',type=Path,required=True);p.add_argument('--case',choices=('tignish','charlottetown'),default='tignish');a=p.parse_args()
repo=a.repo.resolve();w=a.out.resolve();qa=Path(__file__).resolve().parent
if w.exists() and any(w.iterdir()):raise SystemExit('Use a fresh empty output directory')
if not (repo/'node_modules/vite').is_dir() or not a.chrome.is_file():raise SystemExit('Prepare locked npm dependencies and a Chromium executable first')
w.mkdir(exist_ok=True,parents=True);app=w/'app';app.mkdir();(w/'native').mkdir();(w/'qa').mkdir();shutil.copytree(repo/'src',app/'src')
(app/'tools').mkdir();shutil.copytree(repo/'tools/art',app/'tools/art');(app/'public').symlink_to(repo/'public',target_is_directory=True)
(app/'node_modules').symlink_to((repo/'node_modules').resolve(),target_is_directory=True)
for key in ('package.json','tsconfig.json','index.html','vite.config.ts'):shutil.copy2(repo/key,app/key)
anchor="  if(world.tryonRockState==='pending'";main=app/'src/main.ts';s=main.read_text()
if s.count(anchor)!=1:raise SystemExit('Cannot locate precise private post-frame hook; do not patch the checked-out game.')
main.write_text(s.replace(anchor,((qa if a.case=='tignish' else qa.parent/'charlottetown-north-roof')/'native-snippet.txt').read_text()+anchor))
(w/'build.mjs').write_text("import {build} from './app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
subprocess.run(['node','build.mjs'],check=True,cwd=w);shutil.copy2(qa/'serve.py',w/'qa/serve.py')
with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=str(sock.getsockname()[1])
with (w/'host.log').open('w') as log:
 host=subprocess.Popen([sys.executable,str(w/'qa/serve.py'),'--port',port],stdout=log,stderr=log)
 try:
  for _ in range(80):
   try:
    with urllib.request.urlopen('http://127.0.0.1:'+port,timeout=1):break
   except OSError:time.sleep(.15)
  subprocess.run([sys.executable,str(qa/'capture.py'),str(w),port,str(a.chrome.resolve()),a.case],check=True)
  subprocess.run([sys.executable,str(qa/'score.py'),str(w/'native'),'--sheet',str(w/'comparison.webp'),'--out',str(w/'inspection.json'),'--case',a.case],check=True)
 finally:
  host.terminate();host.wait(timeout=15)
