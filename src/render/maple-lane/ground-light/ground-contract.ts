/** Wire and decoded data contract for the authored dry-contact field. */
const freeze=<T>(x:T)=>Object.freeze(x);
export const PLAN=freeze({
  seal:'2ee8ced4d2aaf75c6ab2d2db2fc37ce099ad7a367f8aab2ededfec705d1038e7',
  box:freeze([-33940,6580,-33814,6655] as const),size:freeze([252,150] as const),cellM:.50,
  bytes:75600,sha:'d7e114f06b15eff12bae54b9b0d8f485066111bcaa054d0186c2399d09a5af80',
  packedBytes:5981,packedSHA:'a710fb73da425ce5cfd12a9cdb656e272cd23fa8e9d9ba357fe0fd6209baaea4',
  nonzero:freeze([3344,2191] as const),max:freeze([176,255] as const),
});
export const sha=async(a:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
