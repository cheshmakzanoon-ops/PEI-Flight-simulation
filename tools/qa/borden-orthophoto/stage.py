from pathlib import Path
import ast, hashlib, json, subprocess, sys

src,out,deps=(Path(p).resolve() for p in sys.argv[1:4]);base=sys.argv[4]
if sys.flags.optimize:
 raise SystemExit('Run without Python optimization so the native witness checks execute.')
if not out.is_dir() or any(out.iterdir()) or out.is_relative_to(src):
 raise SystemExit('Use an existing, empty witness directory outside the input checkout.')

desired=['index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','src','tools']
archive=subprocess.Popen(['git','archive',base,'--',*desired],cwd=src,stdout=subprocess.PIPE)
subprocess.run(['tar','-x','-C',str(out)],stdin=archive.stdout,check=True);archive.stdout.close();assert archive.wait()==0
(out/'public').symlink_to(src/'public',target_is_directory=True)
(out/'node_modules').symlink_to(deps,target_is_directory=True)
pins_sha=hashlib.sha256((out/'src/render/borden-opaque-pins.ts').read_bytes()).hexdigest()

def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Source annotation drift: '+a[:150])
    return s.replace(a,b)

T=out/'src/render/borden-opaque-scope.ts';origin=hashlib.sha256(T.read_bytes()).hexdigest();a=T.read_text()
a=once(a,'export class BordenOpaqueScope{','''export class BordenOpaqueScope{
 private qaFailure='';
 private qaBodySHA=new WeakMap<Program,string>();
 private qaDeny(entry:Program){
  if(Reflect.get(window,'__bordenLineageDeny')!==true)return false;
  const h=this.qaBodySHA.get(entry);
  return h==='36a7637687409f31d19dbecb9acc0648def9d77af972fcf0c6d34f9800de35f8'||h==='a9f11d483349659ed8efcb5377ecba70bab832b9408a5ddf7aac0d6161bc6029';
 }
 private qaFail(reason:string):false{this.qaFailure=reason;return false;}
 qaTrace(draw:Draw){
  const {object:o,geometry:g,material:m}=draw,shader=asShader(m);
  const gl=this.renderer.getContext() as WebGL2RenderingContext;
  const bp=this.renderer.properties.get(m) as {currentProgram?:NativeProgram;uniforms?:unknown};
  const h=bp.currentProgram,native=h?this.native.get(h):undefined,memo=shader?this.programs.get(shader):undefined;
  const v=shader?.vertexShader,f=shader?.fragmentShader;
  const rawV=h&&h.vertexShader?gl.getShaderSource(h.vertexShader):undefined;
  const rawF=h&&h.fragmentShader?gl.getShaderSource(h.fragmentShader):undefined;
  const definitions=shader?Object.entries(shader.defines??{}).map(([k,x])=>k+'='+x).sort().join(';'):'';
  const box=shader?.uniforms.detailBox?.value;
  const matrix=o.matrixWorld.elements;
  return {why:this.qaFailure,geometry:g?.type,name:o.name,material:m.name,type:m.type,id:o.id,count:g?.getAttribute('position')?.count,
   tile:box?[Math.round(box.x*box.z),Math.round(box.y*box.w)]:null,position:[matrix[12],matrix[13],matrix[14]],uniformsSame:!!shader&&bp.uniforms===shader.uniforms,
   atmosphericLabGain:shader?.uniforms.atmosphericLabGain?.value??null,hasOrtho:!!f?.includes('orthoSharedRows'),
   orthoGain:shader?.uniforms.orthoRowsGain?.value??null,
   shaderBody:v&&f?v+'\\0'+f:null,vertexPrefix:rawV&&v?exactLinkedPrefix(rawV,v,definitions)??null:null,
   fragmentPrefix:rawF&&f?exactLinkedPrefix(rawF,f,definitions)??null:null,
   linkedVertex:rawV??null,linkedFragment:rawF??null,shaderMemo:memo?{accepted:memo.accepted,resolvedSHA:this.qaBodySHA.get(memo)??null}:null,
   nativeMemo:native?{valid:native.valid,definitions:native.definitions===definitions,template:native.template===memo}:null,
   depth:{write:m.depthWrite,test:m.depthTest,func:m.depthFunc,transparent:m.transparent,visible:m.visible},defines:definitions};
 }
''')
a=once(a,"(m.precision!==null&&m.precision!=='highp')||mutatingUniforms.some(k=>k in m.uniforms))return false;","(m.precision!==null&&m.precision!=='highp')||mutatingUniforms.some(k=>k in m.uniforms))return this.qaFail('glsl-version/defines/precision/uniform metadata');")
a=once(a,'if(found&&found.vertex===m.vertexShader&&found.fragment===m.fragmentShader)return found.accepted&&this.linked(m,found);',"if(found&&found.vertex===m.vertexShader&&found.fragment===m.fragmentShader)return this.qaDeny(found)?this.qaFail('explicit QA denial of exact recorded body'):found.accepted?this.linked(m,found):this.qaFail('body hash not yet accepted');")
a=once(a,'if(prev){this.programs.set(m,prev);return prev.accepted&&this.linked(m,prev);}',"if(prev){this.programs.set(m,prev);return this.qaDeny(prev)?this.qaFail('explicit QA denial of exact shared recorded body'):prev.accepted?this.linked(m,prev):this.qaFail('shared body hash not yet accepted');}")
a=once(a,'if(this.sources.size>=72)return false;',"if(this.sources.size>=72)return this.qaFail('body hash registration capacity');")
a=once(a,'void hashBordenCoastShader(pair).then(sha=>{entry.accepted=sha!==undefined&&BORDEN_STOCK_DEPTH_PROGRAMS.has(sha);});\n  return false;',"void hashBordenCoastShader(pair).then(sha=>{if(sha)this.qaBodySHA.set(entry,sha);entry.accepted=sha!==undefined&&BORDEN_STOCK_DEPTH_PROGRAMS.has(sha);});\n  return this.qaFail('first body hash pending');")
a=once(a,'if(!holder||properties.uniforms!==m.uniforms||gl.isContextLost())return false;',"if(!holder||properties.uniforms!==m.uniforms||gl.isContextLost())return this.qaFail(!holder?'no live linked program':properties.uniforms!==m.uniforms?'active uniform dictionary differs':'context lost');")
a=once(a,'if(current)return current.definitions===definitions&&current.template===template&&current.valid;',"if(current)return current.definitions===definitions&&current.template===template&&current.valid||this.qaFail(current.definitions!==definitions?'linked definitions differ':current.template!==template?'linked source owner differs':'linked prefix not admitted');")
a=once(a,'if(!x||!y)return false;',"if(!x||!y)return this.qaFail(!x&&!y?'both linked shader bodies differ':!x?'linked vertex body differs':'linked fragment body differs');")
a=once(a,'if(this.prefixSeals.size>=24)return false;',"if(this.prefixSeals.size>=24)return this.qaFail('linked prefix registration capacity');")
a=once(a,'void check.then(ok=>{entry.valid=ok;});\n  return false;',"void check.then(ok=>{entry.valid=ok;});\n  return this.qaFail('linked prefix first digest pending');")
a=once(a,'  const {object:o,geometry:g,material:m}=draw;\n  if(!(o instanceof T.Mesh)','  this.qaFailure=\'\';const {object:o,geometry:g,material:m}=draw;\n  if(!(o instanceof T.Mesh)')
a=once(a,'o instanceof T.SkinnedMesh||o instanceof T.BatchedMesh||g.indirect!==null||Object.keys(g.morphAttributes).length)return false;',"o instanceof T.SkinnedMesh||o instanceof T.BatchedMesh||g.indirect!==null||Object.keys(g.morphAttributes).length)return this.qaFail('object ownership/depth flags/callbacks');")
a=once(a,'if(custom(m)||!this.shader(shader))return false;',"if(custom(m))return this.qaFail('foreign custom ShaderMaterial hook');if(!this.shader(shader))return false;")
a=once(a,'if(o===ocean)return stockOceanApertureDepth(camera,region,ocean.position.y)!==undefined;',"if(o===ocean)return stockOceanApertureDepth(camera,region,ocean.position.y)!==undefined||this.qaFail('ocean not safely in front of depth plane');")
a=once(a,'if(g instanceof T.InstancedBufferGeometry)return canopy.opaqueCrownDepth(o,g,m,camera);',"if(g instanceof T.InstancedBufferGeometry)return canopy.opaqueCrownDepth(o,g,m,camera)||this.qaFail('resident canopy geometry / buffers / extent');")
a=once(a,'return this.finiteDraw(o as M,g,camera,o instanceof T.InstancedMesh?o:false);',"return this.finiteDraw(o as M,g,camera,o instanceof T.InstancedMesh?o:false)||this.qaFail('native finite geometry / far depth');")
T.write_text(a)
B=out/'src/render/borden-bilinear-background.ts';originalB=hashlib.sha256(B.read_bytes()).hexdigest();a=B.read_text()
stmt='    if(!inputs.opaque.tracks(list[i],camera,unionPixel,ocean as T.Mesh<T.BufferGeometry,T.Material>,inputs.canopy))earlier=false;'
a=once(a,stmt,'''    if(!inputs.opaque.tracks(list[i],camera,unionPixel,ocean as T.Mesh<T.BufferGeometry,T.Material>,inputs.canopy)){
     earlier=false;const tap=Reflect.get(window,'__bordenLineageContext');
     if(tap&&tap.rejected.length<15)tap.rejected.push(inputs.opaque.qaTrace(list[i]));
    }''')
