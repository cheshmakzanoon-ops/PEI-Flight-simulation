"""Locally replay the registered paint and the actual game camera. Leaves the checkout untouched."""
from pathlib import Path
import argparse,base64,hashlib,http.server,importlib.util,json,os,re,shutil,subprocess,sys,threading
from io import BytesIO
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

def once(s,b,a):
 if s.count(b)!=1:raise ValueError('Source integration changed, inspect before replay: '+b)
 return s.replace(b,a)
def write(p,s):p.write_text(s,encoding='utf-8')
def sha(b):return hashlib.sha256(b).hexdigest()
def read_png(s):return base64.b64decode(s.split(',',1)[1],validate=True)
def stage(root,work):
 app=work/'app';app.mkdir();shutil.copytree(root/'src',app/'src');shutil.copytree(root/'tools/art',app/'tools/art')
 # Several enabled scenery chunks already import dev-authored assets. Keep the same source layout.
 for n in ['index.html','package.json','vite.config.ts','tsconfig.json']:shutil.copyfile(root/n,app/n)
 for n in ['node_modules','public']:(app/n).symlink_to(root/n,target_is_directory=True)
 pp=app/'src/render/runway-paint.ts';new=pp.read_text();old=once(new,'g.scale(1,-1);g.fillText','g.scale(1,1.0);g.fillText')
 write(pp.with_name('qa-designator-old.ts'),old);write(pp.with_name('qa-designator-none.ts'),once(new,'g.fillText(r.ends[e],0,0,69);','/* diagnostic: number contribution removed */'))
 world=app/'src/render/world.ts';s=world.read_text();s="import {runwayAtlas as priorNumericPaint} from './qa-designator-old.ts';\nimport {runwayAtlas as noNumericPaint} from './qa-designator-none.ts';\n"+s
 write(world,once(s,'   const paint=runwayAtlas();','''   const paint=runwayAtlas(), priorNum=priorNumericPaint(), noNum=noNumericPaint();
   const width=paint.map.image.width, height=paint.map.image.height;
   const guard=document.createElement('canvas');guard.width=width;guard.height=height;
   const c=guard.getContext('2d')!;c.drawImage(priorNum.map.image,0,0);c.fillStyle='#ff00ff';
   for(const [i,r] of RUNWAYS.entries()) for(const end of [0,1]){
    const a=58*height/r.length,y=end?height-a:a;const t=Math.floor(y)-24,b=Math.ceil(y)+24;
    c.fillRect(i*128+26,t,76,b-t);
   }
   (window as any).__numericQA={map:paint.map,old:priorNum.map.image,new:paint.map.image,
    erased:noNum.map.image,guard,runs:RUNWAYS,flags:[priorNum.map.flipY,paint.map.flipY,
    priorNum.mainSwatchReady(),priorNum.princeSwatchReady(),paint.mainSwatchReady(),paint.princeSwatchReady()]};
   priorNum.map.dispose();noNum.map.dispose();'''))
 main=app/'src/main.ts';s=main.read_text();key="  if(world.tryonRockState==='pending'"
 write(main,once(s,key,'''  (window as any).__readNumbers=()=>{
    const q=(window as any).__numericQA;if(ui.mode!=='flight')throw Error('expected an ordinary user-selected flight');
    const pose={site:SITES[activeSite].id,view:names[view],mode:ui.mode,x:f.x,y:f.y,z:f.z,
     camera:camera.position.toArray(),mat:camera.matrixWorldInverse.toArray(),projection:camera.projectionMatrix.toArray(),revision:THREE.REVISION};
    const shot=(which:string)=>{q.map.image=q[which];q.map.needsUpdate=true;renderer.render(scene,camera);
      return {png:renderer.domElement.toDataURL(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries};};
    const frames:any={};try{for(const mode of ['old','new','erased','guard','restored'])frames[mode]=shot(mode==='restored'?'old':mode);}
    finally{q.map.image=q.new;q.map.needsUpdate=true;renderer.render(scene,camera);}
    return {pose,frames,flags:q.flags};
  };
'''+key))
 write(work/'build.mjs',"""import {build} from './app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:false,copyPublicDir:false}});""")
 subprocess.run(['node','build.mjs'],cwd=work,check=True)
