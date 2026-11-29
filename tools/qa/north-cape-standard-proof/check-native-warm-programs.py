#!/usr/bin/env python3
"""Compile the real North Cape candidate with before-pin observation; never poses a camera."""
import argparse,base64,functools,http.server,importlib.util,io,json,shutil,subprocess,tempfile,threading
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
Q=argparse.ArgumentParser()
for k in ('checkout','deps','out'):Q.add_argument('--'+k,type=Path,required=True)
Q.add_argument('--chromium',required=True);Q.add_argument('--fault',choices=('none','point','ground'),default='none');a=Q.parse_args()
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
 const qaCapePrograms=new WeakMap(),qaCapeMeshes=new WeakMap();let qaCapeNext=1,qaCapeMeshNext=1;
 const qaCapeMarkers=new WeakMap(),qaCapeWarm=new WeakMap();
 const qaCapeCompile=renderer.compile;
 renderer.compile=function(g:any,c:any,s:any){
  const result=qaCapeCompile.call(this,g,c,s);
  const children=g.children??[];
  if(children.length===2){
   const o=children[0],p=children[1];
   if([11730,1638].includes(o.geometry?.attributes.position.count)&&p.geometry?.attributes.position.count===42&&p.material?.opacity===.49)
    for(const subject of [o,p]){
     const m=subject.material,program=this.properties.get(m)?.currentProgram?.program;
     if(program&&result.has(m))qaCapeWarm.set(m,program);
    }
  }
  return result;
 };
 const qaCapeGround=new WeakMap();let qaCapeGroundNext=1;
 renderer.renderBufferDirect=function(c:any,s:any,g:any,m:any,o:any,k:any){
  // Object identity remains original. Only an explicitly armed counterfactual returns
  // before a candidate draw or substitutes its same-format marker material.
  const role=o.name==='North Cape tower, authored timber and gallery'?'solid':o.name==='North Cape tower, illustrative lantern glazing'?'pane':'';
  const isGround=o===qaCape.ground;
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
   qaCape.calls.push({role,pid,mid,orig:m===old,warmMatches:qaCapeWarm.get(old)===p,linked:qaCapeGL.getProgramParameter(p,qaCapeGL.LINK_STATUS),
    draw:[g.drawRange.start,Number.isFinite(g.drawRange.count)?g.drawRange.count:null],matrix:o.matrixWorld.elements.slice(),
    opacity:m.opacity,transparent:m.transparent,depthTest:m.depthTest,depthWrite:m.depthWrite,side:m.side,blend:m.blending});
  }
  return result;
 };
 const capeGL=renderer.getContext(),capeNative=""")
 text=fx.once(text,' const endRidge=world.beginKingsRidgeDraw(camera);',' qaCape.calls=[];qaCape.ground=world.northCapeLightGroundOwner([-61176.34124825946,-62001.40112926205,-61167.541248259455,-61992.601129262046])?.mesh;\n const endRidge=world.beginKingsRidgeDraw(camera);')
 text=fx.once(text,'  if(dispatch&&capeLightDispatch()){',"""
 const faultMode=__MODE__;
 if(faultMode!=='none'&&qaCape.frames[407]&&!qaCape.fault&&!qaCape.faultArm&&ui.mode==='flight'&&view===0){
   if(faultMode==='point'){
    const group=new THREE.Group(),probe=new THREE.PointLight(0xffffff,0,0);probe.name='QA foreign nested light-list edit';group.add(probe);scene.add(group);
    qaCape.faultArm={groundID:null,undo:()=>group.removeFromParent()};
   }else {
    const bounds=[-61176.34124825946,-62001.40112926205,-61167.541248259455,-61992.601129262046] as const;
    const m=world.northCapeLightGroundOwner(bounds)?.mesh;
    if(!m)throw Error('QA missing old ground identity');
    const old=m.geometry,replacement=old.clone();
    if(replacement===old||replacement.getAttribute('position').array===old.getAttribute('position').array||
       !replacement.getAttribute('position').array.every((v,i)=>v===old.getAttribute('position').array[i]))throw Error('bad bit-identical QA ground substitute');
    m.geometry=replacement;
    qaCape.faultArm={groundID:qaCapeGround.get(old)??null,undo:()=>{m.geometry=old;replacement.dispose();}};
   }
 }
  if(dispatch&&capeLightDispatch()){
 """.replace('__MODE__',json.dumps(a.fault)))
 text=fx.after_world_paint(text,"""

 if(qaCape.faultArm){
  const sunset=qaCape.faultArm;qaCape.faultArm=null;
  qaCape.fault={mode:faultMode,phase:capeLightPreview?.phase,roles:qaCape.calls.map((c:any)=>c.role),
   state:capeLightPreview?.state,xyz:[f.x,f.y,f.z],ordinary:ui.mode,oldGroundID:sunset.groundID,renderedGroundIDs:qaCape.calls.filter((c:any)=>c.role==='ground').map((c:any)=>c.id),counts:[renderer.info.render.calls,renderer.info.render.triangles]};
  sunset.undo();
 }
 if(qaCape.fault&&Number.isFinite(f.x)&&!qaCape.follow&&Math.hypot(f.x-qaCape.fault.xyz[0],f.z-qaCape.fault.xyz[2])>=55){
  qaCape.follow={phase:capeLightPreview?.phase,roles:qaCape.calls.map((c:any)=>c.role),state:capeLightPreview?.state,along:[f.x,f.z],ordinary:ui.mode};
 }
 if(SITES[activeSite].id==='northcape-light-low'&&ui.mode==='flight'&&view===0){
  const d=Math.hypot(f.x+60641.94124825952,f.z+61909.001129262324);
  const hit=[286,407,610].find(k=>d>=k&&!qaCape.frames[k]);
  if(hit!==undefined){
   const g=renderer.getContext(),take=()=>({img:renderer.domElement.toDataURL(),
    calls:qaCape.calls.slice(),stats:[renderer.info.render.calls,renderer.info.render.triangles]});
   const actual=take();
   const frame={d,pose:[f.x,f.y,f.z,f.heading],camera:camera.position.toArray(),view:camera.matrixWorldInverse.elements.slice(),
    prj:camera.projectionMatrix.elements.slice(),viewport:[renderer.domElement.width,renderer.domElement.height,renderer.getPixelRatio()],actual,
    coverage:g.getParameter(g.SAMPLES),err:g.getError(),phase:capeLightPreview?.phase??'absent',arms:{} as Record<string,unknown>};
   try{
    for(const [name,arm] of [['stock','old'],['normal','normal'],['solidW','solidW'],['solidB','solidB'],
      ['paneW','paneW'],['paneB','paneB'],['stockRestore','old'],['normalRestore','normal']]){
     if(typeof name!=='string')continue;
     qaCape.arm=arm;qaCape.calls=[];renderer.render(scene,camera);frame.arms[name]=take();
    }

     if(hit===407){
       // Native peer depth/ordering control only; the blocker is not a game asset.
       const blockerGeometry=new THREE.PlaneGeometry(16,18);
       const blockerMaterial=new THREE.MeshBasicMaterial({color:0x71877a,depthWrite:true,depthTest:true,transparent:false});
       const blocker=new THREE.Mesh(blockerGeometry,blockerMaterial);
       const sight=new THREE.Vector3(-61171.941248259456,14.959488561540124,-61997.00112926205);
       blocker.position.copy(camera.position).lerp(sight,.5);blocker.quaternion.copy(camera.quaternion);
       blocker.name='QA full foreground occlusion control';scene.add(blocker);
       try{
        for(const [name,arm] of [['occluderStock','old'],['occluderCandidate','normal'],['occluderRestore','old']]){
         qaCape.arm=arm;qaCape.calls=[];renderer.render(scene,camera);frame.arms[name]=take();
        }
       }finally{blocker.removeFromParent();blockerGeometry.dispose();blockerMaterial.dispose();}
     }
   }finally{qaCape.arm='normal';}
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
 page=browser.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.goto(url+'/?departure=northcape-light-low&diagnostics',wait_until='domcontentloaded')
 page.wait_for_function("window.islandAirNorthCapeLightPreview?.phase==='ready'&&window.islandAirDiagnostics?.mode==='dispatch'&&/ready/i.test(document.querySelector('#local-scenery')?.textContent??'')",timeout=150000)
 ready=page.evaluate('window.islandAirNorthCapeLightPreview')
 page.locator('button#start').click()
 report={};failed=[]
 for k in (286,407,610):
  page.wait_for_function('(k)=>!!window.northCapeReplay?.frames[k]',arg=k,timeout=115000)
  rec=page.evaluate('(k)=>window.northCapeReplay.frames[k]',k)
  src={'actual':rec.pop('actual'),**rec.pop('arms')}
  report[str(k)]={**rec,'ready':ready,'a':{x:{k:v for k,v in q.items()if k!='img'}for x,q in src.items()},'errors':errors}
  for phase,cap in src.items():(a.out/f'{k}-{phase}.png').write_bytes(raw(cap['img']))
  A={kind:rgba(q['img'])for kind,q in src.items()}
  delta=np.max(abs(A['stock'][:,:,:3]-A['normal'][:,:,:3]),axis=2)
  opaque=np.max(abs(A['solidW'][:,:,:3]-A['solidB'][:,:,:3]),axis=2)>0
  glass=np.max(abs(A['paneW'][:,:,:3]-A['paneB'][:,:,:3]),axis=2)>0
  ds=(np.array(src['normal']['stats'])-src['stock']['stats']).tolist()
  stats=report[str(k)]['score']=dict(difference=int((delta>0).sum()),strong=int((delta>2).sum()),solid=int(opaque.sum()),glass=int(glass.sum()),
   exterior=int(((delta>0)&~(opaque|glass)).sum()),alpha=int((A['stock'][:,:,3]!=A['normal'][:,:,3]).sum()),counts=ds,
   actualExact=bool(np.array_equal(A['actual'],A['normal'])),actualStats=src['actual']['stats']==src['normal']['stats'],
   stockRestored=bool(np.array_equal(A['stock'],A['stockRestore'])),scopeRestored=bool(np.array_equal(A['normal'],A['normalRestore'])))

  if k==407:
   oc=report[str(k)]['occludedScore']={
     'sameRGBA':bool(np.array_equal(A['occluderStock'],A['occluderCandidate'])),
     'oldRestoreRGBA':bool(np.array_equal(A['occluderStock'],A['occluderRestore'])),
     'twoCandidateStillSubmitted':sorted(c['role']for c in src['occluderCandidate']['calls']if c['role']!='ground')==['pane','solid']}
   if not all(oc.values()):failed.append('occlusion407')
   print('native isolated foreground control',oc,flush=True)
  (a.out/'phases.json').write_text(json.dumps(report,indent=2)+'\n')
  print(k,rec,stats,[(i['role'],i.get('pid'))for i in src['actual']['calls']],flush=True)
  common=k<=rec['d']<=k+6.5 and rec['viewport']==[1080,700,1] and rec['coverage']==4 and not errors and not rec['err'] and stats['actualExact'] and stats['actualStats'] and stats['stockRestored'] and stats['scopeRestored'] and not stats['alpha'] and not stats['exterior']
  ground=all(sum(c['role']=='ground' for c in row['calls'])==1 for row in src.values())
  if k<610:
   product=[c for c in src['actual']['calls']if c['role'] in ('solid','pane')]
   owns=len(product)==2 and [c['role']for c in product]==['solid','pane'] and all(c['orig'] and c['linked'] and c['warmMatches'] and c['depthTest'] for c in product) and product[0]['depthWrite'] and not product[1]['depthWrite'] and product[1]['transparent'] and product[1]['opacity']==.49 and product[1]['side']==0
   ok=common and ground and owns and ds==[2,3924] and stats['strong']>=({286:700,407:2500}[k]) and stats['glass']>0
  else:ok=common and ds==[0,0] and all(not stats[t]for t in ('difference','solid','glass'))
  if not ok:failed.append(k)
 if a.fault!='none':
  page.wait_for_function('!!window.northCapeReplay?.follow',timeout=45000)
  result=page.evaluate('()=>[window.northCapeReplay.fault,window.northCapeReplay.follow]')
  if not all(q['phase']=='held' and q['ordinary']=='flight' and not q['state']['mounted'] and not set(q['roles'])&{'solid','pane'} for q in result):failed.append('fault/'+a.fault)
  if a.fault=='ground':
   fault=result[0]
   if not fault['oldGroundID'] or not fault['renderedGroundIDs'] or fault['oldGroundID'] in fault['renderedGroundIDs']:failed.append('fault/ground-native-owner')
  (a.out/'fault-controls.json').write_text(json.dumps(result,indent=2)+'\n')
  print('first and later exact source refusal:',result,flush=True)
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
