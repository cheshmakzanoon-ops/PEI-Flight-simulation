"""Disposable local review copy only. No browser or local server is started."""
from pathlib import Path
from shutil import copy2,copytree,ignore_patterns
from hashlib import sha256
import sys
repo,out=(Path(s).resolve() for s in sys.argv[1:])
p=Path(__file__).resolve().parent
assert not out.is_relative_to(repo)
for row in (p/'runtime.sha256').read_text().splitlines():
 h,file=row.split('  ',1)
 assert sha256((repo/file).read_bytes()).hexdigest()==h,file
out.mkdir();app=out/'app';app.mkdir();qa=out/'qa';qa.mkdir()
for f in ('index.html','package.json','tsconfig.json','vite.config.ts'):copy2(repo/f,app/f)
for f in ('src','tools/art'):copytree(repo/f,app/f,ignore=ignore_patterns('__pycache__','node_modules','dist'))
for f in ('node_modules','public'):(app/f).symlink_to((repo/f).resolve(),target_is_directory=True)
m=app/'src/main.ts';s=m.read_text()
a=s.index(' const submitWorld=()=>{');b=s.index(' const standardWorld=()=>',a)
old='else renderer.render(scene,camera);'
new='else if(!egmontStockWitness.take(renderer,scene,camera,buildings,world,aircraft.root,SITES[activeSite].id,ui.mode,view,f,()=>renderer.render(scene,camera)))renderer.render(scene,camera);'
assert s[a:b].count(old)==1
m.write_text("import {egmontStockWitness} from './render/egmont-witness.ts';\n"+s[:a]+s[a:b].replace(old,new)+s[b:])
for f,d in (('native.ts','egmont-witness.ts'),('config.ts','egmont-config.ts')):copy2(p/f,app/'src/render'/d)
for f in ('capture.py','serve.py','endpoints.py','cpu-normal.json','cpu-alternate.json'):copy2(p/f,qa/f)
(out/'build.mjs').write_text("import {build} from './app/node_modules/vite/dist/node/index.js';\nawait build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
print(out)
