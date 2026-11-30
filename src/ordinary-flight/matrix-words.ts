export type MatrixSet=Readonly<{P:readonly number[];V:readonly number[];M:readonly number[]}>;
export const MATRIX_NAMES={P:'projectionMatrix',V:'viewMatrix',M:'modelMatrix'} as const;
const keys=['P','V','M'] as const;
function floatWords(m:Float32Array){
 return Array.from(new Uint32Array(m.buffer,m.byteOffset,m.length));
}
/** Canonical literal uint32 words preserve signs on zero across telemetry JSON. */
export function expectedMatrixWords(a:MatrixSet){
 const f=(k:keyof MatrixSet)=>{
  const m=a[k];
  if(m.length!==16||m.some(v=>!Number.isFinite(v)))throw Error('Invalid CPU '+MATRIX_NAMES[k]);
  return floatWords(new Float32Array(m));
 };
 return {P:f('P'),V:f('V'),M:f('M')};
}
export function boundNativeMatrices(gl:Pick<WebGL2RenderingContext,'getUniformLocation'|'getUniform'>,program:WebGLProgram,expected:MatrixSet){
 const words=expectedMatrixWords(expected);
 const get=(k:keyof MatrixSet)=>{
  const name=MATRIX_NAMES[k],u=gl.getUniformLocation(program,name);
  if(u===null)throw Error('Absent actual linked '+name);
  const v=gl.getUniform(program,u);
  if(!(v instanceof Float32Array)||v.length!==16)throw Error('Wrong actual linked '+name+' type');
  const got=floatWords(v);
  if(got.some((w,i)=>words[k][i]!==w))throw Error('Actual linked '+name+' differs from the fixed frame');
  return got;
 };
 return Object.fromEntries(keys.map(k=>[k,get(k)])) as ReturnType<typeof expectedMatrixWords>;
}
