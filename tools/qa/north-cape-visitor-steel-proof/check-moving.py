#!/usr/bin/env python3
"""Compile the real North Cape candidate with before-pin observation; never poses a camera."""
import argparse,base64,functools,http.server,importlib.util,io,json,shutil,subprocess,tempfile,threading
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
Q=argparse.ArgumentParser()
for k in ('checkout','deps','out'):Q.add_argument('--'+k,type=Path,required=True)
Q.add_argument('--chromium',required=True);Q.add_argument('--size',default='1080x700');Q.add_argument('--dpr',type=float,default=1.);a=Q.parse_args();width,height=map(int,a.size.split('x'));size=[int(width*a.dpr),int(height*a.dpr),a.dpr]
repo=a.checkout.resolve();deps=a.deps.resolve();a.out=a.out.resolve()
assert repo!=a.out and repo not in a.out.parents
source=importlib.util.spec_from_file_location('fx',repo/'tools/qa/fixed-scenery.py')
fx=importlib.util.module_from_spec(source);source.loader.exec_module(fx)
def stage(d):
 for name in ('index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts'):shutil.copy2(repo/name,d/name)
 shutil.copytree(repo/'src',d/'src');shutil.copytree(repo/'tools/art',d/'tools/art',ignore=shutil.ignore_patterns('node_modules','__pycache__'))
 (d/'public').symlink_to(repo/'public',target_is_directory=True);(d/'node_modules').symlink_to(deps,target_is_directory=True)
 f=d/'src/main.ts';text=f.read_text()
 text=fx.once(text,' const capeGL=renderer.getContext(),capeNative=',"""
 const qaCape=(window as any).northCapeReplay={frames:{},arm:'normal',calls:[],geometry:{},begin:null,ground:null};
 const qaCapeDraw=renderer.renderBufferDirect,qaCapeGL=renderer.getContext();

 const qaIDs=new WeakMap();let qaIdentity=1;
 const qaID=(x:any)=>{if(!x)return 0;let id=qaIDs.get(x);if(!id){id=qaIdentity++;qaIDs.set(x,id);}return id;};
 const qaCapePrograms=new WeakMap(),qaCapeMeshes=new WeakMap();let qaCapeNext=1,qaCapeMeshNext=1;
 const qaCapeMarkers=new WeakMap(),qaVisitor=new WeakMap();
 const qaCapeGround=new WeakMap();let qaCapeGroundNext=1;
 renderer.renderBufferDirect=function(c:any,s:any,g:any,m:any,o:any,k:any){
  // Object identity remains original. Only an explicitly armed counterfactual returns
  // before a candidate draw or substitutes its same-format marker material.
  (qaCape as any).sequence?.push([qaID(c),qaID(s),qaID(g),qaID(m),qaID(o),qaID(k)]);
  const role=o.name==='North Cape tower, authored timber and gallery'?'solid':o.name==='North Cape tower, illustrative lantern glazing'?'pane':'';
  const isGround=o===qaCape.ground;
  const visitor=o===(buildings as any)?.meshes?.get('q2232');
  if(visitor){
   const original=m,arm=qaCape.arm;
   if(typeof arm==='string'&&arm.startsWith('visitor:')){
    if(!m.isShaderMaterial||g.index!==null||g.drawRange.start!==0||g.drawRange.count!==Infinity)
     throw Error('unregistered live q2232 model');
    let variants=qaVisitor.get(original);if(!variants)qaVisitor.set(original,variants=new Map());
    let alt=variants.get(arm);
    if(!alt){
     const textures=Object.values(original.uniforms).map((x:any)=>x.value).filter((x:any)=>x?.isTexture)
       .map((x:any)=>[x,x.source,x.version,x.source.version]);
     alt=new THREE.ShaderMaterial().copy(Object.create(original,{uniforms:{value:{}}}));
     alt.uniforms=original.uniforms;
     if(textures.some(([x,src,v,sv]:any)=>x.source!==src||x.version!==v||src.version!==sv))
      throw Error('q2232 marker must not change any source texture');
     const end='#include <colorspace_fragment>',m0=original.vertexShader.match(/void main\\s*\\(\\)\\s*\\{/g);
     if(m0?.length!==1||original.fragmentShader.split(end).length!==2)throw Error('stock q2232 shader ABI');
     const selection=arm.includes('roof')?[180,216]:[96,180],level=arm.endsWith(':1')?'1.':'0.';
     alt.vertexShader='flat varying int qaVisitorRole;'+original.vertexShader.replace(m0[0],
      m0[0]+'qaVisitorRole=gl_VertexID>='+selection[0]+'&&gl_VertexID<'+selection[1]+'?1:0;');
     alt.fragmentShader='flat varying int qaVisitorRole;'+original.fragmentShader.replace(end,
      end+'\\n if(qaVisitorRole==1)gl_FragColor.rgb=vec3('+level+');');
     variants.set(arm,alt);
    }
    m=alt;
   }
   qaCape.calls.push({role:'visitor source tile',vertexCount:g.attributes.position.count,original:m===original,
    candidate:typeof m.fragmentShader==='string'&&m.fragmentShader.includes('ncVisitorFinish'),
    linked:(()=>{const p=renderer.properties.get(m).currentProgram?.program;return !!p&&qaCapeGL.isProgram(p)&&qaCapeGL.getProgramParameter(p,qaCapeGL.LINK_STATUS)===true;})()});
   if(!qaCape.visitorPositions)
    qaCape.visitorPositions={matrix:o.matrixWorld.elements.slice(),position:Array.from(g.attributes.position.array),roofFlag:Array.from(g.attributes.topFlag.array),
    noIndex:g.index===null};
  }
  if(!role&&!isGround)return qaCapeDraw.call(this,c,s,g,m,o,k);
  const arm=qaCape.arm,old=m;
  if(role&&arm==='old')return;
  if(role&&typeof arm==='string'&&arm.startsWith(role)){
   const index=arm.endsWith('W')?1:0;
   let variants=qaCapeMarkers.get(m);
   if(!variants){variants=[0,1].map(n=>{
    const marker=m.clone();marker.customProgramCacheKey=()=>('north-cape-proof-'+role+'-'+n);
    marker.onBeforeCompile=(shader:any)=>{
     if(shader.fragmentShader.split('#include <dithering_fragment>').length!==2)throw Error('signed marker anchor');
     shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\\n gl_FragColor.rgb=vec3('+n+'.0);');
    };
    return marker;
   });qaCapeMarkers.set(m,variants);}
   m=variants[index];
  }
  const result=qaCapeDraw.call(this,c,s,g,m,o,k);
  if(isGround){
   let id=qaCapeGround.get(g);if(!id){id=qaCapeGroundNext++;qaCapeGround.set(g,id);}
   qaCape.calls.push({role:'ground',id,name:o.name});
  }
  if(role){
   const p=qaCapeGL.getParameter(qaCapeGL.CURRENT_PROGRAM);let pid=qaCapePrograms.get(p);
   if(!pid){pid=qaCapeNext++;qaCapePrograms.set(p,pid);}
   let mid=qaCapeMeshes.get(o);if(!mid){mid=qaCapeMeshNext++;qaCapeMeshes.set(o,mid);}
   if(!qaCape.geometry[mid])qaCape.geometry[mid]={
    role,name:o.name,pos:Array.from(g.attributes.position.array),index:g.index?Array.from(g.index.array):null,
    count:g.attributes.position.count,
   };
   qaCape.calls.push({role,pid,mid,orig:m===old,linked:qaCapeGL.getProgramParameter(p,qaCapeGL.LINK_STATUS),
    draw:[g.drawRange.start,Number.isFinite(g.drawRange.count)?g.drawRange.count:null],matrix:o.matrixWorld.elements.slice(),
    opacity:m.opacity,transparent:m.transparent,depthTest:m.depthTest,depthWrite:m.depthWrite,side:m.side,blend:m.blending});
  }
  return result;
 };
 const capeGL=renderer.getContext(),capeNative=""")
 text=fx.once(text,"ready:visitorReady,mode:'coat',", "ready:visitorReady,mode:((qaCape as any).finishMode??'coat'),")
 text=fx.once(text,' const endRidge=world.beginKingsRidgeDraw(camera);',' qaCape.calls=[];(qaCape as any).sequence=[];qaCape.ground=world.northCapeLightGroundOwner([-61176.34124825946,-62001.40112926205,-61167.541248259455,-61992.601129262046])?.mesh;\n const endRidge=world.beginKingsRidgeDraw(camera);')
 text=fx.after_world_paint(text,"""
 if(SITES[activeSite].id==='northcape-light-low'&&ui.mode==='flight'&&view===0){
  const d=Math.hypot(f.x+60641.94124825952,f.z+61909.001129262324);
  const hit=[286,345,610].find(k=>d>=k&&!qaCape.frames[k]);
  if(hit!==undefined){
   const g=renderer.getContext(),take=()=>({img:renderer.domElement.toDataURL(),
    calls:qaCape.calls.slice(),sequence:(qaCape as any).sequence.slice(),stats:[renderer.info.render.calls,renderer.info.render.triangles]});
   const actual=take();
   const frame={d,pose:[f.x,f.y,f.z,f.heading],camera:camera.position.toArray(),view:camera.matrixWorldInverse.elements.slice(),
    prj:camera.projectionMatrix.elements.slice(),viewport:[renderer.domElement.width,renderer.domElement.height,renderer.getPixelRatio()],actual,
    coverage:g.getParameter(g.SAMPLES),err:g.getError(),phase:capeLightPreview?.phase??'absent',visitorPhase,visitorDraw,visitorProfile:visitorSteel?.profile,arms:{} as Record<string,unknown>};
   try{
    for(const [name,arm,mode] of [['stock','normal','stock'],['coat','normal','coat'],['repeat','normal','coat'],
      ['variantZero','normal','variant-zero'],['stockRestore','normal','stock'],
      ['solidW','solidW','stock'],['solidB','solidB','stock'],['paneW','paneW','stock'],['paneB','paneB','stock'],
      ['visitor:roof:0','visitor:roof:0','stock'],['visitor:roof:1','visitor:roof:1','stock'],
      ['visitor:walls:0','visitor:walls:0','stock'],['visitor:walls:1','visitor:walls:1','stock'],
      ['finalRestore','normal','coat']]){
     qaCape.arm=arm;qaCape.calls=[];(qaCape as any).sequence=[];(qaCape as any).finishMode=mode;
     if(!capeLightPreview)throw Error('original light absent');
     capeLightPreview.render(renderer,camera,paintCapeWorld);
     frame.arms[name]=take();
    }
   }finally{qaCape.arm='normal';(qaCape as any).finishMode=undefined;}
   qaCape.frames[hit]=frame;
  }
 }
 """)
 f.write_text(text)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def raw(q):return base64.b64decode(q.split(',',1)[1])
