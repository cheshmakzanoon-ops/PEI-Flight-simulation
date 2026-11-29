import * as THREE from 'three';
import {PROPELLER} from '../sim/propeller-spec.ts';

export const SHUTTER_SEC=1/90;
export const BLADE_PERIOD=2*Math.PI/PROPELLER.bladeCount;
const PIXELS=128, SPEED_LEVELS=24;
// Preserve the original full-shutter visibility threshold. In protected
// coastline passes the rigid blades must not linger once the stock ones hide.
const FULL_SHUTTER=(20+155*.23)*SHUTTER_SEC;
export function propellerExposurePhase(shaft:number){
  const circle=.32*shaft;
  return {circle,texture:shaft-circle};
}

export function propellerExposure(omegaRadS:number){
  const span=THREE.MathUtils.clamp(Math.abs(omegaRadS)*SHUTTER_SEC,0,6*BLADE_PERIOD);
  return {span,mix:THREE.MathUtils.smoothstep(span,.23,FULL_SHUTTER)};
}

type Row=Readonly<{r:number;lo:number;hi:number}>;
export function projectedBladeSection(rows:readonly Row[],r:number):readonly [number,number] {
  if(r<rows[0].r||r>rows[rows.length-1].r)return [0,0];
  for(let i=1;i<rows.length;i++)if(r<=rows[i].r){
    const a=rows[i-1],b=rows[i],t=(r-a.r)/(b.r-a.r);
    return [THREE.MathUtils.lerp(a.lo,b.lo,t),THREE.MathUtils.lerp(a.hi,b.hi,t)];
  }
  return [0,0];
}

/** Cumulative length of periodically covered intervals. Supports negative angles too. */
function coveredAngle(t:number,width:number){
  const turn=Math.floor(t/BLADE_PERIOD);
  return turn*width+Math.min(t-turn*BLADE_PERIOD,width);
}
export function shutterCoverage(angle:number,width:number,span:number){
  if(!span){const within=angle-BLADE_PERIOD*Math.floor(angle/BLADE_PERIOD);return Number(within<width);}
  return (coveredAngle(angle+span/2,width)-coveredAngle(angle-span/2,width))/span;
}

/** Bake lazy speed buckets into one reusable stock texture. Only its alpha
 * changes; the shader, owner, GPU position/index and rigid draw stay intact. */
export function propellerExposureTexture(rows:readonly Row[]){
  const pixels=PIXELS*PIXELS,channels=new Uint8Array(4*pixels);
  const start=new Float32Array(pixels),width=new Float32Array(pixels),fade=new Float32Array(pixels);
  for(let y=0;y<PIXELS;y++)for(let x=0;x<PIXELS;x++){
    const dx=2*(x+.5)/PIXELS-1,dy=2*(y+.5)/PIXELS-1,r=Math.hypot(dx,dy);
    if(r<.17||r>=1)continue;
    const i=y*PIXELS+x,[lo,hi]=projectedBladeSection(rows,r),id=i*4;
    start[i]=Math.atan2(dx,dy)-lo;
    width[i]=hi-lo;fade[i]=Math.min(1,(r-.17)*PIXELS,(1-r)*PIXELS);
    // Same original graphite, ochre and painted tips as the solid art.
    const stripe=THREE.MathUtils.smoothstep(r,.897,.911)*(1-THREE.MathUtils.smoothstep(r,.921,.935));
    const tip=THREE.MathUtils.smoothstep(r,.925,.945);
    channels[id]=Math.round(THREE.MathUtils.lerp(THREE.MathUtils.lerp(44,214,stripe),215,tip));
    channels[id+1]=Math.round(THREE.MathUtils.lerp(THREE.MathUtils.lerp(51,154,stripe),205,tip));
    channels[id+2]=Math.round(THREE.MathUtils.lerp(THREE.MathUtils.lerp(54,71,stripe),179,tip));
  }
  const texture=new THREE.DataTexture(channels,PIXELS,PIXELS);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.center.set(.5,.5);
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  const cache=new Map<number,Uint8Array>();
  let current=-1;
  return {texture,select(span:number){
    const level=Math.max(1,Math.round(span*SPEED_LEVELS));
    if(level===current)return;
    let field=cache.get(level);
    if(!field){
      field=new Uint8Array(pixels);
      const sample=level/SPEED_LEVELS;
      for(let i=0;i<pixels;i++)if(width[i]>0)
        field[i]=Math.round(255*fade[i]*shutterCoverage(start[i],width[i],sample));
      // The cost and memory stay local even when repeatedly varying throttle.
      if(cache.size>=12)cache.delete(cache.keys().next().value!);
      cache.set(level,field);
    }
    for(let i=0;i<pixels;i++)channels[4*i+3]=field[i];
    current=level;texture.needsUpdate=true;
  }};
}
