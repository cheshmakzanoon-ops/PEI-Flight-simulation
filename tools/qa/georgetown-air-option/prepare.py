"""Prepare a clean local copy, using the archived ordinary build plus the exact signed optional code. No network or original checkout writes."""
from pathlib import Path
import argparse,hashlib,json,shutil,subprocess
p=argparse.ArgumentParser();p.add_argument('out',type=Path);p.add_argument('mode',choices=['product','optical','stress']);a=p.parse_args();base=a.out.resolve();base.mkdir();app=base/'app';app.mkdir();qa=base/'qa';qa.mkdir()
d=Path(__file__).resolve().parent;repo=d.parents[2];ref=d.parent/'georgetown-woodland-air';pin=json.loads((d/'trial-pins.json').read_text());hash_=lambda x:hashlib.sha256(x).hexdigest()
def obj(rev,path):return subprocess.run(['git','-C',str(repo),'show',rev+':'+path],capture_output=True)
paths='src index.html package.json tsconfig.json vite.config.ts tools/art/hangar9-nw-finish tools/art/basin-head-cannery-finish tools/art/north-cape-lighthouse tools/art/summerside-station/roof-finish tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz'.split()
with subprocess.Popen(['git','-C',str(repo),'archive',pin['base'],*paths],stdout=subprocess.PIPE)as child:
 subprocess.run(['tar','-x','-C',str(app)],stdin=child.stdout,check=True);child.stdout.close();assert child.wait()==0
for n in ['node_modules','public']:(app/n).symlink_to(repo/n,target_is_directory=True)
subprocess.run(['patch','--batch','-p1','-i',str(d/'trial-main.patch')],cwd=app,check=True)
for name,q in pin['production'].items():
 target=app/name
 if target.exists()and hash_(target.read_bytes())==q:continue
 # Optional sources may have evolved since the trial. Prefer the current matching file, then locate its actual historical blob.
 local=repo/name;v=local.read_bytes()if local.is_file()else None
 if v is None or hash_(v)!=q:
  v=None
  for rev in subprocess.check_output(['git','-C',str(repo),'log','--all','--format=%H','--',name],text=True).splitlines():
   res=obj(rev,name)
   if res.returncode==0 and hash_(res.stdout)==q:v=res.stdout;break
 assert v is not None and hash_(v)==q,'missing signed source '+name
 target.parent.mkdir(exist_ok=True,parents=True);target.write_bytes(v)
assert all(hash_((app/x).read_bytes())==v for x,v in pin['production'].items())
main=app/'src/main.ts';s=main.read_text();old="else if(forestPreview)forestPreview.render(()=>renderer.render(scene,camera));";assert s.count(old)==1
if a.mode=='optical':
 s=s.replace('import { Vegetation }',"import {foliageStudy,installForestObserver} from './render/woodland-air-witness.ts';\nimport { Vegetation }").replace(' renderer.outputColorSpace=THREE.SRGBColorSpace;',' installForestObserver(renderer);\n renderer.outputColorSpace=THREE.SRGBColorSpace;').replace(old,"else if(forestPreview){const direct=()=>renderer.render(scene,camera);if(!foliageStudy.take(renderer,scene,camera,vegetation,SITES[activeSite].id,ui.mode,view,f,forestPreview,direct))forestPreview.render(direct);}")
 shutil.copy2(d/'witness.ts',app/'src/render/woodland-air-witness.ts');shutil.copy2(ref/'air.ts',app/'src/render/woodland-air-study.ts')
 raw=subprocess.check_output(['node','--experimental-transform-types',str(ref/'source.mjs'),str(app),str(repo/'docs/qa/regional-roof-screen/georgetown-stock-native.json')])
 (base/'source.json').write_bytes(raw);man=json.loads(raw);roots=man.pop('records');assert man==json.loads((repo/'docs/qa/georgetown-woodland-air/stock-domain.json').read_bytes())
 (app/'src/render/woodland-air-keys.ts').write_text('export const stockRoster:number[][]='+json.dumps(roots,separators=(',',':'))+';\n')
elif a.mode=='stress':
 s=s.replace('import { Vegetation }',"import {forestStress,installForestStress} from './render/woodland-air-stress.ts';\nimport { Vegetation }").replace(' renderer.outputColorSpace=THREE.SRGBColorSpace;',' installForestStress(renderer);\n renderer.outputColorSpace=THREE.SRGBColorSpace;').replace(old,"else if(forestPreview){const direct=()=>renderer.render(scene,camera);if(!forestStress(renderer,scene,camera,vegetation,SITES[activeSite].id,ui.mode,view,f,forestPreview,direct))forestPreview.render(direct);}")
 shutil.copy2(d/'stress-witness.ts',app/'src/render/woodland-air-stress.ts')
if a.mode!='product':
 main.write_text(s);assert hash_(main.read_bytes())==pin['observerMain'][a.mode]
shutil.copy2(repo/'tools/qa/oleary-stock-native/serve.py',qa/'serve.py')
for n in {'optical':['capture.py'],'product':['lifecycle.py'],'stress':['stress.py','unbounded-response.py']}[a.mode]:shutil.copy2(d/n,qa/n)
(base/'build.mjs').write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});")
print('Verified',a.mode,'player:',hash_(main.read_bytes()))