a=once(a,'   return earlier&&land===1&&water===1&&shore===1&&skies===1&&pointOwners===Number(pointExpected);','''   const tap=Reflect.get(window,'__bordenLineageContext');
   if(tap)tap.custody={earlier,land,water,shore,skies,pointOwners,pointExpected,scope:[unionPixel.min.x,unionPixel.min.y,unionPixel.max.x,unionPixel.max.y]};
   return earlier&&land===1&&water===1&&shore===1&&skies===1&&pointOwners===Number(pointExpected);''')
a=once(a,'   return frame.later=future.ok;',"   const tap=Reflect.get(window,'__bordenLineageContext');if(tap)tap.late=future;\n   return frame.later=future.ok;")
a=once(a,'  pool.mesh.onBeforeRender=(r,s,c,g,m,group)=>{','''  function qaStage(name:string,ok:boolean){
   const tap=Reflect.get(window,'__bordenLineageContext');
   if(tap&&(tap.stages??=[]).length<48)tap.stages.push({name,ok});
   return ok;
  }
  pool.mesh.onBeforeRender=(r,s,c,g,m,group)=>{''')
a=once(a,'''   try{guard=!!f&&f.pointExpected&&!f.pointOk&&r===renderer&&s===scene&&c===f.camera&&g===point.geometry&&m===point.material&&group===null&&
    renderer.info.render.frame===f.renderFrame&&own()&&proof.still()&&inView(f.camera)&&
    eq(c.matrixWorldInverse.elements,f.view)&&eq(c.projectionMatrix.elements,f.project)&&opensLate(f.camera,f.order,f.pointExpected)&&laterColors(f);
''','''   try{guard=qaStage('point frame exists',!!f)&&f!.pointExpected&&!f!.pointOk&&
    qaStage('point renderer/owner/frame',r===renderer&&s===scene&&c===f!.camera&&g===point.geometry&&m===point.material&&group===null&&renderer.info.render.frame===f!.renderFrame)&&
    qaStage('point geometry ownership',own())&&qaStage('point persistent original source',proof.still())&&qaStage('point in-view',inView(f!.camera))&&
    qaStage('point exact camera matrices',eq(c.matrixWorldInverse.elements,f!.view)&&eq(c.projectionMatrix.elements,f!.project))&&
    qaStage('point earlier opaque custody',opensLate(f!.camera,f!.order,f!.pointExpected))&&qaStage('point later colour custody',laterColors(f!));
''')
a=once(a,'''    yes=!!f&&!f.armed&&m===variant&&r===renderer&&s===scene&&c===f.camera&&g===geometry&&group===null&&
     renderer.info.render.frame===f.renderFrame&&mesh.visible&&own()&&proof.still()&&inView(f.camera)&&
     eq(c.matrixWorldInverse.elements,f.view)&&eq(c.projectionMatrix.elements,f.project)&&
     (f.pointExpected?sameLastPair(f):opensLate(f.camera,f.order,false)&&laterColors(f));''','''    yes=qaStage('arc frame exists',!!f)&&!f!.armed&&
     qaStage('arc renderer/owner/frame',m===variant&&r===renderer&&s===scene&&c===f!.camera&&g===geometry&&group===null&&renderer.info.render.frame===f!.renderFrame&&mesh.visible)&&
     qaStage('arc geometry ownership',own())&&qaStage('arc persistent original source',proof.still())&&qaStage('arc in-view',inView(f!.camera))&&
     qaStage('arc exact camera matrices',eq(c.matrixWorldInverse.elements,f!.view)&&eq(c.projectionMatrix.elements,f!.project))&&
     (f!.pointExpected?qaStage('arc expects completed point pass',sameLastPair(f!)):
      qaStage('arc earlier opaque custody',opensLate(f!.camera,f!.order,false))&&qaStage('arc later colour custody',laterColors(f!)));''')
