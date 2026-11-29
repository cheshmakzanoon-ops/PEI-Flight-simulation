from pathlib import Path
import shutil,subprocess,sys
q=Path(__file__).resolve().parent
root,out=map(Path,sys.argv[1:])
out.mkdir();app=out/'app';app.mkdir();qa=out/'qa';qa.mkdir()
BASE='01aaca803ab61b149ae5ad172170d658e54928f3'
files=['src','index.html','package.json','tsconfig.json','vite.config.ts',
 'tools/art/hangar9-nw-finish','tools/art/basin-head-cannery-finish','tools/art/north-cape-lighthouse',
 'tools/art/summerside-station/roof-finish','tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz']
with subprocess.Popen(['git','-C',str(root),'archive',BASE,*files],stdout=subprocess.PIPE)as p:
 subprocess.run(['tar','-x','-C',str(app)],stdin=p.stdout,check=True)
 if p.wait():raise ValueError('not the pinned original game')
for t in ('public','node_modules'):(app/t).symlink_to(root/t,target_is_directory=True)
p=app/'src/main.ts';s=p.read_text()
old='    else renderer.render(scene,camera);\n   }finally{stopSouth21?.();}'
new='''    else{
     const ordinary=()=>renderer.render(scene,camera);
     if(!recordKingsEdge(renderer,scene,camera,world,SITES[activeSite].id,ui.mode,view,f,ordinary))ordinary();
    }
   }finally{stopSouth21?.();}'''
if s.count(old)!=1:raise ValueError('ordinary original canopy delegate changed')
p.write_text("import {recordKingsEdge} from './render/kings-seam-stock.ts';\n"+s.replace(old,new))
p=app/'src/render/detail.ts';s=p.read_text()
anchor='  return t;'
fresh="""  if(verified&&['28-12','29-12','28-13','29-13'].includes(id)&&catalog.version===1&&catalog.columns===32&&catalog.rows===22&&catalog.tilePixels===640&&
     catalog.bounds?.length===4&&[-64.47,45.94,-61.93,47.10].every((v,i)=>catalog.bounds?.[i]===v))
   kingsStockDetailReceipt.set(t,{id,sha:verified,bytes:a.bytes,pack:a.pack,offset:a.offset});
  return t;"""
assert s.count(anchor)==1
declaration='export const kingsStockDetailReceipt=new WeakMap<THREE.Texture,{id:string;sha:string;bytes:number;pack:number;offset:number}>();'
s=s.replace("import {DetailTemporaryError,detailHttpTemporary} from './detail-retry.ts';","import {DetailTemporaryError,detailHttpTemporary} from './detail-retry.ts';\n"+declaration)
p.write_text(s.replace(anchor,fresh))
shutil.copyfile(q/'qa/kings-seam-stock.ts',app/'src/render/kings-seam-stock.ts')
shutil.copyfile(root/'tools/qa/oleary-stock-native/serve.py',qa/'serve.py')
(out/'build.mjs').write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
