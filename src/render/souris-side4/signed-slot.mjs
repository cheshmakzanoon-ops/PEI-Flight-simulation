export const PIN=Object.freeze({
 tile:'q130331',ordinal:50,vertices:34251,indexCount:34203,
 position:'147766e2211c88bfcfbf2ffccbbb652b2ae8031adf9a249847658ec25723cacd',
 index:'0c77660bb3d009ed83d18c28328a1c8535e6d43fa8ad8fe1b61c3092f771e731',
 top:'5ccbd1960a79bb3063f462165e58d6f1bc31f6e2c51cb422b7e17543fb5cf5bc',
 wire:'a7ee1263f0c19b2b570f24cf1874c0e882b895d778ad63ab3939d8adcaca7d55',
 indexResidual:'bea4766fb41c969cafbef8ba60b810f4705cbfac41e51f4731e2a47a303870af',
 originalSpan:Object.freeze([3525,3531]),retainedOther:Object.freeze([6957,7005]),
 origin:Object.freeze([Math.fround(71652.8143997415),0,Math.fround(16878.58779610625)])
});
export async function verifyNative({index,position,top},hash){
 if(!(index instanceof Uint16Array)||index.length!==PIN.indexCount||
  !(position instanceof Float32Array)||position.length!==PIN.vertices*3||
  !(top instanceof Float32Array)||top.length!==PIN.vertices)return false;
 const [a,b,c]=await Promise.all([hash(index),hash(position),hash(top)]);
 if(a!==PIN.index||b!==PIN.position||c!==PIN.top)return false;
 // Physical existing owner already excluded Crockett; never substitute
 // unindexed or a new full index. This stays a read-only structure gate.
 const [l,h]=PIN.retainedOther;
 for(let i=0;i<index.length;i++)if(index[i]!==i+(i<l?0:h-l))return false;
 const [u,v]=PIN.originalSpan;
 for(let i=u;i<v;i++)if(index[i]!==i||top[i]!==0)return false;
 for(let i=3537;i<3549;i++)if(index[i]!==i||top[i]!==1)return false;
 return true;
}
