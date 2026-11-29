#!/usr/bin/env python3
"""Make a throwaway QA build of the published Kings field integration, without writing into the checkout."""
from pathlib import Path
import argparse,shutil,subprocess
q=Path(__file__).resolve().parent;ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('work',type=Path);ap.add_argument('--repo',type=Path,default=q.parents[3]);a=ap.parse_args();w=a.work.resolve();repo=a.repo.resolve()
w.mkdir(parents=True,exist_ok=True)
if any(w.iterdir()):raise SystemExit('Choose a new empty working directory.')
app=w/'app';app.mkdir();shutil.copytree(repo/'src',app/'src')
for n in ['index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts']:shutil.copy2(repo/n,app/n)
for n in ['node_modules','public']:
 if not(repo/n).is_dir():raise SystemExit(f'Missing {n}; install the checkout’s dependencies first.')
 (app/n).symlink_to(repo/n,target_is_directory=True)
for f in ['north-cape-lighthouse/north-cape-lens-draft.ts','hangar9-nw-finish/hangar9-nw-cladding.ts','summerside-station/roof-finish/rail-roof-finish.ts','basin-head-cannery-finish/basin-waterfront-finish.ts','kings-field-shoulder/geometry/farm-v2.bin.gz']:
 target=app/'tools/art'/f;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/'tools/art'/f,target)
main=app/'src/main.ts';s=main.read_text()
for needle,repl in [(' const rE=new THREE.Euler(', (q/'snippet.txt').read_text()+' const rE=new THREE.Euler('),
 ('world.update(camera.position,time);','world.update(camera.position,time);afterWorldFault();'),
 ('renderer.setAnimationLoop((now:number)=>{','renderer.setAnimationLoop((now:number)=>{if(K.freezeFrame)return;')]:
 if s.count(needle)!=1:raise SystemExit('Unexpected main.ts; replay the source revision accompanying the receipt.')
 s=s.replace(needle,repl)
main.write_text(s);run=w/'qa';run.mkdir()
for n in ['warm.py','dispatch.py','preloss.py']:shutil.copy2(q/n,run/n)
shutil.copy2(q.parent/'native/serve.py',run/'serve.py')
subprocess.run(['node',str(app/'node_modules/typescript/bin/tsc'),'--noEmit'],cwd=app,check=True)
b=w/'build.mjs';b.write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});");subprocess.run(['node',str(b)],cwd=w,check=True)
