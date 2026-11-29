import type * as Three from 'three';
import {COUNTS,OFFSETS,TEX_WIDTH,TEX_HEIGHT,tag} from '../literal-f32/role-address.ts';
export const TABLE_SHA='054df23fe6ec7cc058a9166ffa4201c436807f60186dbf60da5c287741074f00';
export const TABLE_BYTES=1_110_016;
const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
/** Take ownership of fresh, verified bytes; do not upload until the non-optical capability witness succeeds. */
export async function originalDataTexture(T:typeof Three,bytes:Uint8Array){
 if(T.REVISION!=='187'||!littleEndian||bytes.byteLength!==TABLE_BYTES)throw Error('unsupported source envelope');
 const copy=new Uint8Array(TABLE_BYTES);copy.set(bytes);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',copy)),x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!==TABLE_SHA)throw Error('changed original direction words');
 const pixels=new Float32Array(copy.buffer),tex=new T.DataTexture(pixels,TEX_WIDTH,TEX_HEIGHT,T.RGBAFormat,T.FloatType);
 tex.name='Original author radial and lobe: literal word table';tex.internalFormat='RGBA32F';tex.colorSpace=T.NoColorSpace;
 tex.flipY=false;tex.premultiplyAlpha=false;tex.unpackAlignment=4;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.anisotropy=1;tex.needsUpdate=true;
 return tex;
}
/** Synthetic words for a transfer diagnostic ONLY. Not a simulated camera's provenance or enrollment. */
export function makeAddressProbe(T:typeof Three){
 const words=new Uint32Array(TEX_WIDTH*TEX_HEIGHT);
 for(let f=0;f<4;f++)for(let p=1;p<=COUNTS[f];p++){const i=OFFSETS[f]+p-1;words[i]=tag(i%6,f,1+(i%511),p);}
 const t=new T.DataTexture(words,TEX_WIDTH,TEX_HEIGHT,T.RedIntegerFormat,T.UnsignedIntType);
 t.name='Nonvisual provenance transfer checker';t.internalFormat='R32UI';t.colorSpace=T.NoColorSpace;
 t.flipY=false;t.premultiplyAlpha=false;t.unpackAlignment=4;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.anisotropy=1;t.needsUpdate=true;
 return t;
}
