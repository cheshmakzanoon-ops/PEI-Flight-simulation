/** Exact bounded support pack for the detached O’Leary service offer.
 * This reader neither fetches assets nor changes the live renderer. */
const laneBytes=144*3*4, styleBytes=144*2;
const total=3*laneBytes+styleBytes;
const token='093b8c089b96c2b44b20f0bbd9ad2256cb44a6ee857fd0116d76a87e0fd10309';
export async function decodeServiceOfferPack(raw:ArrayBuffer){
 if(!(raw instanceof ArrayBuffer)||raw.byteLength!==total||!globalThis.crypto?.subtle)return;
 const frozen=raw.slice(0);
 try{
  const h=new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',frozen));
  if(Array.from(h,v=>v.toString(16).padStart(2,'0')).join('')!==token)return;
  return {
   position:frozen.slice(0,laneBytes),
   normal:frozen.slice(laneBytes,2*laneBytes),
   color:frozen.slice(2*laneBytes,3*laneBytes),
   roadSurface:frozen.slice(3*laneBytes,total),
  };
 }catch{return;}
}
