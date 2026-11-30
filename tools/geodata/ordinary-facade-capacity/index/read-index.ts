import {createHash} from 'node:crypto';
/** Source-bound offline index for arranging future façade tests.
 * This parser is intentionally not imported by the simulator. */
type SourceTile=Readonly<{id:string;sha256:string;count:number}>;
export type FacadeIndexRow=Readonly<{ordinal:number;shape:1|2|3;faces:number;start:number;end:number}>;
type IndexedTile=Readonly<{id:string;sourceSha256:string;vertexCount:number;rows:readonly FacadeIndexRow[]}>;
type Manifest=Readonly<{sha256:string;tiles:readonly SourceTile[]}>;
const canon=/^[a-zA-Z0-9]{1,12}$/;
const sha=/^[0-9a-f]{64}$/;
const char=(b:Uint8Array)=>Array.from(b,x=>String.fromCharCode(x)).join('');
const hex=(b:Uint8Array)=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
export function parseOfflineFacadeIndex(b:Uint8Array,m:Manifest){
 if(!sha.test(m.sha256)||b.length<40||b.length>900000||m.tiles.length>320||
    char(b.subarray(0,4))!=='PWF1'||hex(b.subarray(8,40))!==m.sha256)return;
 const valid=new Map<string,SourceTile>();
 for(const t of m.tiles){
  if(!canon.test(t.id)||!sha.test(t.sha256)||!Number.isSafeInteger(t.count)||t.count<1||t.count>65535||valid.has(t.id))return;
  valid.set(t.id,t);
 }
 const d=new DataView(b.buffer,b.byteOffset,b.byteLength),n=d.getUint16(6,true);
 if(d.getUint16(4,true)!==1||n<1||n>valid.size)return;
 let off=40,count=0;
 const result=new Map<string,IndexedTile>();
 const entries:IndexedTile[]=[];
 for(let i=0;i<n;i++){
  if(off+50>d.byteLength)return;
  const name=char(b.subarray(off,off+12)),id=name.replace(/\0+$/,'');
  const t=valid.get(id);
  if(!canon.test(id)||!t||result.has(id)||hex(b.subarray(off+12,off+44))!==t.sha256)return;
  const vCount=d.getUint32(off+44,true),rn=d.getUint16(off+48,true);
  if(!rn||rn>t.count||vCount<3||vCount%3||vCount>4000000||off+50+rn*12>d.byteLength)return;
  off+=50;
  let floor=0,previous=-1;
  const rows:FacadeIndexRow[]=[];
  for(let j=0;j<rn;j++,off+=12){
   const ordinal=d.getUint16(off,true),shape=d.getUint8(off+2),faces=d.getUint8(off+3),
     start=d.getUint32(off+4,true),end=d.getUint32(off+8,true);
   if(ordinal<=previous||ordinal>=t.count||shape!==1&&shape!==2&&shape!==3||!faces||
     start<floor||start%3||end%3||end<=start||end>vCount||faces*6>end-start)return;
   rows.push(Object.freeze({ordinal,shape,faces,start,end}));floor=end;previous=ordinal;
  }
  const r=Object.freeze({id,sourceSha256:t.sha256,vertexCount:vCount,rows:Object.freeze(rows)});
  result.set(id,r);entries.push(r);count+=rn;
 }
 if(off!==d.byteLength)return;
 return Object.freeze({source:m.sha256,count,
  tiles:Object.freeze(entries),get:(id:string)=>result.get(id)});
}

/** A structurally valid counterfeit is still refused by the offline wire pin. */
export function parseVerifiedFacadeIndex(b:Uint8Array,m:Manifest,expectedWireSha256:string){
 if(b.length>900000||!sha.test(expectedWireSha256)||createHash('sha256').update(b).digest('hex')!==expectedWireSha256)return;
 return parseOfflineFacadeIndex(b,m);
}
