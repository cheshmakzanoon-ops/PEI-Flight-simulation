"""Rebuild the stock-only renderer at the validated original player commit."""
from pathlib import Path
import shutil
import subprocess
import sys

HERE=Path(__file__).resolve().parent
ROOT=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else HERE.parents[2]
BASE='38d3e55a91c33378320d369465beac97f261f929'
where=Path(sys.argv[1]).resolve()
where.mkdir()
app=where/'app'
app.mkdir()
tracked=['src','index.html','package.json','tsconfig.json','vite.config.ts',
 'tools/art/hangar9-nw-finish','tools/art/basin-head-cannery-finish','tools/art/north-cape-lighthouse',
 'tools/art/summerside-station/roof-finish','tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz']
with subprocess.Popen(['git','-C',str(ROOT),'archive',BASE,*tracked],stdout=subprocess.PIPE) as tree:
    subprocess.run(['tar','-x','-C',str(app)],stdin=tree.stdout,check=True)
    if tree.wait(): raise ValueError('missing original player commit')
for relative in ('public','node_modules'):
    (app/relative).symlink_to(ROOT/relative,target_is_directory=True)
subprocess.run(['patch','-p1','--fuzz=0','-i',str(HERE/'main.patch')],cwd=app,check=True)
for name in ('PRELOCK.md','source-protocol.md','approved.json','FROZEN-SHA256SUMS'):
    shutil.copyfile(HERE/name,where/name)
shutil.copytree(HERE/'qa',where/'qa')
for name in ('prince-low-woodland-stock-frame-witness.ts','qa-prince-woodland-roles.ts'):
    shutil.copyfile(HERE/'source'/name,app/'src/render'/name)
(where/'build.mjs').write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
subprocess.run(['sha256sum','-c','FROZEN-SHA256SUMS'],cwd=where,check=True)
