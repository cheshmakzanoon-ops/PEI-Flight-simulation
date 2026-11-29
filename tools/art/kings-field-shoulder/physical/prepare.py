#!/usr/bin/env python3
"""Build the physical rehearsal in an empty directory. The repository remains untouched."""
from pathlib import Path
import argparse,shutil,subprocess,base64,json,sys
q=Path(__file__).resolve().parent;kit=q.parent
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('work',type=Path);ap.add_argument('--repo',type=Path,default=q.parents[3]);args=ap.parse_args();w=args.work.resolve();repo=args.repo.resolve()
w.mkdir(parents=True,exist_ok=True)
if any(w.iterdir()):raise SystemExit('Select an empty scratch directory')
app=w/'app';app.mkdir();shutil.copytree(repo/'src',app/'src')
for n in ['index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts']:shutil.copy2(repo/n,app/n)
for n in ['node_modules','public']:
 if not (repo/n).is_dir():raise SystemExit('Missing '+str(repo/n)+'; run npm ci in the original checkout first.')
 (app/n).symlink_to(repo/n,target_is_directory=True)
for f in ['north-cape-lighthouse/north-cape-lens-draft.ts','hangar9-nw-finish/hangar9-nw-cladding.ts','summerside-station/roof-finish/rail-roof-finish.ts','basin-head-cannery-finish/basin-waterfront-finish.ts']:
 target=app/'tools/art'/f;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/'tools/art'/f,target)
geo=w/'geometry';subprocess.run([sys.executable,str(kit/'restore.py'),str(geo)],check=True)
packet={n:base64.b64encode((geo/(n+'.bin')).read_bytes()).decode() for n in ['position','normal','uv','faces','parents','rim-addresses']}
packet.update(manifest=json.loads((geo/'mesh.json').read_bytes()),stock=json.loads((geo/'stock.json').read_bytes()))
render=app/'src/render';(render/'qa-field.packet.ts').write_text('export const FIELD='+json.dumps(packet,separators=(',',':'))+';');shutil.copy2(kit/'native/qa-field.ts',render/'qa-field.ts')
dest=render/'kings-private';dest.mkdir()
for n in ['height.ts','lease.ts','wire.ts','pins.ts']:shutil.copy2(q/n,dest/n)
(dest/'controls.ts').write_text('export const CONTROLS='+json.dumps(json.loads((q/'controls.json').read_bytes()),separators=(',',':'))+' as const;\n')
(dest/'source.ts').write_text('export const compressed="'+base64.b64encode((kit/'geometry/farm-v2.bin.gz').read_bytes()).decode()+'";\n')
# Refuse fuzz or moved/unapplied context; historical patch targets the published Q571 methods.
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(q/'world.patch')],cwd=app,check=True)
s=(app/'src/main.ts').read_text();key=' const names=options.has(';assert s.count(key)==1;i=s.index('\n',s.index(key));(app/'src/main.ts').write_text(s[:i+1]+(q/'snippet.txt').read_text()+s[i+1:])
(w/'qa').mkdir();shutil.copy2(kit/'native/serve.py',w/'qa/serve.py');shutil.copy2(q/'contact.py',w/'qa/contact.py')
subprocess.run(['node',str(app/'node_modules/typescript/bin/tsc'),'--noEmit'],cwd=app,check=True)
b=w/'build.mjs';b.write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});");subprocess.run(['node',str(b)],cwd=w,check=True)
