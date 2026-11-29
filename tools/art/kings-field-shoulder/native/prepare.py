#!/usr/bin/env python3
from pathlib import Path
import argparse,shutil,subprocess,json,base64,sys
p=argparse.ArgumentParser(description='Build a temporary, normal Three.js game with a readback-only diagnostic.');p.add_argument('work',type=Path);p.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[4]);a=p.parse_args();r=a.repo.resolve();d=a.work.resolve();d.mkdir(parents=True,exist_ok=True)
if any(d.iterdir()):raise SystemExit('Use an empty scratch directory.')
a=d/'app';a.mkdir();shutil.copytree(r/'src',a/'src');
for s in ['index.html','vite.config.ts','package.json','package-lock.json','tsconfig.json']:shutil.copy2(r/s,a/s)
for s in ['node_modules','public']:
 if not (r/s).is_dir():raise SystemExit(f'Missing {r/s}: run npm ci in the checkout first.')
 (a/s).symlink_to(r/s,target_is_directory=True)
for s in ['tools/art/north-cape-lighthouse/north-cape-lens-draft.ts','tools/art/hangar9-nw-finish/hangar9-nw-cladding.ts','tools/art/summerside-station/roof-finish/rail-roof-finish.ts','tools/art/basin-head-cannery-finish/basin-waterfront-finish.ts']:
 dst=a/s;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(r/s,dst)
qa=Path(__file__).resolve().parent;geo=d/'geometry'
subprocess.run([sys.executable,str(qa.parent/'restore.py'),str(geo)],check=True)
keys=['position','normal','uv','faces','parents','rim-addresses']
packet={n:base64.b64encode((geo/(n+'.bin')).read_bytes()).decode('ascii') for n in keys}
packet.update(manifest=json.loads((geo/'mesh.json').read_bytes()),stock=json.loads((geo/'stock.json').read_bytes()))
(a/'src/render/qa-field.packet.ts').write_text('export const FIELD='+json.dumps(packet,separators=(',',':'))+';')
shutil.copy2(qa/'qa-field.ts',a/'src/render/qa-field.ts');s=(a/'src/main.ts').read_text();key=' const names=options.has(';assert s.count(key)==1;i=s.index('\n',s.index(key));(a/'src/main.ts').write_text(s[:i+1]+(qa/'snippet.txt').read_text()+s[i+1:]);(d/'qa').mkdir()
for n in ['capture.py','serve.py']:shutil.copy2(qa/n,d/'qa'/n)
b=d/'build.mjs';b.write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});");subprocess.run(['node',str(b)],cwd=d,check=True)
