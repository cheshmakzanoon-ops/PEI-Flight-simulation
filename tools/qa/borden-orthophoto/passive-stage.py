import ast,hashlib,json,subprocess,sys
from pathlib import Path

if sys.flags.optimize:
 raise SystemExit('Run without optimizing away the native evidence checks.')
repo,out=(Path(p).resolve() for p in sys.argv[1:3])
ref=sys.argv[3] if len(sys.argv)>3 else 'HEAD'
if not out.is_dir() or any(out.iterdir()) or out.is_relative_to(repo):
 raise SystemExit('Use an existing empty directory outside the checked-out repository.')
selected=['index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','src','tools']
raw=subprocess.Popen(['git','archive',ref,'--',*selected],cwd=repo,stdout=subprocess.PIPE)
subprocess.run(['tar','-x','-C',str(out)],stdin=raw.stdout,check=True);raw.stdout.close();assert raw.wait()==0
(out/'public').symlink_to((repo/'public').resolve(),target_is_directory=True)
(out/'node_modules').symlink_to((repo/'node_modules').resolve(),target_is_directory=True)
upload_overlay='fenceOnUpload' in (out/'src/render/resident-attribute-probe.ts').read_text()
if not upload_overlay:
 raise SystemExit('The selected revision does not implement the immutable prop upload fence.')
coalesced_overlay=False
changed={}
def edit(rel, steps):
 p=out/rel;old=p.read_bytes();a=old.decode()
 for x,y in steps:
  if a.count(x)!=1:raise RuntimeError('drift '+rel+' '+x[:120])
  a=a.replace(x,y)
 p.write_text(a);changed[rel]=[changed.get(rel,[hashlib.sha256(old).hexdigest()])[0],hashlib.sha256(p.read_bytes()).hexdigest()]
edit('vite.config.ts',[(' build:{',' build:{\n  copyPublicDir:false,')])
edit('src/render/resident-attribute-probe.ts',[
 (' private reads=0;',''' private reads=0;
 private qaProbe:Record<string,unknown>={reason:'no check yet'};
 private qaUpload='no upload observed';
 private qaUploadMS:number|undefined;
 private qa(reason:string,words:number,ok=false,extra?:Record<string,unknown>){
  this.qaProbe={reason,words,version:this.attr.version,uploaded:this.resident?.version??null,epoch:this.epoch,
   arraySame:this.attr.array===this.source,uploadHook:this.attr.onUploadCallback===this.cb,
   fence:!!this.resident?.sync,cached:this.resident?.bytes?.length??0,reads:this.reads,...extra};
  return ok;
 }'''),
 ('   if(this.done||!this.active()||gl.isContextLost()||a.array!==this.source)return;',
  '''   if(this.done||!this.active()||gl.isContextLost()||a.array!==this.source){this.qaUpload='upload not armed/owned';return;}
   this.qaUpload='upload lacked active original GL buffer';'''),
 (('    this.epoch++;this.resident={buffer,version:a.version'+(',sync' if upload_overlay else '')+'};'),
  '    this.epoch++;this.resident={buffer,version:a.version'+(',sync' if upload_overlay else '')+'};this.qaUploadMS=performance.now();\n'+
  ("    this.qaUpload=sync?'upload allocated the exact resident fence':'upload captured the active original GL buffer';" if upload_overlay else "    this.qaUpload='upload captured the active original GL buffer';")),
 ('get diagnostics(){return {epoch:this.epoch,reads:this.reads,cachedBytes:this.resident?.bytes?.length??0};}',
  'get diagnostics(){return {epoch:this.epoch,reads:this.reads,cachedBytes:this.resident?.bytes?.length??0,qaUpload:this.qaUpload,qaUploadMS:this.qaUploadMS??null,qaProbe:this.qaProbe};}'),
 ('''  if(this.done||!this.active()||!Number.isInteger(words)||words<0||words>source.length||gl.isContextLost()||
     !r||r.version!==attr.version||attr.array!==source||attr.onUploadCallback!==this.cb||
     !gl.isBuffer(r.buffer))return false;''','''  if(this.done)return this.qa('probe disposed',words);
  if(!this.active())return this.qa('probe inactive',words);
  if(!Number.isInteger(words)||words<0||words>source.length)return this.qa('invalid word count',words);
  if(gl.isContextLost())return this.qa('GL context lost',words);
  if(!r)return this.qa('no owned upload observed',words);
  if(r.version!==attr.version)return this.qa('upload version differs',words);
  if(attr.array!==source||attr.onUploadCallback!==this.cb)return this.qa('source array or callback owner changed',words);
  if(!gl.isBuffer(r.buffer))return this.qa('captured buffer not resident',words);'''),
 ('if(count>readLimit)return false;',"if(count>readLimit)return this.qa('requested extent over auth bound',words);"),
 ('if(r.pollFailed)return false;',"if(r.pollFailed)return this.qa('prior GL fence failed',words);"),
 (('    if(!r.sync)r.pollFailed=true;\n    else if(this.submitOnQueue)submitNewFence(gl);\n    return false;' if coalesced_overlay else '    if(!r.sync)r.pollFailed=true;\n    return false;'),
  '    if(!r.sync)r.pollFailed=true;\n'+('    else if(this.submitOnQueue)submitNewFence(gl);\n' if coalesced_overlay else '')+
  "    return this.qa(r.sync?'first zero-wait fence queued':'failed to allocate GL fence',words);"),
 ('if(outcome===gl.TIMEOUT_EXPIRED)return false;',"if(outcome===gl.TIMEOUT_EXPIRED)return this.qa('GL zero-wait timeout',words,false,{outcome});"),
 ('if(outcome!==gl.ALREADY_SIGNALED&&outcome!==gl.CONDITION_SATISFIED){r.pollFailed=true;return false;}',
  "if(outcome!==gl.ALREADY_SIGNALED&&outcome!==gl.CONDITION_SATISFIED){r.pollFailed=true;return this.qa('unexpected GL fence status',words,false,{outcome});}"),
 ('if(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)!==source.byteLength)return false;',
  "if(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)!==source.byteLength)return this.qa('GL buffer byte extent differs',words);"),
 ('    if(gl.isContextLost())return false;',"    if(gl.isContextLost())return this.qa('context lost during bounded copy',words);"),
 ('if(count&&bytes.every(v=>v===255))return false;',"if(count&&bytes.every(v=>v===255))return this.qa('native copy sentinel unchanged',words);"),
 ('}catch{return false;}','}catch{return this.qa(\'native bounded copy failed\',words);}'),
 ('  for(let k=0;k<count;k++)if(r.bytes[k]!==cpu[k])return false;\n  return true;',
  "  for(let k=0;k<count;k++)if(r.bytes[k]!==cpu[k])return this.qa('GPU copy disagrees with CPU source',words,false,{firstByte:k,gpu:r.bytes[k],cpu:cpu[k]});\n  return this.qa('resident words authenticated',words,true);")])
