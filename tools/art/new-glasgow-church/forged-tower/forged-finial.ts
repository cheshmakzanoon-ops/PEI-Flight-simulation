/** Original 2012-reference ornament. Coordinates are local illustrative church units, not a surveyed height. */
import * as T from 'three';
import {smoothFlower} from './iron-smoothing.ts';
import {makeChurchDetached,CHURCH_CORE_PLAN} from '../church-core.ts';
type V = [number,number,number]; type Q = [number,number]; type Bez = [Q,Q,Q,Q];
const centre=CHURCH_CORE_PLAN.tower,cx=(centre.x0+centre.x1)/2,cz=(centre.z0+centre.z1)/2;
const removed=['forged stem','independent paired scrolls','thistle foliage stem','forged leaf silhouettes','closed thistle leaf edges','thistle flower','thistle flower tip','thistle socket closure'] as const;
const vec=(x:number,y:number,z:number):V=>[cx+x,y,cz+z];
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const curve=(p:Bez,t:number):Q=>{const s=1-t;return [0,1].map(i=>s*s*s*p[0][i]+3*s*s*t*p[1][i]+3*s*t*t*p[2][i]+t*t*t*p[3][i]) as Q;};
class Iron {
 p:number[]=[];n:number[]=[];uv:number[]=[];r:number[]=[]; parts:Record<string,number>={};tags:string[]=[];role=7.25;
 face(a:V,b:V,c:V,out:V,id:string){
  const u=new T.Vector3(...b).sub(new T.Vector3(...a)),v=new T.Vector3(...c).sub(new T.Vector3(...a)),n=u.cross(v);
  if(n.lengthSq()<1e-17)throw Error('collapsed iron face: '+id);
  if(n.dot(new T.Vector3(...out))<0){[b,c]=[c,b];n.negate();}n.normalize();
  for(const w of [a,b,c]){this.p.push(...w);this.n.push(n.x,n.y,n.z);this.uv.push(w[0],w[1]);this.r.push(this.role);}
  this.parts[id]=(this.parts[id]??0)+1;this.tags.push(id);
 }
 quad(a:V,b:V,c:V,d:V,out:V,id:string){this.face(a,b,c,out,id);this.face(a,c,d,out,id);}
 // A hot-drawn iron bar is not a cylindrical rope: broad faces, four narrow edge glints,
 // a slight twist around the sling and a tapered (but closed) end. Each small section is welded.
 ribbon(points:Q[],width:(t:number)=>number,depth:(t:number)=>number,z:(t:number)=>number,twist:(t:number)=>number,id:string){
  const outline:Q[]=[[-.68,-1],[.68,-1],[1,-.64],[1,.64],[.68,1],[-.68,1],[-1,.64],[-1,-.64]];
  const centres=points.map(([x,y],i)=>vec(x,y,z(i/(points.length-1))));
  const rings=points.map(([x,y],i)=>{
   const t=i/(points.length-1),a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],ln=Math.hypot(dx,dy);if(ln<1e-7)throw Error('zero tangent');
   const wx=-dy/ln,wy=dx/ln,roll=twist(t),co=Math.cos(roll),si=Math.sin(roll);
   return outline.map(([u,v])=>{const e=u*width(t),d=v*depth(t),h=e*co-d*si;return vec(x+wx*h,y+wy*h,z(t)+e*si+d*co);});
  });
  for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
    const k=(j+1)%8,a=rings[i-1][j],b=rings[i-1][k],c=rings[i][k],d=rings[i][j];
    const out=a.map((v,k)=>(v+b[k]+c[k]+d[k])*.25-(centres[i-1][k]+centres[i][k])*.5) as V;
    this.quad(a,b,c,d,out,id);
  }
  for(const i of [0,rings.length-1]){const j=i===0?1:i-1,out=centres[i].map((v,k)=>v-centres[j][k]) as V;
   for(let k=0;k<8;k++)this.face(centres[i],rings[i][k],rings[i][(k+1)%8],out,id);}
 }
 solid(profile:[number,number,number][],sides:number,phase:number,id:string){
   const rings=profile.map(([h,r,lobe])=>Array.from({length:sides},(_,j)=>{
      const a=2*Math.PI*j/sides+phase,q=r*(1+lobe*(j%2===0?1:-1));return vec(q*Math.cos(a),h,q*Math.sin(a));}));
   for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
    const k=(j+1)%sides,a=rings[i-1][j],b=rings[i-1][k],c=rings[i][k],d=rings[i][j];
    const n:V=[(a[0]+b[0]+c[0]+d[0])*.25-cx,0,(a[2]+b[2]+c[2]+d[2])*.25-cz];this.quad(a,b,c,d,n,id);
   }
   for(const i of [0,profile.length-1])for(let k=0;k<sides;k++)this.face(vec(0,profile[i][0],0),rings[i][k],rings[i][(k+1)%sides],[0,i===0?-1:1,0],id);
 }
 leaf(k:number,secondary:boolean,id:string){
  // A plane through a station is perpendicular to a fixed longitudinal axis. Teeth vary
  // the two half-widths independently, never the progression of the rings along that axis.
  const sp=k<0,ox=k*(-.004),oy=secondary?11.954:11.962;
  const tx=k*(secondary?(sp?.109:.101):(sp?.159:.147)),ty=secondary?(sp?.078:.079):(sp?.162:.153);
  const len=Math.hypot(tx,ty),ux=tx/len,uy=ty/len,wx=k*uy,wy=-k*ux;
  const inner=sp?[.26,.45,.67,.82]:[.28,.41,.61,.81],outer=sp?[.19,.32,.485,.648,.805,.92]:[.17,.34,.50,.705,.862];
  const sets=secondary?[inner.slice(0,2),outer.filter((_,i)=>i%2===0)]:[inner,outer];
  const stations=new Set([0,1]);for(let i=1;i<18;i++)stations.add(i/18);
  for(const q of sets)for(const a of q)for(const v of [a-.034,a-.010,a+.018,a+.046])stations.add(v);
  const ts=[...stations].sort((a,b)=>a-b).filter((x,i,v)=>i===0||i===v.length-1||x-v[i-1]>.0014),f=[-1,-.24,0,.31,1];
  const slope=(t:number,q:number[])=>{let x=1;for(const tip of q){
   const d=t-tip;if(d>=-.034&&d<=-.010)x+=((d+.034)/.024)*.32;
   else if(d>-.010&&d<=.018)x+=.32-(d+.010)/.028*.71;
   else if(d>.018&&d<.046)x-=.39*(1-(d-.018)/.028);
  }return x;};
  const row=(t:number,u:number,back:boolean):V=>{
   const arch=Math.sin(Math.PI*t),bell=arch**.82*(.34+.97*t), width=secondary?.0125:(u<0?(sp?.026:.028):(sp?.038:.039));
   const span=.00074+width*bell*slope(t,sets[u<0?0:1]);const curved=(secondary?.026:(sp?.071:.064))*arch*(.88+.27*t);
   const off=curved+span*u;const z0=(secondary?.003:-.004)+(sp?-.010:.008)*Math.sin(Math.PI*t)+
      (secondary?.007:.011)*(1-u*u)*bell+(secondary?.004:.013)*u*t+(sp?-.013:.010)*t*t;
   const thick=(secondary?.0012:.00165)*(.78+.25*bell);return vec(.922*(ox+tx*t+wx*off),oy+ty*t+wy*off,z0+(back?thick:-thick));
  };
  for(let j=0;j+1<ts.length;j++){
   for(let h=0;h+1<f.length;h++)for(const back of [false,true])this.quad(row(ts[j],f[h],back),row(ts[j+1],f[h],back),row(ts[j+1],f[h+1],back),row(ts[j],f[h+1],back),[0,0,back?1:-1],id);
   for(const u of [-1,1])this.quad(row(ts[j],u,false),row(ts[j+1],u,false),row(ts[j+1],u,true),row(ts[j],u,true),[wx*u,wy*u,0],id);
  }
  for(const t of [0,1])for(let h=0;h+1<f.length;h++)this.quad(row(t,f[h],false),row(t,f[h+1],false),row(t,f[h+1],true),row(t,f[h],true),[ux*(t?1:-1),uy*(t?1:-1),0],id);
 }
 bloom(){
  // Single continuous hot-formed body: a quiet stalk opening into a cup and an oval head.
  // Uneven embossed bracts and a slightly bowed axis break the lathe silhouette without rings.
  const prof:Q[]=[[12.008,.010],[12.033,.012],[12.050,.0130],[12.072,.0188],[12.091,.0322],[12.111,.0373],[12.123,.0363],[12.137,.0325],[12.146,.0259],[12.154,.0228],[12.162,.0245],[12.174,.0305],[12.188,.0351],[12.202,.0340],[12.213,.0271],[12.220,.0197],[12.224,.0083]];
  const ny=37,segments=43;const rings:V[][]=[];
  const weights=[.98,.64,.89,.74,1.,.76,.91,.73,1.,.86,.70,.83,.82];
  const radial=(y:number)=>{if(y<=prof[0][0])return prof[0][1];if(y>=prof.at(-1)![0])return prof.at(-1)![1];const j=Math.max(0,Math.min(prof.length-2,prof.findIndex((q,i)=>i+1<prof.length&&y>=q[0]&&y<=prof[i+1][0]))),a=prof[j],b=prof[j+1],l=prof[Math.max(0,j-1)],h=prof[Math.min(j+2,prof.length-1)],t=(y-a[0])/(b[0]-a[0]);
   const m0=(b[1]-l[1])/(b[0]-l[0])*(b[0]-a[0]),m1=(h[1]-a[1])/(h[0]-a[0])*(b[0]-a[0]);return (2*t*t*t-3*t*t+1)*a[1]+(t*t*t-2*t*t+t)*m0+(-2*t*t*t+3*t*t)*b[1]+(t*t*t-t*t)*m1;};
  for(let i=0;i<=ny;i++){
   const t=i/ny,y=lerp(prof[0][0],prof.at(-1)![0],t),r=radial(y),bark=Math.exp(-(((y-12.114)/.026)**2));
   const ring:V[]=[];for(let j=0;j<segments;j++){
    const a=2*Math.PI*j/segments;let bract=0;
    for(let b=0;b<weights.length;b++){
      const tip=12.126+.017*Math.sin(b*2.17),line=2*Math.PI*b/weights.length+.065*Math.sin(b*1.89)+.71*(y-12.08)+.065*(tip-y)/.04;
      const d=Math.atan2(Math.sin(a-line),Math.cos(a-line)),w=.081+.055*weights[b];
      // A raised point at the end of each folded bract curls out of the calyx. Stagger the
      // bracts axially rather than turning a shared horizontal ring into gear teeth.
      const u=(y-(tip-.044))/.044,front=u>0&&u<1?u*u*(.40+.60*u):0;
      const tail=y>=tip?Math.max(0,1-(y-tip)/.008):0;
      bract+=.0098*weights[b]*Math.exp(-(d*d)/(w*w))*(front+tail);
      const low=12.098+.012*Math.cos(b*1.72),a2=line+.20-.4*(y-low);
      const e=Math.atan2(Math.sin(a-a2),Math.cos(a-a2)),v=(y-low+.021)/.021;
      const flank=v>0&&v<1?v*v:Math.max(0,1-(y-low)/.006)*Number(y>=low);
      bract+=.0067*(.35+.65*weights[(b+4)%weights.length])*Math.exp(-((e/.14)**2))*flank;
    }
    const uneven=r*(.018*Math.sin(a*3+.28+t)+.012*Math.cos(5*a-.5*t)+.017*bark*Math.sin(7*a+.8*t));
    const topRib=.00121*Math.exp(-(((y-12.189)/.025)**2))*Math.cos(11*a+.8*t+.16*Math.sin(3*a));
    const rr=r+bract+uneven+topRib;ring.push(vec(.0024*Math.sin(Math.PI*t)-.002*t+rr*Math.cos(a),y+.0016*Math.sin(3*a+.85*t)*Math.sin(Math.PI*t)**2,.0014*Math.cos(1.4*Math.PI*t)+rr*Math.sin(a)));
   }rings.push(ring);
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<segments;j++){
   const k=(j+1)%segments,a=rings[i-1][j],b=rings[i-1][k],c=rings[i][k],d=rings[i][j];this.quad(a,b,c,d,[(a[0]+b[0])*.5-cx,0,(a[2]+b[2])*.5-cz],'single formed flower skin');}
  for(const i of [0,ny]){
   const ctr=rings[i].reduce((v,p)=>v.map((c,k)=>c+p[k]/segments) as V,[0,0,0] as V);for(let j=0;j<segments;j++)this.face(ctr,rings[i][j],rings[i][(j+1)%segments],[0,i?1:-1,0],'flower closed ends');}
 }
}
function geometry(){
 const m=new Iron();
 // All dimensions and flame profile are authored within the original isolated socket.
 m.solid([[11.205,.035,0],[11.233,.042,.03],[11.248,.044,.03],[11.264,.031,.02],[11.286,.024,0]],8,Math.PI/8,'forged socket');
 m.solid([[11.240,.020,0],[11.394,.015,0],[11.688,.016,0],[11.935,.0135,0],[12.131,.012,0]],8,Math.PI/8,'chamfered shaft');
 const chain=(p:Bez[],n:number)=>p.flatMap((seg,i)=>Array.from({length:n+(i===0?1:0)},(_,j)=>curve(seg,(j+(i?1:0))/n)));
 for(const k of [-1,1])for(const upper of [false,true]){
   const y=upper?11.680:11.365,w=upper?.184:.262,h=upper?.172:.237;
   const lift=(p:Q):Q=>[k*(.008+w*p[0]*(k<0?.988:1)),y+h*(p[1]+(k<0?.011:0)*Math.sin(p[0]*2.7))];
   // One articulated volute, with two short forged offshoots under the heel; not a traced image.
   const crest=chain([[[0,.80],[.21,.77],[.37,1.02],[.63,.96]],[[.63,.96],[.97,.97],[1.15,.65],[.93,.41]],
     [[.93,.41],[.77,.22],[.45,.21],[.39,.44]],[[.39,.44],[.30,.62],[.51,.75],[.62,.62]],[[.62,.62],[.75,.48],[.61,.42],[.55,.49]]],7).map(lift);
   m.ribbon(crest,t=>(upper?.0074:.0097)*(.57+.47*Math.sin(Math.PI*t)**.7+.29*Math.exp(-(((t-.90)/.11)**2))),t=>(upper?.0043:.0056)*(.8+.21*Math.sin(Math.PI*t)),t=>.002+.005*Math.sin(Math.PI*t),t=>k*.12*Math.sin(t*2*Math.PI),upper?'upper volute':'lower volute');
   for(const small of [false,true]){
    const twig=chain(small?[[[.0,.70],[.18,.60],[.33,.86],[.34,.97]],[[.34,.97],[.37,1.02],[.42,1.03],[.44,1.11]]]:
     [[[.01,.70],[.14,.46],[.22,.13],[.52,.08]],[[.52,.08],[.59,.05],[.66,.054],[.73,.045]]],6).map(lift);
    m.ribbon(twig,t=>(small?.0051:.0089)*(.17+.83*(1-t)+1.20*Math.exp(-(((t-.77)/.18)**2))),t=>.0036*(1-.61*t),t=>.005-.006*t,t=>k*(.05+.31*t),'forked drawn ends');
   }
   // A broader resting leaf echoes the scroll beneath the curl. It joins the stock at both roots.
   const sideLeaf=chain([[[.22,.27],[.29,.20],[.33,.15],[.45,.15]],[[.45,.15],[.58,.15],[.62,.13],[.65,.11]]],6).map(lift);
   m.ribbon(sideLeaf,t=>(upper?.0048:.0068)*(.11+.87*(1-t)+1.18*Math.sin(Math.PI*t)**1.8),t=>.0024+.0015*(1-t),t=>.003+.004*Math.sin(Math.PI*t),t=>-.24*k*t,'openwork leaf spurs');
   const claspY=y+h*.71;if(k===1)m.solid([[claspY-.008,.018,0],[claspY-.004,.021,0],[claspY+.006,.021,0],[claspY+.009,.0175,0]],8,Math.PI/8,'stock collars');
 }
 m.role=7.28;
 for(const k of [-1,1]){m.leaf(k,false,'dished thistle leaves');m.leaf(k,true,'small foliate spurs');}
 m.role=7.31;m.bloom();smoothFlower(m.p,m.n,m.tags);
 return m;
}
/** Retain untouched stock attribute words for the rest of the authored church. Single opaque material/draw. */
export function makeChurchForged(){
 const base=makeChurchDetached(),g=base.geometry,z=g.getAttribute('position').count,mask=new Uint8Array(z);const id=geometry();
 try{
  for(const k of removed){const runs=base.runs[k];if(!runs?.length)throw Error('stock finial section changed: '+k);
   for(const [i,j] of runs){if(i%3||j%3||i<0||j>z||i>=j||mask.subarray(i,j).some(Boolean))throw Error('invalid stock facet address');mask.fill(1,i,j);}}
  const next=new T.BufferGeometry();const stay=z-mask.reduce((a,b)=>a+b,0),added=id.p.length/3;
  for(const [name,source] of [['position',id.p],['normal',id.n],['uv',id.uv],['churchRole',id.r]] as const){
   const a=g.getAttribute(name),s=a.itemSize,out=new Float32Array((stay+added)*s);let n=0;
   for(let i=0;i<z;i++)if(!mask[i]){for(let j=0;j<s;j++)out[n++]=a.array[i*s+j];}out.set(source,n);next.setAttribute(name,new T.BufferAttribute(out,s));
  }
  next.computeBoundingBox();next.computeBoundingSphere();base.mesh.geometry=next;
  // Distinguish new wrought parts from retained original iron (7.0). This remains one opaque draw.
  // Grey-oxide diffuse base, a broad sky reflection and a softer, pitted highlight; not a measured finish.
  const finishAnchor='gl_FragColor=vec4(C,1.);';
  if(!base.material.fragmentShader.includes(finishAnchor))throw Error('unrecognized inherited study shader');
  base.material.fragmentShader=base.material.fragmentShader.replace(finishAnchor,`
    if(role>7.125&&role<7.375){
      vec3 refl=reflect(-V,N);
      float pit=tex(p.xy*91.3+13.*p.z),coarse=tex(p.yz*17.+p.x*8.);
      float detail=1.-smoothstep(.0035,.012,max(fwidth(p.y),fwidth(p.x)));
      float hemi=smoothstep(-.33,.61,refl.y);
      float fres=.22+.59*pow(1.-clamp(dot(V,N),0.,1.),3.5);
      float roll=pow(max(0.,dot(refl,normalize(vec3(.18,.77,-.61)))),8.5);
      float oxide=.76+.20*coarse+.12*detail*(pit-.5);
      C=vec3(.040,.042,.039)*oxide*(.68+.41*D)
        +vec3(.066,.082,.088)*fres*hemi+vec3(.102,.106,.097)*roll*(.78+.22*coarse);
      if(role>7.265){
        // Dull iron on the dished leaves. The centre carries a varied dark, fibrous-looking
        // patina; source colour and finish were not measured under the winter snow.
        float flower=smoothstep(7.297,7.305,role),y=p.y;
        vec2 polar=p.xz+vec2(1.75,12.);float a=atan(polar.y,polar.x);
        // Phase and the integer fibre ids repeat around the blossom rather than seaming at ±pi.
        float turns=a*5.7295779513+.20*sin(3.*a+43.*y)+.12*cos(7.*a-58.*y);
        float stripe=fract(turns);float id=mod(floor(turns),36.);
        float ridge=smoothstep(.19,.49,stripe)*(1.-smoothstep(.49,.91,stripe));
        float patina=tex(vec2(hs(vec2(id,7.))*11.,y*71.+2.*sin(a*4.)));
        float fibre=mix(.5,ridge*patina,detail);
        float cup=1.-smoothstep(12.13,12.17,y);
        vec3 dark=mix(vec3(.038,.038,.034),vec3(.025,.030,.027),flower*cup);
        C=dark*(.64+.42*D)*(.82+.21*coarse+detail*.12*(pit-.5)+flower*.22*(fibre-.5))
          +vec3(.036,.041,.042)*fres*hemi+vec3(.047,.051,.050)*roll;
        if(flower>.5){
          // Micro-relief is original procedural iron, not a pasted image. Filter it away at distance.
          vec3 tangent=vec3(-polar.y,0.,polar.x)/max(length(polar),.001);
          vec3 worn=normalize(N+tangent*(ridge-.44)*(.31+.46*patina)*detail);
          float key=pow(max(0.,dot(reflect(-V,worn),normalize(vec3(.22,.73,-.65)))),8.);
          C+=vec3(.034,.036,.033)*key*(.26+.74*patina)+vec3(.016,.016,.014)*detail*ridge*patina*(.42+.58*cup);
        }
      }
    }
    ${finishAnchor}`);base.material.needsUpdate=true;
  base.mesh.name='New Glasgow • historical wrought ornament study';g.dispose();
  const {mesh,material}=base;
  return {mesh,material,geometry:next,parts:id.parts,retained:stay,removed:z-stay,added,dispose:()=>{next.dispose();material.dispose();}};
 }catch(e){base.dispose();throw e;}
}
