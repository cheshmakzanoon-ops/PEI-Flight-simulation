from pathlib import Path
import json,subprocess,sys,shutil
d=Path(__file__).resolve().parent;ref=d.parents[2];S=Path(sys.argv[1]).resolve();S.mkdir(); a=S/'app';a.mkdir();q=S/'qa';q.mkdir()
rev='4051408d0325cea6bbad0d777b4b8504c279ee8d'
paths='src index.html package.json tsconfig.json vite.config.ts tools/art/hangar9-nw-finish tools/art/basin-head-cannery-finish tools/art/north-cape-lighthouse tools/art/summerside-station/roof-finish tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz'.split()
with subprocess.Popen(['git','-C',str(ref),'archive',rev,*paths],stdout=subprocess.PIPE)as p:
 subprocess.run(['tar','-x','-C',str(a)],stdin=p.stdout,check=True);p.stdout.close();assert p.wait()==0
for n in ['node_modules','public']:(a/n).symlink_to(ref/n,target_is_directory=True)
p=a/'src/main.ts';s=p.read_text();l=s.index(' const submitWorld=()=>{');r=s.index(' const drawWorld=()=>',l);chunk=s[l:r];assert chunk.count('renderer.render(scene,camera)')==5;chunk=chunk.replace('renderer.render(scene,camera)','ordinaryFoliage()').replace(' const submitWorld=()=>{',""" const submitWorld=()=>{
 const ordinaryFoliage=()=>{const run=()=>renderer.render(scene,camera);if(!foliageStudy.take(renderer,scene,camera,vegetation,SITES[activeSite].id,ui.mode,view,f,run))run();};""")
p.write_text("import {foliageStudy} from './render/woodland-air-witness.ts';\n"+s[:l]+chunk+s[r:])
shutil.copy2(d/'air.ts',a/'src/render/woodland-air-study.ts');shutil.copy2(d/'witness.ts',a/'src/render/woodland-air-witness.ts')
with (S/'stock-roster.json').open('w') as f:subprocess.run(['node','--experimental-transform-types',str(d/'source.mjs'),str(ref),str(ref/'docs/qa/regional-roof-screen/georgetown-stock-native.json')],stdout=f,check=True)
manifest=json.loads((S/'stock-roster.json').read_text()); reference=json.loads((ref/'docs/qa/georgetown-woodland-air/stock-domain.json').read_text());orig=manifest.pop('records');assert manifest==reference;(a/'src/render/woodland-air-keys.ts').write_text('export const stockRoster:number[][]='+json.dumps(orig,separators=(',',':'))+';\n')
shutil.copy2(ref/'tools/qa/oleary-stock-native/serve.py',q/'serve.py');shutil.copy2(d/'capture.py',q/'capture.py')
(S/'build.mjs').write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});")
