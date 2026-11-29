/** Detached serial numerical candidate only; no application integration. */
export const COUNTS=Object.freeze([8190,8190,26384,26384]);export const OFFSETS=Object.freeze([0,8190,16380,42764]);export const TEX_WIDTH=256,TEX_HEIGHT=271;
const integer=(x:number,lo:number,hi:number)=>Number.isInteger(x)&&x>=lo&&x<=hi;
export function tag(slot:number,family:number,generation:number,primitive:number,wood=false):number{
 if(!integer(slot,0,5)||!integer(family,0,3)||!integer(generation,1,511)||!integer(primitive,1,wood?65535:COUNTS[family]))return 0;
 return (0x80000000|(wood?0x40000000:0)|(slot<<27)|(family<<25)|(generation<<16)|primitive)>>>0;
}
export function lookup(tag:number,slot:number,family:number,generation:number):readonly[number,number]|null{
 if(!integer(tag,1,0xffffffff)||!integer(slot,0,5)||!integer(family,0,3)||!integer(generation,1,511))return null;
 if((tag>>>31)!==1||((tag>>>30)&1)!==0||((tag>>>27)&7)!==slot||((tag>>>25)&3)!==family||((tag>>>16)&511)!==generation)return null;
 const n=tag&65535;if(n<1||n>COUNTS[family])return null;const i=OFFSETS[family]+n-1;return[i&255,i>>>8];
}
