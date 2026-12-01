import {BufferAttribute} from 'three';
const ROWS=480,MOUTHS=16,BYTES=28816;
const SHA='de08556328a2d9265e6eee5a0b305423058587f761b00195532f995f8c2a9885';
const BANKS=[['position',3],['normal',3],['uv',2],['color',3],['swSiding',4]] as const;
/** The only wire accepted is the frozen two-building asset. Missing network
 * bytes never authorize a fallback variation or a third building. */
export async function decodeWestSashBank(wire:ArrayBuffer,signal:AbortSignal){
 if(wire.byteLength!==BYTES||signal.aborted)return;
 const b=wire.slice(0),d=new DataView(b);
 if(d.getUint32(0,false)!==0x53575231||d.getUint32(4,true)!==ROWS||
    d.getUint32(8,true)!==MOUTHS||d.getUint32(12,true)!==BANKS.length)return;
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
 if(digest!==SHA||signal.aborted)return;
 let offset=16;
 const out:Record<string,BufferAttribute>={};
 for(const [name,stride]of BANKS){
  const lane=new Float32Array(ROWS*stride);
  for(let i=0;i<lane.length;i++,offset+=4){lane[i]=d.getFloat32(offset,true);if(!Number.isFinite(lane[i]))return;}
  if((name==='uv'||name==='color')&&lane.some(x=>x<0||x>1))return;
  if(name==='normal')for(let i=0;i<lane.length;i+=3)if(Math.abs(Math.hypot(lane[i],lane[i+1],lane[i+2])-1)>.0001)return;
  if(name==='swSiding')for(let i=0;i<lane.length;i+=4){
   if(![1,2,3].includes(lane[i])||![0,1].includes(lane[i+1])||![-1,.5].includes(lane[i+2])||lane[i+3]!==0)return;
  }
  out[name]=new BufferAttribute(lane,stride,false);
 }
 if(offset!==BYTES||signal.aborted)return;
 // All new faces are opaque walls; these extra original lanes must be inert.
 out.facadeStyle=new BufferAttribute(new Uint8Array(ROWS),1,false);
 out.topFlag=new BufferAttribute(new Float32Array(ROWS),1,false);
 out.townWallFit=new BufferAttribute(new Int16Array(ROWS*3),3,false);
 return Object.freeze(out);
}
