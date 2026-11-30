from pathlib import Path
p=Path('src/main.ts');s=p.read_text()
s=s.replace(" const originalSearch=streetStudy?", " const physicalStudy=frontChoice.stockSearch==='?departure=kensington-broadway-low&kensingtonStreetPhysical=1&sceneryObserver&diagnostics';\n const originalSearch=streetStudy||physicalStudy?")
s=s.replace(" const kChoice=streetStudy?", " const kChoice=streetStudy||physicalStudy?")
at=s.index("    else if(streetStudy&&streetStage&&streetNeutral&&streetVisualRequested")
s=s[:at]+'''    else if(physicalStudy&&physicalStage&&physicalRequested&&!physicalResult&&ui.mode==='paused'&&view===3&&physicalHeld()){
     physicalRequested=false;
     const draw=()=>renderer.render(scene,camera),stage=physicalStage;
     const raw:Record<string,ReturnType<typeof kNative>>={};
     const pose=physicalPose();let mounted=false;
     try{
      raw.original=kNative(draw);
      raw.neutral=kNative(()=>{mounted=stage.measure(draw);});
      raw.restored=kNative(draw);
      physicalResult={raw,pose,samePose:physicalHeld()&&pose===physicalPose(),mounted,d:kD(),time:f.time,
       road:stage.road,ground:stage.ground,
       restoredSame:raw.original.rgba===raw.restored.rgba&&JSON.stringify(raw.original.trace)===JSON.stringify(raw.restored.trace),
       neutralSame:raw.original.rgba===raw.neutral.rgba};
     }catch(e){draw();physicalResult={raw,pose,mounted,error:String(e)};}
     finally{stage.close();physicalStage=undefined;}
    }
'''+s[at:]
at=s.index(' const standardBody=()=>')
s=s[:at]+''' let physicalStage:Awaited<ReturnType<typeof import('./render/kensington-physical/prepare.ts').preparePhysicalNeutral>>|undefined;
 let physicalLoading=false,physicalRequested=false,physicalResult:unknown,physicalError:string|undefined;
 const physicalController=new AbortController(),physicalHref=location.href;
 const physicalHeld=()=>physicalStudy&&location.href===physicalHref&&!physicalController.signal.aborted&&f.status==='flying'&&
  ui.selected===activeSite&&SITES[activeSite]===KENSINGTON_ROUTE&&!world.buildingShadows&&!world.activeGroundGrade&&
  (ui.mode==='dispatch'||ui.mode==='flight'||ui.mode==='paused')&&devicePixelRatio===1&&innerWidth===1200&&innerHeight===760;
 const physicalPose=()=>{camera.updateMatrixWorld();return JSON.stringify([view,ui.mode,f.time,f.x,f.y,f.z,
  ...camera.projectionMatrix.elements,...camera.matrixWorldInverse.elements,world.visualGroundEpoch]);};
 const physicalObserve=()=>{
  if(!physicalHeld()||physicalLoading||physicalError||physicalStage||physicalResult)return;
  const r=roads?.kensingtonOriginalRoad(),g=world.kensingtonGroundOwner();
  if(!r||!g)return;
  physicalLoading=true;
  void import('./render/kensington-physical/prepare.ts').then(m=>
   m.preparePhysicalNeutral(r,{mesh:g.mesh,resident:g.current},renderer,scene,camera,physicalHeld,physicalController.signal)
  ).then(candidate=>{if(!candidate)physicalError='exact road/ground preparation failed';else physicalStage=candidate;
  }).catch(e=>{physicalError=String(e);}).finally(()=>{physicalLoading=false;});
 };
 if(physicalStudy){
  Object.defineProperty(window,'kensingtonPhysicalNeutral',{value:Object.freeze({
   state:()=>({ready:!!physicalStage,loading:physicalLoading,mode:ui.mode,view,d:kD(),time:f.time,route:SITES[activeSite]?.id,
    error:physicalError,finished:!!physicalResult}),
   request:()=>{
    if(!physicalHeld()||!physicalStage||physicalRequested||physicalResult||
      ui.mode!=='paused'||view!==3||kD()<240||kD()>255||gl.getParameter(gl.SAMPLES)!==4)return false;
    physicalRequested=true;return true;
   },
   result:()=>physicalResult,
  })});
  const close=()=>{physicalController.abort();physicalStage?.close();physicalStage=undefined;};
  window.addEventListener('pagehide',close,{once:true});renderer.domElement.addEventListener('webglcontextlost',close,{once:true});
 }
'''+s[at:]
s=s.replace('if(streetStudy){streetObserve();observeStreetNeutral();}', 'if(streetStudy){streetObserve();observeStreetNeutral();}\n  if(physicalStudy)physicalObserve();')
p.with_suffix('.ts.next').write_text(s);p.with_suffix('.ts.next').replace(p)
