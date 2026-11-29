import {PINS} from './pins.ts';
export const equal=(a:ArrayBufferView,b:ArrayBufferView)=>{if(a.byteLength!==b.byteLength)return false;const x=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),y=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true;};
const sha=async(b:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
/** Entire numerical envelope, not an arbitrary manifest or user asset. Never outputs source LiDAR/DEM samples. */
export async function readFieldWire(bytes:ArrayBuffer){
 if(bytes.byteLength!==PINS.length||!globalThis.crypto?.subtle)return;
 // Caller cannot race a mutable input view between hash verification and typed access.
 const b=bytes.slice(0);if(await sha(b)!==PINS.wireSHA)return;
 const v=new DataView(b);if(v.getUint32(0)!==0x4b465332||[1,2789,5560,9,16,32,0,0].some((a,i)=>v.getUint32(4+4*i,true)!==a))return;
 const rows=new Uint32Array(b,36,36),p=new Float32Array(b,180,8367),uv=new Float32Array(b,33648,5578),normal=new Float32Array(b,55960,8367),weight=new Float32Array(b,89428,2789),rim=new Int32Array(b,100584,2789),faces=new Uint16Array(b,111740,16680);
 let e=0;for(let i=0;i<9;i++){const j=4*i;if(rows[j]!==PINS.rows[i][0]||rows[j+1]!==PINS.rows[i][1]||rows[j+2]!==e||!rows[j+3])return;e+=rows[j+3];}if(e!==5560||Array.from(rim).filter(i=>i>=0).length!==16||Array.from(rim).some(x=>x< -1||x>=12769)||faces.some(x=>x>=2789))return;
 return{p,uv,normal,weight,rim,faces,rows};
}
