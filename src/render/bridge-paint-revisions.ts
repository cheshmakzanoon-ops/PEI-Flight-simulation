import {BufferAttribute,InstancedMesh,Mesh} from 'three';
/** SHA-256 of each original render role's sorted named attribute buffers,
 * index and instance transforms. Both entries are complete: no mixing roles
 * between two recognised revisions. Calculated once at model construction. */
const revisions:readonly (readonly string[])[]=[
 [
  "f04b03f347bed5b9cc1585b657cef1f25c8d18710a2f1a33708f612eee63e4df",
  "f018fc593dc72e4202d6b6669c6dfe6e2d0cf48bc4e1c451690b4ea743154d78",
  "8baad1548113f822c8087311fc16c2effd0463cd8921f915b16898073c2c1897",
  "aaec2d3443c97e4af98bb90a3e771adf5cf8f66983b2d241b9fa2424b590ab0f",
  "8abe72a7161c307ca3b1bed8a57164fa5a77c196de862fa37365b756f63735a4",
  "c791fce0bd5c22595ec66516ec86b85e2affb15ba7b7543a12848126abb48c47",
  "20c34c78221b1d7e370640c896b2e267a175341b102717a94ff9d10dd2660ce6",
  "ca0ac1eba5d5d51ffc8d4feb7710a4a81edbeb0c49cba43d86e281d11e221d99"
 ],
 [
  "be5038dc534a4d19e0080bdd17737f31d1cfc7ec52fc42162b3ac8c29a232c0e",
  "fbfa50786e5fa5d404ba3df4fd49d5e2d870fd84a1c312884a90574ce7b4f7e2",
  "39218cc89d3c062f46e99a751370268d75d391bdb41b8b44134c2297272f9f42",
  "853df9ec4bb5710f83e4d83ed88b5f0512306316aca250b7982a57911fc74a3f",
  "e1022aecfae45e96462aa63f10491a53ce9f528b36e22564dfed70fb03317439",
  "c791fce0bd5c22595ec66516ec86b85e2affb15ba7b7543a12848126abb48c47",
  "29663f4d102153f066f1fa545e648867b65f7c50077aa96cf760682fd81b0c5d",
  "ca0ac1eba5d5d51ffc8d4feb7710a4a81edbeb0c49cba43d86e281d11e221d99"
 ]
];
const K=Uint32Array.of(0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
 0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,
 0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,
 0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,
 0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,
 0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,
 0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,
 0xbef9a3f7,0xc67178f2);
const rr=(v:number,k:number)=>(v>>>k)|(v<<(32-k));
/** Synchronous model creation has no shader waiting period or temporary dash
 * flash. The SHA is a data-revision check, not a signature/identity service. */
function digest(parts:Uint8Array[],length:number){
 const bytes=new Uint8Array(Math.ceil((length+9)/64)*64),w=new Uint32Array(64),view=new DataView(bytes.buffer);
 let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
 bytes[length]=128;view.setUint32(bytes.length-4,length*8);
 const H=Uint32Array.of(0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19);
 for(let pos=0;pos<bytes.length;pos+=64){
  for(let i=0;i<16;i++)w[i]=view.getUint32(pos+4*i);
  for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(rr(x,7)^rr(x,18)^(x>>>3))+w[i-16]+w[i-7]+(rr(y,17)^rr(y,19)^(y>>>10));}
  let [a,b,c,d,e,f,g,h]=H;for(let j=0;j<64;j++){const t1=(h+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^(~e&g))+K[j]+w[j])|0,t2=((rr(a,2)^rr(a,13)^rr(a,22))+((a&b)^(a&c)^(b&c)))|0;h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;}
  H[0]+=a;H[1]+=b;H[2]+=c;H[3]+=d;H[4]+=e;H[5]+=f;H[6]+=g;H[7]+=h;
 }
 return Array.from(H,w=>w.toString(16).padStart(8,'0')).join('');
}
const label=new TextEncoder();
export function bridgePaintRevision(owners:readonly unknown[]){
 if(owners.length!==8)return;let eligible=revisions;
 for(let j=0;j<owners.length;j++){
  const m=owners[j];if(!(m instanceof Mesh)||j<4&&m instanceof InstancedMesh||j>=4&&!(m instanceof InstancedMesh))return;
  const g=m.geometry,attrs=Object.keys(g.attributes).sort(),parts:Uint8Array[]=[];let total=0;
  const add=(a:BufferAttribute,name:string)=>{const b=a.array;if(!(a instanceof BufferAttribute)||a.normalized||!b||b.byteLength>1_100_000||b.length!==a.count*a.itemSize||
     (name==='index'?!(b instanceof Uint16Array):!(b instanceof Float32Array)))return false;
   const k=label.encode(name),raw=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);parts.push(k,raw);total+=k.length+raw.length;return total<=1_200_000;};
  if(g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length||m.material instanceof Array)return;
  if(attrs.length>4||attrs.some(n=>!['normal','position','uv'].includes(n)))return;
  for(const name of attrs){const a=g.getAttribute(name);if(!(a instanceof BufferAttribute)||a.itemSize!==(name==='uv'?2:3)||!add(a,name))return;}
  if(g.index&&!add(g.index,'index')||m instanceof InstancedMesh&&(m.instanceMatrix.itemSize!==16||m.count!==m.instanceMatrix.count||!add(m.instanceMatrix,'instanceMatrix')))return;
  const pin=digest(parts,total);eligible=eligible.filter(row=>row[j]===pin);if(!eligible.length)return;
 }
 return eligible[0]===revisions[0]?'legacy':'measured';
}
