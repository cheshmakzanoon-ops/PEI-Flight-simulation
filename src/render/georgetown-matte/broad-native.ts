import {BufferAttribute,type BufferGeometry} from 'three';

const sizes={position:3,normal:3,color:3,uv:2,topFlag:1,facadeStyle:1,owShellLane:4} as const;
const lanes=Object.keys(sizes) as Array<keyof typeof sizes>;
type Lane={slot:number;buffer:WebGLBuffer;source:BufferAttribute;bytes:number};
export type BroadNative=Readonly<{program:WebGLProgram;vao:WebGLVertexArrayObject;ebo:WebGLBuffer;gain:WebGLUniformLocation;
 lanes:readonly Lane[];geometry:BufferGeometry;indexed:BufferAttribute}>;
const valid=(gl:WebGL2RenderingContext)=>!gl.isContextLost();

/** Must run inside the one already-authorized Q draw hook *before* any
 * B triangle is forwarded. Records identities and types, never the pixels. */
export function captureBroadNative(gl:WebGL2RenderingContext,geometry:BufferGeometry,expected:WebGLProgram,original:BResource){
 if(!valid(gl)||gl.getParameter(gl.CURRENT_PROGRAM)!==expected||!gl.getProgramParameter(expected,gl.LINK_STATUS)||
    gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null)return;
 const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
 const ebo=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
 const gain=gl.getUniformLocation(expected,'peiEnvelopeLook');
 const indexed=geometry.index,out:Lane[]=[];
 if(expected===original.program||!vao||vao===original.vao||!ebo||ebo===original.ebo||
    !gain||gl.getUniform(expected,gain)!==0||!(indexed instanceof BufferAttribute)||
    !(indexed.array instanceof Uint16Array)||indexed.count!==31977||indexed.itemSize!==1||indexed.normalized)return;
 for(const name of lanes){
  const slot=gl.getAttribLocation(expected,name),source=geometry.getAttribute(name);
  if(slot<0||!(source instanceof BufferAttribute)||source.count!==32055||source.itemSize!==sizes[name]||source.normalized||
     !(source.array instanceof (name==='facadeStyle'?Uint8Array:Float32Array))||
     !gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_ENABLED)||gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)||
     gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_SIZE)!==source.itemSize||
     gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_STRIDE)!==source.array.BYTES_PER_ELEMENT*source.itemSize||
     gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)!==0||
     gl.getVertexAttribOffset(slot,gl.VERTEX_ATTRIB_ARRAY_POINTER)!==0||
     gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_TYPE)!==(name==='facadeStyle'?gl.UNSIGNED_BYTE:gl.FLOAT))return;
  const buffer=gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
  if(!buffer||buffer===ebo||out.some(x=>x.buffer===buffer))return;
  out.push({slot,source,buffer,bytes:source.array.byteLength});
 }
 return {program:expected,vao,ebo,gain,geometry,indexed,lanes:out} satisfies BroadNative;
}
type BResource=Readonly<{program:WebGLProgram;vao:WebGLVertexArrayObject;ebo:WebGLBuffer}>;

export type BroadUpload=Readonly<{array:BufferAttribute['array'];buffer:WebGLBuffer;target:number;version:number}>;

/** Confirm the renderer used the exact authenticated CPU allocations for
 * this VAO's seven lanes and independent E. WebGL's submitted uploads are
 * ordered before every draw that will use them: do not read back or block on
 * a fence. The private native test still independently reads and hashes B. */
export function exactBroadUploads(gl:Pick<WebGL2RenderingContext,'ARRAY_BUFFER'|'ELEMENT_ARRAY_BUFFER'>,s:BroadNative,
 uploads:readonly BroadUpload[]){
 if(uploads.length!==s.lanes.length+1)return false;
 const expected=[
  ...s.lanes.map(l=>({buffer:l.buffer,source:l.source,target:gl.ARRAY_BUFFER})),
  {buffer:s.ebo,source:s.indexed,target:gl.ELEMENT_ARRAY_BUFFER},
 ];
 return expected.every(({buffer,source,target})=>uploads.filter(x=>x.buffer===buffer&&x.array===source.array&&
  x.target===target&&x.version===source.version).length===1);
}
