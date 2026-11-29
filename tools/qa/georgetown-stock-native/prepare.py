"""Create an isolated, source-pinned *stock-only* Georgetown player. Never modify the live checkout."""
from pathlib import Path
from shutil import copy2
import subprocess,sys
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
REV='4051408d0325cea6bbad0d777b4b8504c279ee8d'
D=Path(sys.argv[1]).resolve();D.mkdir();app=D/'app';app.mkdir();qa=D/'qa';qa.mkdir()
tracked=['src','index.html','package.json','tsconfig.json','vite.config.ts','tools/art/hangar9-nw-finish','tools/art/basin-head-cannery-finish','tools/art/north-cape-lighthouse','tools/art/summerside-station/roof-finish','tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz']
with subprocess.Popen(['git','-C',str(ROOT),'archive',REV,*tracked],stdout=subprocess.PIPE) as p:
 subprocess.run(['tar','-x','-C',str(app)],stdin=p.stdout,check=True);p.stdout.close();assert p.wait()==0
for n in ['node_modules','public']:(app/n).symlink_to(ROOT/n,target_is_directory=True)
p=app/'src/main.ts';s=p.read_text();a=s.index(' const submitWorld=()=>{');b=s.index(' const drawWorld=()=>',a);c=s[a:b];assert c.count('renderer.render(scene,camera)')==5
c=c.replace('renderer.render(scene,camera)','ordinaryNative()').replace(' const submitWorld=()=>{',""" const submitWorld=()=>{
  const ordinaryNative=()=>{const run=()=>renderer.render(scene,camera);
   if(!stockRoofWitness.take(renderer,scene,camera,buildings,SITES[activeSite].id,ui.mode,view,f,run))run();};""")
p.write_text("import {stockRoofWitness} from './render/georgetown-stock-witness.ts';\n"+s[:a]+c+s[b:])
copy2(HERE/'roles.ts',app/'src/render/georgetown-stock-witness.ts');copy2(HERE/'capture.py',qa/'capture.py');copy2(HERE.parent/'oleary-stock-native/serve.py',qa/'serve.py')
(D/'build.mjs').write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
