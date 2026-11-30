import {Matrix4,type Camera} from 'three';

export type EyeABI='ground-eye-uniform'|'road-signed-no-transmission';
type Text=Readonly<{vertex:string;fragment:string}>;
const cameraWord=/\bcameraPosition\b/g;

function refs(code:string){
 const noComments=code.replace(/\/\*[\s\S]*?\*\//g,s=>s.replace(/[^\r\n]/g,' ')).replace(/\/\/[^\r\n]*/g,'').replace(/\\\r?\n/g,' ');
 const stack:{transmission:boolean}[]=[],uses:{inactive:boolean;line:string}[]=[];
 let declared=0;
 for(const line of noComments.split(/\r?\n/)){
  const action=/^\s*#\s*(if|ifdef|ifndef|elif|else|endif|define|undef)\b(.*)$/.exec(line);
  if(action){
   const [,tag,what]=action;
   if((tag==='define'||tag==='undef')&&/^\s*USE_TRANSMISSION\b/.test(what))
    throw Error('not the signed camera shader profile: transmission macro changed');
   if(tag==='if'||tag==='ifdef'||tag==='ifndef'){
    stack.push({transmission:tag==='ifdef'&&what.trim()==='USE_TRANSMISSION'});
   }else if(tag==='elif'||tag==='else'){
    if(!stack.length)throw Error('unbalanced camera source preprocessor arm');
    stack[stack.length-1].transmission=false;
   }else if(tag==='endif'&&!stack.pop())throw Error('unbalanced camera source preprocessor scope');
   if(line.match(cameraWord))throw Error('unexpected camera macro alias');
   continue;
  }
  if(/^\s*uniform\s+vec3\s+cameraPosition\s*;\s*$/.test(line)){declared++;continue;}
  for(const _ of line.match(cameraWord)??[])uses.push({inactive:stack.some(x=>x.transmission),line:line.trim()});
 }
 if(stack.length||declared!==1)throw Error('different signed built-in camera declaration');
 return uses;
}

/** Called only on exact hashed original + canonical exact graft before any
 * paint. This is a narrow proof of these known branches, not a generic GLSL
 * optimizer or permission to omit other linked inputs. */
export function verifiedEyeABI(k:'road'|'ground',a:Text,b:Text):EyeABI{
 for(const q of [a,b]){
  const v=refs(q.vertex),f=refs(q.fragment);
  if(v.length)throw Error('unexpected signed vertex cameraPosition read');
  if(k==='road'){
   if(f.length!==1||!f[0].inactive||!/^vec3 v\s*=\s*normalize\(\s*cameraPosition\s*-\s*pos\s*\)\s*;$/.test(f[0].line))
    throw Error('road camera is not absent under exact no-transmission source');
  }else if(f.length!==2||f.some(x=>x.inactive)||
    !f.some(x=>x.line.includes('distance(cameraPosition,p)'))||
    !f.some(x=>x.line.includes('peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d)')))
   throw Error('ground native cameraPosition is not the required signed live eye');
 }
 return k==='road'?'road-signed-no-transmission':'ground-eye-uniform';
}

function values(words:readonly unknown[]):number[]{
 if(words.length!==16||!words.every(x=>typeof x==='number'&&Number.isFinite(x)))throw Error('invalid finite camera matrix');
 return [...words] as number[];
}
const affine=(m:readonly number[],cpu=false)=>m[3]===0&&m[7]===0&&m[11]===0&&
 (cpu?Math.abs(m[15]-1)<=8*Number.EPSILON:m[15]===1);
function verifyProduct(a:readonly number[],b:readonly number[]){
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  let q=0,s=0;
  for(let k=0;k<4;k++){const x=a[k*4+i]*b[j*4+k];q+=x;s+=Math.abs(x);}
  // Arithmetic roundoff bound only, not a tolerance on the linked uniforms
  // (those have already matched the exact CPU-to-F32 uploaded words).
  if(!Number.isFinite(q)||!Number.isFinite(s)||Math.abs(q-Number(i===j))>32*Number.EPSILON*Math.max(1,s))
   throw Error('camera matrix pair is not reciprocal');
 }
}
function pair(a:readonly number[],b:readonly number[]){
 verifyProduct(a,b);verifyProduct(b,a);
}

export function deriveNativeRoadEye(P:readonly unknown[],V:readonly unknown[],c:Camera){
 const p=values(P),v=values(V),w=values(c.matrixWorld.elements),cv=values(c.matrixWorldInverse.elements);
 // Three's ordinary Matrix4.invert can leave the CPU homogeneous one
 // a binary64 ULP off one; the uploaded row still must be exactly affine.
 if(!affine(v)||!affine(cv,true)||!affine(w,true))throw Error('original native road view is not a finite affine eye');
 pair(cv,w);
 pair(values(c.projectionMatrix.elements),values(c.projectionMatrixInverse.elements));
 const world=values(new Matrix4().fromArray(v).invert().elements),
  inverseProjection=values(new Matrix4().fromArray(p).invert().elements);
 pair(v,world);pair(p,inverseProjection);
 return {
  roadViewInverseFromNativeF64:world,
  roadProjectionInverseFromNativeF64:inverseProjection,
  roadEyeDerivedFromNativeViewF64:world.slice(12,15),
 };
}