edit('src/render/borden-canopy-resident.ts',[
 (' private readonly probeI:ResidentAttributeProbe;', ''' private readonly probeI:ResidentAttributeProbe;
 readonly qaChecks:unknown[]=[];'''),
 ('''  return o===this.mesh&&g===this.g&&m===this.m&&this.mesh.geometry===g&&this.mesh.material===m&&
   g.getAttribute('position')===this.p&&g.index===this.i&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
   this.r.getContext()===this.gl&&!this.gl.isContextLost()&&this.r.getRenderTarget()===null&&
   this.matchesBuffers();''','''  const owner=o===this.mesh&&g===this.g&&m===this.m&&this.mesh.geometry===g&&this.mesh.material===m&&
   g.getAttribute('position')===this.p&&g.index===this.i&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
   this.r.getContext()===this.gl&&!this.gl.isContextLost()&&this.r.getRenderTarget()===null;
  const ok=owner&&this.matchesBuffers();
  if(Reflect.get(window,'__bordenResidentCapture')===true){
   this.qaChecks.push({frame:this.r.info.render.frame,checkMS:performance.now(),object:o.name,owner,ok,position:this.probeP.diagnostics,index:this.probeI.diagnostics});
   if(this.qaChecks.length>32)this.qaChecks.shift();
  }
  return ok;''')])
rel='src/render/borden-bilinear-background.ts'
edit(rel,[('''   return frame.later=future.ok;''','''   if(Reflect.get(window,'__bordenResidentCapture')===true)
    Reflect.set(window,'__bordenResidentLater',{frame:renderer.info.render.frame,reason:future.reason,ok:future.ok});
   return frame.later=future.ok;'''),
 ('''   return earlier&&land===1&&water===1&&shore===1&&skies===1&&pointOwners===Number(pointExpected);''','''   if(Reflect.get(window,'__bordenResidentCapture')===true)
    Reflect.set(window,'__bordenResidentEarlier',{frame:renderer.info.render.frame,earlier,land,water,shore,skies,pointOwners,pointExpected,canopy:inputs.canopy.state});
   return earlier&&land===1&&water===1&&shore===1&&skies===1&&pointOwners===Number(pointExpected);''')])
receipt=out/'tools/qa/borden-flight-coast.py'; anchor=ast.parse(receipt.read_text())
route=next(ast.literal_eval(n.value)for n in anchor.body if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='ROUTES'for t in n.targets))[1]
p=out/'src/sim/places.ts'; vals=p.read_text(); i=vals.index('\n];')+1
edit('src/sim/places.ts',[(vals[i-25:i+2],vals[i-25:i]+' '+json.dumps(route)+',\n'+vals[i:i+2])])
edit('src/main.ts',[("  if(world.tryonRockState==='pending'",'''  if(Reflect.get(window,'__bordenResidentCapture')===true){
   Reflect.set(window,'__bordenResidentNormal',()=>({mode:ui.mode,view:names[view],x:f.x,y:f.y,z:f.z,t:f.time,heading:f.heading,
    frame:renderer.info.render.frame,renderer:THREE.REVISION,counts:[renderer.info.render.calls,renderer.info.render.triangles,renderer.info.render.points],
    prop:Reflect.get(world,'bordenProp')?.qaChecks??[],
    early:Reflect.get(window,'__bordenResidentEarlier'),later:Reflect.get(window,'__bordenResidentLater')}));
  }
  if(world.tryonRockState==='pending' ''')])
(out/'SOURCES.json').write_text(json.dumps({'base':ref,'sourceAlterationsBeforeQAHookSHA':changed,'route':route,
    'existingReceiptAndBordenBodyPins':{r:hashlib.sha256((out/r).read_bytes()).hexdigest() for r in ('tools/qa/borden-flight-coast.py','src/render/borden-opaque-pins.ts')},
    'fixtures':'same authenticated public data as earlier proof; no extra renders, readback or material/camera injection',
    'explicitGpuFlush':False},indent=2)+'\n')
