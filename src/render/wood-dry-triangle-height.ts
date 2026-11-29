/** Private prototype. Exact submitted triangle barycentrics, queried only within a signed local scene lease. */
export function triangleHeight(position: Float32Array, elements: Uint16Array, originalFaceCount: number, bin=5) {
 if(!Number.isInteger(originalFaceCount)||originalFaceCount<0||originalFaceCount*3>=elements.length||
    position.length%3||elements.length%3||position.length<9||position.length/3>65535||
    elements.length>300000||!Number.isFinite(bin)||bin<2||bin>16)throw Error('invalid indexed ground input');
 let left=Infinity,right=-Infinity,north=Infinity,south=-Infinity;
 for(let i=originalFaceCount*3;i<elements.length;i++){
   const j=elements[i]*3,x=position[j],y=position[j+1],z=position[j+2];
   if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))throw Error('invalid ground position');
   left=Math.min(left,x);right=Math.max(right,x);north=Math.min(north,z);south=Math.max(south,z);
 }
 if(!(right>left&&south>north))throw Error('degenerate ground support');
 const cols=Math.floor((right-left)/bin)+1,rows=Math.floor((south-north)/bin)+1;
 if(cols*rows>30_000)throw Error('ground cluster extent '+[left,right,north,south,cols,rows]);
 const gridX=(x:number)=>Math.min(cols-1,Math.max(0,Math.floor((x-left)/bin)));
 const gridZ=(z:number)=>Math.min(rows-1,Math.max(0,Math.floor((z-north)/bin)));
 const packed=Array.from({length:rows*cols},()=>[] as number[]);
 const index=new Uint16Array((elements.length-originalFaceCount*3));
 index.set(elements.subarray(originalFaceCount*3));
 const vertices=new Float32Array(position);
 let refs=0;
 for(let i=0;i<index.length;i+=3){
  const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
  const x0=vertices[a],x1=vertices[b],x2=vertices[c],z0=vertices[a+2],z1=vertices[b+2],z2=vertices[c+2];
  const det=(x1-x0)*(z2-z0)-(x2-x0)*(z1-z0);
  if(!(det < -1e-7))throw Error('unexpected face orientation');
  const startX=gridX(Math.min(x0,x1,x2)-1e-7),endX=gridX(Math.max(x0,x1,x2)+1e-7);
  const startZ=gridZ(Math.min(z0,z1,z2)-1e-7),endZ=gridZ(Math.max(z0,z1,z2)+1e-7);
  for(let z=startZ;z<=endZ;z++)for(let x=startX;x<=endX;x++){
    const a=packed[z*cols+x];a.push(i);refs++;
    if(a.length>700||refs>1_400_000)throw Error('ground cell work budget');
  }
 }
 const offsets=new Uint32Array(packed.length+1);
 const faces=new Uint32Array(refs);
 let j=0;
 for(let k=0;k<packed.length;k++){offsets[k]=j;faces.set(packed[k],j);j+=packed[k].length;}
 offsets[packed.length]=j;
 return {diagnostics:{grid:[cols,rows],refs,allBytes:index.byteLength+vertices.byteLength+faces.byteLength+offsets.byteLength,maxCell:Math.max(...packed.map(x=>x.length))},
  height(x:number,z:number):number|undefined{
    if(!Number.isFinite(x)||!Number.isFinite(z)||x<left||x>right||z<north||z>south)return;
    const ix=gridZ(z)*cols+gridX(x);
    for(let k=offsets[ix],end=offsets[ix+1];k<end;k++){
     const i=faces[k],a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
     const x0=vertices[a],z0=vertices[a+2],dx1=vertices[b]-x0,dz1=vertices[b+2]-z0;
     const dx2=vertices[c]-x0,dz2=vertices[c+2]-z0,dx=x-x0,dz=z-z0;
     const det=dx1*dz2-dx2*dz1;
     const wb=(dx*dz2-dx2*dz)/det,wc=(dx1*dz-dx*dz1)/det;
     if(wb>=-1e-12&&wc>=-1e-12&&wb+wc<=1+1e-12){
      const y=vertices[a+1];
      return y+wb*(vertices[b+1]-y)+wc*(vertices[c+1]-y);
     }
    }
  }
 };
}
