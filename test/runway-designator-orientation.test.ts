import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runwayAtlas,runwayAtlasSize} from '../src/render/runway-paint.ts';
import {RUNWAYS} from '../src/sim/places.ts';

type Frame=[number,number,number,number,number,number];
type Glyph={s:string;x:number;y:number;frame:Frame};
function recorder(){
 let frame:Frame=[1,0,0,1,0,0];const stack:Frame[]=[];const texts:Glyph[]=[];
 // Compose native Canvas 2D transforms as column-vector affine matrices. Do not
 // hardcode the transform order used by the production atlas.
 const post=(m:Frame)=>{const [a,b,c,d,e,f]=frame,[A,B,C,D,E,F]=m;frame=[a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*E+c*F+e,b*E+d*F+f];};
 const ctx={
   save(){stack.push([...frame]);},restore(){assert.ok(stack.length);frame=stack.pop()!;},
   translate(x:number,y:number){post([1,0,0,1,x,y]);},
   scale(x:number,y:number){post([x,0,0,y,0,0]);},
   rotate(t:number){const c=Math.cos(t),s=Math.sin(t);post([c,s,-s,c,0,0]);},
   fillRect(){},fillText(s:string,x:number,y:number){texts.push({s,x,y,frame:[...frame]});}
 };
 const canvas={width:0,height:0,getContext:(kind:string)=>kind==='2d'?ctx:null};
 return {texts,canvas,stack};
}

test('at each of the six endpoints, the glyph top is farther down the runway, and its right is pilot-right',()=>{
 const q=recorder(),old=Object.getOwnPropertyDescriptor(globalThis,'document');
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:(tag:string)=>{assert.equal(tag,'canvas');return q.canvas;}}});
 try{
  const atlas=runwayAtlas();try{
   assert.equal(atlas.map.flipY,true);assert.deepEqual([q.canvas.width,q.canvas.height],runwayAtlasSize);assert.equal(q.stack.length,0);
   assert.deepEqual(q.texts.map(g=>g.s),RUNWAYS.flatMap(s=>s.ends));assert.equal(q.texts.length,6);
   for(const [i,r] of RUNWAYS.entries()) for(const e of [0,1]){
    // As the registered terrain shader uses texture v=1-along and flipY=true, positive
    // canvas rows point into the strip at end 0, out of it at end 1. Canvas glyph top is local -Y.
    const {frame:[a,b,c,d,tx,ty],x,y}=q.texts[2*i+e],sign=e?-1:1;
    const anchorX=a*x+c*y+tx,anchorY=b*x+d*y+ty;
    const across=(anchorX-i*128)/128,metres=(e?1-anchorY/2048:anchorY/2048)*r.length;
    assert.ok(Math.abs(across-.5)<1e-9&&Math.abs(metres-58)<1e-9,'printed anchor moved for '+r.ends[e]);
    assert.ok(sign*a>0&&Math.abs(b)<1e-8,'horizontal text is reflected at '+r.ends[e]);
    assert.ok(-sign*d>0&&Math.abs(c)<1e-8,'glyph top points at the approaching pilot, not the far end: '+r.ends[e]);
   }
  }finally{atlas.map.dispose();}
 }finally{if(old)Object.defineProperty(globalThis,'document',old);else Reflect.deleteProperty(globalThis,'document');}
});
