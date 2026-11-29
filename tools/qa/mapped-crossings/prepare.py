#!/usr/bin/env python3
"""Build a copied-only r187 QA app; never instrument a public source tree or adjust its renderer's live pose."""
import argparse,json,shutil,subprocess
from pathlib import Path
pa=argparse.ArgumentParser();pa.add_argument('work',type=Path);pa.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[3]);a=pa.parse_args();d=a.work.resolve();repo=a.repo.resolve();qa=Path(__file__).resolve().parent
d.mkdir(exist_ok=True,parents=True)
if any(d.iterdir()):raise SystemExit('Use an empty scratch destination.')
app=d/'app';app.mkdir();shutil.copytree(repo/'src',app/'src');(app/'tools').mkdir()
# Copy the four external-to-src Vite imports into this checkout so Three resolves in its locked dependency tree.
for rel in ['tools/art/north-cape-lighthouse/north-cape-lens-draft.ts', 'tools/art/hangar9-nw-finish/hangar9-nw-cladding.ts', 'tools/art/summerside-station/roof-finish/rail-roof-finish.ts', 'tools/art/basin-head-cannery-finish/basin-waterfront-finish.ts']:
 dst=app/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(repo/rel,dst)
for f in ['index.html','vite.config.ts','package.json','package-lock.json','tsconfig.json']:shutil.copy2(repo/f,app/f)
for f in ['public','node_modules']:(app/f).symlink_to(repo/f,target_is_directory=True)
p=app/'src/main.ts';s=p.read_text();rows=json.loads((repo/'data/odbl/mapped-crossings/selected.json').read_text());rows=[{k:r[k]for k in ('way','tileOwner','art','corners','style')}for r in rows];marker=' const names=options.has(';assert s.count(marker)==1
i=s.index('\n',s.index(marker));p.write_text(s[:i+1]+'const QAWALK='+json.dumps(rows,separators=(',',':'))+';\n'+(qa/'snippet.txt').read_text()+s[i+1:])
(d/'qa').mkdir()
for n in ['capture.py','serve.py']:shutil.copy2(qa/n,d/'qa'/n)
b=d/'build.mjs';b.write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});");subprocess.run(['node',str(b)],cwd=d,check=True)
