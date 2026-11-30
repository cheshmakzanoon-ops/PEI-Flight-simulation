/** Small deterministic RGB PNG codec for generated-only standard glTF textures. */
import assert from 'node:assert/strict';
import {deflateSync,inflateSync} from 'node:zlib';
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
const table=Array.from({length:256},(_,x)=>{
 for(let k=0;k<8;k++)x=x&1?0xedb88320^(x>>>1):x>>>1;
 return x>>>0;
});
export const crc=buf=>{
 let a=0xffffffff;
 for(let i=0;i<buf.length;i++)a=table[(a^buf[i])&255]^(a>>>8);
 return (a^0xffffffff)>>>0;
};
function chunk(name,body){
 const len=Buffer.alloc(4),end=Buffer.alloc(4);
 const src=Buffer.concat([Buffer.from(name,'ascii'),Buffer.from(body)]);
 len.writeUInt32BE(body.length);end.writeUInt32BE(crc(src));
 return Buffer.concat([len,src,end]);
}
function metric(x){return x<=128?x:256-x;}
export function encodeRGB(data,w,h){
 assert.equal(data.length,w*h*3);
 const st=w*3,raw=Buffer.alloc((st+1)*h),S=Buffer.alloc(st),U=Buffer.alloc(st);
 for(let j=0;j<h;j++){
  let lo=0,ls=0,lu=0;
  for(let i=0;i<st;i++){
   const k=j*st+i,b=data[k];
   lo+=metric(b);S[i]=(b-(i>=3?data[k-3]:0))&255;U[i]=(b-(j?data[k-st]:0))&255;
   ls+=metric(S[i]);lu+=metric(U[i]);
  }
  const a=j*(st+1);
  if(ls<=lo&&ls<=lu){raw[a]=1;S.copy(raw,a+1);}
  else if(lu<=lo){raw[a]=2;U.copy(raw,a+1);}
  else{raw[a]=0;Buffer.from(data.buffer,data.byteOffset+j*st,st).copy(raw,a+1);}
 }
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);
 ih[8]=8;ih[9]=2;
 return Buffer.concat([signature,chunk('IHDR',ih),chunk('IDAT',deflateSync(raw,{level:8})),chunk('IEND',Buffer.alloc(0))]);
}
/** Independent CPU image object for Three GLTFLoader in renderer-free tests. */
export function readRGB(data){
 const b=Buffer.from(data);assert(b.subarray(0,8).equals(signature));
 let width=0,height=0,ad=8,ended=false;
 const stream=[];
 while(ad<b.length){
  const n=b.readUInt32BE(ad),label=b.toString('ascii',ad+4,ad+8),word=b.subarray(ad+8,ad+8+n);
  assert.equal(b.readUInt32BE(ad+8+n),crc(b.subarray(ad+4,ad+8+n)));
  if(label==='IHDR'){
   assert(ad===8&&n===13&&word[8]===8&&word[9]===2&&word[10]===0&&word[11]===0&&word[12]===0);
   width=word.readUInt32BE(0);height=word.readUInt32BE(4);
  }else if(label==='IDAT')stream.push(word);
  else if(label==='IEND'){assert.equal(n,0);ended=true;}
  else assert.fail('unknown image chunk '+label);
  ad+=12+n;
 }
 assert(ended&&width>0&&height>0&&ad===b.length);
 const raw=inflateSync(Buffer.concat(stream)),st=width*3,out=new Uint8Array(st*height);
 assert.equal(raw.length,height*(st+1));
 for(let j=0;j<height;j++){
  const n=j*(st+1),f=raw[n];assert([0,1,2].includes(f));
  for(let i=0;i<st;i++){
   const q=j*st+i,pred=f===1&&i>=3?out[q-3]:f===2&&j>0?out[q-st]:0;
   out[q]=(raw[n+1+i]+pred)&255;
  }
 }
 return {width,height,data:out};
}