def rgba(q):return np.asarray(Image.open(io.BytesIO(raw(q))).convert('RGBA'),dtype=np.int16)
def run(browser,url):
 page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=a.dpr);errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.goto(url+'/?departure=northcape-light-low&diagnostics&northCapeVisitorSteel',wait_until='domcontentloaded')
 page.wait_for_function("window.islandAirNorthCapeVisitorSteel?.shown===true&&window.islandAirNorthCapeLightPreview?.phase==='ready'&&window.islandAirDiagnostics?.mode==='dispatch'&&/ready/i.test(document.querySelector('#local-scenery')?.textContent??'')",timeout=150000)
 ready=page.evaluate('({light:window.islandAirNorthCapeLightPreview,visitor:window.islandAirNorthCapeVisitorSteel})')
 page.locator('button#start').click()
 report={};failed=[]
 for k in (286,345,610):
  page.wait_for_function('(k)=>!!window.northCapeReplay?.frames[k]',arg=k,timeout=115000)
  rec=page.evaluate('(k)=>window.northCapeReplay.frames[k]',k)
  src={'actual':rec.pop('actual'),**rec.pop('arms')}
  report[str(k)]={**rec,'ready':ready,'a':{x:{k:v for k,v in q.items()if k!='img'}for x,q in src.items()},'errors':errors}
  for phase,cap in src.items():(a.out/f'{k}-{phase.replace(chr(58),chr(45))}.png').write_bytes(raw(cap['img']))
  A={kind:rgba(q['img'])for kind,q in src.items()}
  d=np.max(abs(A['coat'][:,:,:3]-A['stock'][:,:,:3]),axis=2)
  def scope(x,y):
   z=np.max(abs(A[x][:,:,:3]-A[y][:,:,:3]),axis=2)
   return z>0, z==255
  roof,pure=scope('visitor:roof:1','visitor:roof:0');wall,wallp=scope('visitor:walls:1','visitor:walls:0')
  solid,_=scope('solidW','solidB');pane,_=scope('paneW','paneB')
  olds,news=src['stock']['sequence'],src['coat']['sequence']
  order=len(olds)==len(news) and all([*a[:3],*a[4:]]==[*b[:3],*b[4:]] for a,b in zip(olds,news))
  swapped=sum(a[3]!=b[3] for a,b in zip(olds,news))
  checks={'actual':np.array_equal(A['actual'],A['coat']),'repeat':np.array_equal(A['coat'],A['repeat']),
   'zero':np.array_equal(A['stock'],A['variantZero']),'stockRestore':np.array_equal(A['stock'],A['stockRestore']),
   'finalRestore':np.array_equal(A['actual'],A['finalRestore']),'equalAlpha':all(np.array_equal(v[:,:,3],A['actual'][:,:,3]) for v in A.values()),
   'exactDrawOrderAndPeers':order and swapped==(1 if k!=610 else 0),
   'stats':src['stock']['stats']==src['actual']['stats']==src['coat']['stats']==src['variantZero']['stats']}
  score={'changed':int((d>0).sum()),'strong':int((d>2).sum()),'pureRoofStrong':int(((d>2)&pure).sum()),
   'outsideRoof':int(((d>0)&~roof).sum()),'pureWallsChanged':int(((d>0)&wallp).sum()),
   'lightChanged':int(((d>0)&(solid|pane)).sum()),'roofAny':int(roof.sum()),'roofPure':int(pure.sum()),
   'wallAny':int(wall.sum()),'wallPure':int(wallp.sum()),'solid':int(solid.sum()),'glazing':int(pane.sum()),'swapped':swapped,
   'holds':{x:bool(v)for x,v in checks.items()}}
  report[str(k)]['score']=score
  print(k,rec['d'],rec['visitorPhase'],rec['visitorProfile'],rec.get('visitorDraw'),score,flush=True)
  common=k<=rec['d']<=k+6.5 and rec['viewport']==size and rec['coverage']==4 and not errors and not rec['err']   and rec['visitorPhase']=='active' and all(checks.values()) and not(score['outsideRoof'] or score['pureWallsChanged'] or score['lightChanged'])
  if not common or (k in (286,345) and not (pure.sum()>=500 and wallp.sum()>=350 and score['pureRoofStrong']>=350)) or (k==610 and score['changed']):
   failed.append(k)
  (a.out/'phases.json').write_text(json.dumps(report,indent=2)+'\n')
 (a.out/'stock-visitor-geometry.json').write_text(json.dumps(page.evaluate('window.northCapeReplay.visitorPositions'),separators=(',',':'))+'\n')
 (a.out/'geometry.json').write_text(json.dumps(page.evaluate('window.northCapeReplay.geometry'),separators=(',',':'))+'\n')
 page.close()
 if failed:raise AssertionError('North Cape held at fixed true windows '+repr(failed))
a.out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(prefix='pei-north-light-runtime-') as temp:
 work=Path(temp);stage(work)
 with (a.out/'build.log').open('w') as log:subprocess.run(['node',str(deps/'vite/bin/vite.js'),'build'],cwd=work,stdout=log,stderr=log,check=True)
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(work/'dist'))) as server,sync_playwright() as pw:
  threading.Thread(target=server.serve_forever,daemon=True).start()
  with pw.chromium.launch(executable_path=a.chromium,args=fx.FLAGS) as browser:
   run(browser,f'http://127.0.0.1:{server.server_port}')
