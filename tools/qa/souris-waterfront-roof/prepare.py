"""Reconstruct the isolated stock-only town witness, no graphics or network."""
from pathlib import Path
import shutil,subprocess,sys
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]);out.mkdir()
app=out/'app';app.mkdir()
REV='a800209a3a5d27175b1017cc24d09c4bf65fe67b'
tracked=['src','index.html','package.json','tsconfig.json','vite.config.ts',
 'tools/art/hangar9-nw-finish','tools/art/basin-head-cannery-finish',
 'tools/art/north-cape-lighthouse','tools/art/summerside-station/roof-finish',
 'tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz']
with subprocess.Popen(['git','-C',str(root),'archive',REV,*tracked],stdout=subprocess.PIPE) as r:
 subprocess.run(['tar','-x','-C',str(app)],stdin=r.stdout,check=True)
 if r.wait():raise RuntimeError('wrong player source')
for n in ('node_modules','public'):(app/n).symlink_to(root/n,target_is_directory=True)
p=app/'src/main.ts'
s=p.read_text();find='    else renderer.render(scene,camera);\n   }finally{stopSouth21?.();}'
put='''    else{
     const ordinary=()=>renderer.render(scene,camera);
     if(!recordOrdinaryTown(renderer,scene,camera,buildings,SITES[activeSite].id,ui.mode,view,f,ordinary))ordinary();
    }
   }finally{stopSouth21?.();}'''
assert s.count(find)==1
p.write_text("import {recordOrdinaryTown} from './render/ordinary-town-witness.ts';\n"+s.replace(find,put))
for n in ('ordinary-town-witness.ts','ordinary-town-pins.generated.ts'):
 shutil.copyfile(Path(__file__).parent/'qa'/n,app/'src/render'/n)
qa=out/'qa';qa.mkdir()
shutil.copyfile(root/'tools/qa/oleary-stock-native/serve.py',qa/'serve.py')
(out/'build.mjs').write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