def main():
 here=Path(__file__).resolve().parent;root=here.parents[2];ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--out',required=True,type=Path);ap.add_argument('--chromium',default=os.getenv('CHROMIUM','chromium'));args=ap.parse_args()
 w=args.out.resolve();assert w!=root and root not in w.parents and not w.exists(),'use a fresh temporary directory outside the repo';w.mkdir(parents=True)
 stage(root,w);ss=root/'tools/geodata/holman-native-receivers/serve.py';spec=importlib.util.spec_from_file_location('local_range_server',ss);srv=importlib.util.module_from_spec(spec);spec.loader.exec_module(srv)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),srv.Handler);server.build=(w/'build').resolve();server.public=(root/'public').resolve();thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();url='http://127.0.0.1:'+str(server.server_port)
 issue=[];witness=[]
 try:
  with sync_playwright() as pw:
   b=pw.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
   for site in ['cyyg','cysu']:
    pg=b.new_page(viewport={'width':1000,'height':640},device_scale_factor=1,service_workers='block')
    pg.on('pageerror',lambda err:issue.append(str(err)))
    def forbid(route):issue.append('outside '+route.request.url);route.abort()
    pg.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),forbid);pg.goto(url+'/?departure='+site+'&diagnostics',wait_until='domcontentloaded')
    pg.wait_for_function('(s)=>window.islandAirDiagnostics?.site===s&&window.islandAirDiagnostics?.mode==="dispatch"&&!!window.__readNumbers',arg=site,timeout=180000)
    if not witness:
     atlas=pg.evaluate("""()=>{const q=window.__numericQA,c=document.createElement('canvas');c.width=128;c.height=96;const g=c.getContext('2d'),labels={};for(const r of q.runs)for(const label of r.ends){g.fillStyle='#414546';g.fillRect(0,0,128,96);g.fillStyle='#d6d7c9';g.font='bold 46px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(label,64,48,69);labels[label]=c.toDataURL();}return {old:q.old.toDataURL(),new:q.new.toDataURL(),flags:q.flags,runs:q.runs,labels};}""")
     phase=w/'atlas';phase.mkdir();write(phase/'metadata.json',json.dumps({'revision':'187','r':atlas['runs'],'sameExpectedFlipAndSwatches':atlas['flags']}))
     for k in ['old','new']:(phase/(k+'-atlas.png')).write_bytes(read_png(atlas[k]))
     for label,data in atlas['labels'].items():(phase/('expected-'+label+'.png')).write_bytes(read_png(data))
     with (w/'atlas-result.json').open('w') as out:subprocess.run([sys.executable,str(here/'score-atlas.py'),str(phase)],stdout=out,check=True)
    pg.get_by_role('button',name='Begin flight',exact=True).click()
    pg.wait_for_function('(s)=>{const d=window.islandAirDiagnostics;return d?.site===s&&d?.mode==="flight"&&d.camera==="Chase"&&d.roads&&d.buildings&&d.detail?.ready>0;}',arg=site,timeout=240000)
    out=pg.evaluate('window.__readNumbers()');pg.close();assert out['pose']['revision']=='187' and all(out['flags'])
    images={};receipt={k:out[k] for k in ['pose','flags']};receipt['frames']={}
    for k,f in out['frames'].items():
     raw=read_png(f.pop('png'));(w/(site+'-'+k+'.png')).write_bytes(raw);im=np.asarray(Image.open(BytesIO(raw)).convert('RGBA'));images[k]=im;receipt['frames'][k]={**f,'rgbaSha256':sha(im.tobytes())}
    a,c,no,g,aa=(images[k]for k in ['old','new','erased','guard','restored']);delta=(a!=c).any(2);support=(a!=g).any(2)
    assert np.array_equal(a,aa) and delta.any() and not (delta&~support).any()
    assert len({(f['calls'],f['triangles'],f['geometries']) for f in receipt['frames'].values()})==1
    receipt.update(changed=int(delta.sum()),outsideIndependentGuard=0,guardPixels=int(support.sum()),priorNumberSupport=int((a!=no).any(2).sum()),correctedNumberSupport=int((c!=no).any(2).sum()));witness.append(receipt)
   b.close()
 finally:server.shutdown();server.server_close()
 assert not issue,issue;write(w/'ordinary-result.json',json.dumps(witness,indent=2)+'\n')
if __name__=='__main__':main()