a=once(a,'      if(!ref){reset();return;}','''      const tap=Reflect.get(window,'__bordenLineageContext');
      if(tap)tap.geometry={authority:diag,centreCount:ref?.centres.length??null,stockGroundTriangleCount:ground.length,stockArcTriangleCount:curtain.length};
      if(!ref){reset();return;}''')
B.write_text(a)

places=out/'src/sim/places.ts';a=places.read_text();i=a.index('\n];')+1
ref=ast.parse((out/'tools/qa/borden-flight-coast.py').read_text())
routes=next(ast.literal_eval(n.value)for n in ref.body if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='ROUTES'for t in n.targets));row=routes[1]
places.write_text(a[:i]+' '+json.dumps(row)+',\n'+a[i:])

main=out/'src/main.ts';a=main.read_text();anc="  if(world.tryonRockState==='pending'"
hook='''
  Reflect.set(window,'__bordenLineageFrame',(full=false)=>{
   const trueFlight=ui.mode==='flight'&&names[view]==='Chase';
   if(!trueFlight)throw Error('Lineage capture only in ordinary Chase flight');
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,sky=(world as any).sky.material.uniforms.skyDiagnostic;
   if(sky.value!==0)throw Error('Unexpected linked sky state');
   const buffers:Record<string,string>={};
   const armed=(repair:boolean,deny:boolean,mark:boolean,key:string,trace?:{rejected:unknown[];custody:unknown;late:unknown})=>{
    if(trace)Reflect.set(window,'__bordenLineageContext',trace);
    if(deny)Reflect.set(window,'__bordenLineageDeny',true);
    const release=repair?world.beginBordenShoreArc(camera):undefined;
    sky.value=Number(mark);
    try{
     renderer.render(scene,camera);const out=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out);
     if(full)buffers[key]=renderer.domElement.toDataURL('image/png');
     return {out,counts:[renderer.info.render.calls,renderer.info.render.triangles,renderer.info.render.points],armed:!!release};
    }finally{sky.value=0;release?.();Reflect.deleteProperty(window,'__bordenLineageContext');Reflect.deleteProperty(window,'__bordenLineageDeny');}
   };
   const eq=(a:Uint8Array,b:Uint8Array)=>a.every((v,i)=>v===b[i]);
   const q={rejected:[] as unknown[],custody:null,late:null},ordinary=armed(false,false,false,'stock'),after=armed(true,false,false,'repair',q);
   const restored=armed(false,false,false,'restore');
   const sameRGB=eq(ordinary.out,after.out);
   let detail:Record<string,unknown>|undefined;
   if(full){
    const t={rejected:[] as unknown[],custody:null,late:null},denied=armed(true,true,false,'denied',t),repair2=armed(true,false,false,'repairRestore');
    const oldMask=armed(false,false,true,'oldSky'),newMask=armed(true,false,true,'newSky');
    const rgb=(a:Uint8Array,b:Uint8Array,i:number)=>a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2];
    let changed=0,outside=0,alpha=0,addedSky=0,cleared=0,first=-1;
    for(let i=0;i<ordinary.out.length;i+=4){
     const o=rgb(ordinary.out,oldMask.out,i),n=rgb(after.out,newMask.out,i),d=rgb(ordinary.out,after.out,i);
     if(d){changed++;if(!o)outside++;if(first<0)first=i/4;}
     if(!o&&n)addedSky++;if(o&&!n)cleared++;if(ordinary.out[i+3]!==after.out[i+3])alpha++;
    }
    detail={denied:t,countsDenied:denied.counts,deniedSameAsStock:eq(denied.out,ordinary.out),repairRestoreExact:eq(repair2.out,after.out),changed,outside,alpha,addedSky,cleared};
    if(first>=0){
     const line=new THREE.Vector3(2*((first%w)+.5)/w-1,2*(Math.floor(first/w)+.5)/h-1,0);
     line.unproject(camera).sub(camera.position).normalize();
     const g=new THREE.PlaneGeometry(2.4,2.4),m=new THREE.MeshBasicMaterial({color:0xcf95d0,opacity:.38,transparent:true,depthWrite:false,side:THREE.DoubleSide});
     const pane=new THREE.Mesh(g,m);pane.name='QA genuine translucent foreground';pane.position.copy(camera.position).addScaledVector(line,8);pane.quaternion.copy(camera.quaternion);
     scene.add(pane);
     try{
      const foreign={rejected:[] as unknown[],custody:null,late:null},off=armed(false,false,false,'foreignStock'),on=armed(true,false,false,'foreignRepair',foreign);
      detail.foreign={exercised:!eq(off.out,ordinary.out),sameWithRepair:eq(off.out,on.out),sameCounts:off.counts.every((x,i)=>x===on.counts[i]),trace:foreign};
     }finally{pane.removeFromParent();g.dispose();m.dispose();}
    }
    detail.finalStockExact=eq(ordinary.out,armed(false,false,false,'finalStock').out);
   }
   return {...q,trueFlight,armed:after.armed,before:ordinary.counts,after:after.counts,exactRestore:eq(ordinary.out,restored.out),sameRGB,
    view:names[view],x:f.x,y:f.y,z:f.z,heading:f.heading,eye:camera.position.toArray(),time:f.time,renderer:THREE.REVISION,msaa:gl.getParameter(gl.SAMPLES),gl:gl.getError(),air:daylight?.gain.value??null,
    buffers,detail};
  });
'''
main.write_text(once(a,anc,hook+anc))
(out/'SOURCES.json').write_text(json.dumps({'base':base,'opaqueSHA':origin,'backgroundSHA':originalB,'bodyPinsSHA':pins_sha,'route':row,'viewport':[840,540]},indent=2)+'\n')
