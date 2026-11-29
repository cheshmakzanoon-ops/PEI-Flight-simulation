import * as T from 'three';
/** A tiny original four-spray atlas, generated once when the local canopy is needed.
 * These are painted botanical silhouettes for mid-distance foliage, not copied imagery. */
export function generateLeafSprays(){
 const n=128,d=new Uint8Array(n*n*4),hal=n/2;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const quadrant=(i>=hal?1:0)+(j>=hal?2:0),x=(i%hal+.5)/hal-.5,y=(j%hal+.5)/hal;
  const variant=quadrant;let alpha=0,luma=1;
  if(i<=2&&j<=2){alpha=1;luma=1;}
  else if(Math.abs(x)+Math.abs(y-.52)<1.2){
   const gy=.057+Math.pow(y,.85)*.017+Math.sin(y*6+variant)*.040,tw= Math.abs(x-gy+.068);
   if(y>.06&&y<.95&&tw<(.015-.011*y)){alpha=1;luma=.67;}
   // Offset alternating sprays, grouped with a narrower tapered crown.
   for(let k=0;k<11;k++){
    const t=.17+(k>>1)*.124+(k%2)*.047;const sign=k%2?1:-1;const off=variant*.11;
    const reach=(.23+.086*Math.sin(t*Math.PI))*(1-.54*Math.max(0,t-.52));const xx=sign*(.09+reach*.47)+.035*Math.sin(variant+t*5);const yy=t+.055+off*.17;
    const ang=sign*(.91+.18*Math.sin(k*1.4+variant));const ax=Math.sin(ang),ay=Math.cos(ang);
    const dx=x-xx,dy=y-yy,u=(dx*ax+dy*ay)/(reach*.68),v=(-dx*ay+dy*ax)/(.08+.022*Math.sin(k*2.13+.3*variant));
    if(Math.abs(u)>=1)continue;
    const rib=1.-Math.abs(u),edge=Math.sqrt(Math.max(0,1-u*u))*(.55+.45*rib)*(1+.105*Math.cos(13*u+variant));
    if(Math.abs(v)<=edge){
     alpha=1;luma=.81+.14*(1.-Math.abs(v))+.035*Math.cos(17*u+.8*Math.abs(v))+.035*Math.sin(k*.94+variant);if(Math.abs(v)<.065)luma=.73;
    }
   }
  }
  const k=(j*n+i)*4;const L=Math.max(0,Math.min(255,Math.round(luma*255)));d[k]=L;d[k+1]=L;d[k+2]=L;d[k+3]=Math.round(255*alpha);
 }
 const t=new T.DataTexture(d,n,n,T.RGBAFormat,T.UnsignedByteType);t.name='Original broadleaf spray masks · Victoria';t.colorSpace=T.SRGBColorSpace;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
