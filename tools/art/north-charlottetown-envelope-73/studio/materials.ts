/** Original non-image procedural paint: dimensions use actual local specimen metres. */
export type V3=readonly[number,number,number];
export type Style=Readonly<{
 name:string; kind:'brick'|'lap'|'shingle'; dim:readonly [number,number];
 body:V3; mortar:V3; foot:V3; seed:number; trim:ReadonlyArray<number>;
}>;
export const STYLES:Readonly<Record<number,Style>>=Object.freeze({
 17:Object.freeze({name:'Fired brick and rubbed sandstone',kind:'brick',dim:[1536,512] as const,seed:140591,
  body:[154,91,66] as const,mortar:[147,132,107]as const,foot:[124,119,108]as const,
  trim:[0x9a5b42,0x8a7866,0xc3b097,0x615849,0x63777b,0xc4b394,0xbaad93,0x7b6352,0xc3ac8d]}),
 73:Object.freeze({name:'Grey-sage weatherboards',kind:'lap',dim:[1280,480]as const,seed:1326650,
  body:[127,146,132]as const,mortar:[116,124,109]as const,foot:[132,126,110]as const,
  trim:[0x7f9284,0x918571,0xd2c6ac,0xa5a297,0x647576,0xb5ad97,0xc9c2b2,0x7a887b,0xbab49c]}),
 177:Object.freeze({name:'Slate-painted cedar shingles',kind:'shingle',dim:[960,288]as const,seed:2529770,
  body:[112,137,153]as const,mortar:[91,110,117]as const,foot:[108,115,111]as const,
  trim:[0x708a9b,0x788481,0xd9cbb2,0xa79e8c,0x63767f,0x9ca8a7,0xc1c4bc,0x748991,0xd7ccb6]}),
});
type Window=Readonly<{xl:number;xr:number;lo:number;hi:number}>;
export type AtlasInput=Readonly<{width:number;top:number;base:readonly number[];recess:number;openings:readonly Window[]}>;
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const frac=(x:number)=>x-Math.floor(x);
const s=(a:number,b:number,x:number)=>{const m=clamp((x-a)/(b-a));return m*m*(3-2*m);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function seed(ix:number,iy:number,root:number){
 let t=(Math.imul(ix|0,73856093)^Math.imul(iy|0,19349663)^root)>>>0;
 t=Math.imul(t^(t>>>16),0x7feb352d)>>>0;t=Math.imul(t^(t>>>15),0x846ca68b)>>>0;
 return ((t^(t>>>16))>>>0)/4294967296;
}
function field(x:number,y:number,root:number){
 const ix=Math.floor(x),iy=Math.floor(y);const a=frac(x),b=frac(y),u=a*a*(3-2*a),v=b*b*(3-2*b);
 return mix(mix(seed(ix,iy,root),seed(ix+1,iy,root),u),mix(seed(ix,iy+1,root),seed(ix+1,iy+1,root),u),v);
}
export const SURFACE_CONSTANTS=Object.freeze({
 brick:[.219,.074,.009,.006] as const,board:[.176,2.82,.012,.0062] as const,
 shingle:[.161,.210,.008,.0045]as const
});
type Pixel=readonly[number,number,number,number,number,number]; // rgb, height m, roughness, AO
interface Climate { damp:number; grain:number; macro:number; tint:number; tone:number; joint:number; level:number;}
type Sampler=(x:number,y:number,c:Climate)=>Pixel;
const sampleFor:Record<Style['kind'],(a:Style)=>Sampler>={
 brick:a=>(x,y,c)=>{
  const [length,h,w,jointY]=SURFACE_CONSTANTS.brick;
  const j=Math.floor(y/h),yy=frac(y/h)*h;
  const tx=x+(j&1)*length*.50+(seed(j,4,a.seed)-.5)*.009;
  const i=Math.floor(tx/length),xx=frac(tx/length)*length;
  const color=seed(i,j,a.seed),other=seed(i,j,a.seed+573);
  const nx=s(w*.47,w*1.17,Math.min(xx,length-xx)),ny=s(jointY*.42,jointY*1.43,Math.min(yy,h-yy)),edge=nx*ny;
  const fire=(color-.5)*30+(other-.5)*9+c.macro*8+c.grain*5;
  const warm=other>.72?6:0;
  const r=(a.body[0]+fire+warm)*(1-.075*c.level),g=(a.body[1]+fire*.77+warm)*(1-.064*c.level),
        b=(a.body[2]+fire*.70+warm*.8)*(1-.059*c.level);
  const mortar=.88+.16*c.tone+.03*c.grain-.056*c.damp, d=1-.105*c.damp;
  return [mix(a.mortar[0]*mortar,r*d,edge),mix(a.mortar[1]*mortar,g*d,edge),mix(a.mortar[2]*mortar,b*d,edge),
   edge*(.0039+(other-.5)*.0022+(c.grain-.25)*.00075),.89+edge*(-.05+.10*other),.92+edge*.067];
 },
 lap:a=>(x,y,c)=>{
  const [h,length,,depth]=SURFACE_CONSTANTS.board;
  const j=Math.floor(y/h),v=frac(y/h);const st=x+length*seed(j,5,a.seed);
  const k=Math.floor(st/length),u=frac(st/length)*length;
  const faded=(seed(k,j,a.seed)-.5)*14+(seed(j,j,a.seed)-.5)*7+c.macro*12+c.grain*3;
  const longJoin=1-s(.004,.016,Math.min(u,length-u)),lip=s(.025,.114,v),bank=1-s(.36,1,v);
  const rim=(1-s(.11,.20,v))*lip;
  const shading=1-.087*(1-lip)-.038*longJoin+.028*rim-.075*c.damp;
  const lower=c.level;
  return [(a.body[0]+faded-6*lower)*shading,(a.body[1]+faded-8*lower)*shading,(a.body[2]+faded-5*lower)*shading,
   depth*(.82*lip*bank+.15*rim-.13*longJoin)+(c.grain-.33)*.00056,.74+.12*c.tone-.09*rim,.963-.02*longJoin];
 },
 shingle:a=>(x,y,c)=>{
  const [h,L,gap,depth]=SURFACE_CONSTANTS.shingle;
  const j=Math.floor(y/h),v=frac(y/h),tw=x+(.20+.55*seed(j,5,a.seed))*L;
  // Irregular widths without cumulative drift: alternate a seeded pair split.
  const gid=Math.floor(tw/(L*2)),r=frac(tw/(L*2))*L*2,split=L*(.74+.55*seed(gid,j,a.seed+12));
  const left=r<split,u=left?r:r-split,w=left?split:L*2-split,id=gid*2+(left?0:1);
  const tone=seed(id,j,a.seed),seam=1-s(.002,gap,Math.min(u,w-u)),lip=s(.01,.09,v);
  const paint=(tone-.5)*27+c.macro*9+(c.grain-.15)*9;
  const edge=1-.11*seam-.078*(1-lip)-.065*c.damp+.023*(1-s(.11,.23,v))*lip;
  const dust=(.5-tone)*5+c.joint*2;
  return [(a.body[0]+paint+dust)*edge,(a.body[1]+paint*.9)*edge,(a.body[2]+paint*.82-dust)*edge,
   depth*lip*(1-v)*(1-.30*seam)+(c.grain-.35)*.0011,.79+.13*c.tone-.045*lip,.954-.031*seam];
 },
};

export function setSurface(style:Style,a:AtlasInput){
 const strip=Math.max(...a.base)+.52;
 const phase=style.seed*.000013;
 const arch=sampleFor[style.kind](style);
 const xs=a.openings.map(o=>[(o.xl+o.xr)*.5,o.lo,o.xr-o.xl]as const);
 // Sill streaks are plausible local material weathering, not directional baked lighting.
 return (x:number,y:number):Pixel=>{
  const bx=a.base[0]+(a.base[1]-a.base[0])*x/a.width;
  const tw=field(.83*x+phase,.86*y,style.seed+17);
  const macro=(field(x*.34,y*.54,style.seed)-.5)*2;
  const grain=(field(x*(style.kind==='shingle'?55:34),y*(style.kind==='shingle'?4.2:10.2),style.seed+47)-.5)*2;
  const tone=field(4*x,3*y,style.seed+671);
  const gr=Math.max(0,1-s(.05,1.5,y-bx))*(.53+.47*tw);
  let sill=0;
  for(const [xc,b,w]of xs){
   const a0=(b-y);if(a0<.018||a0>1.12||Math.abs(xc-x)>w*.70)continue;
   const g=1-s(w*.29,w*.70,Math.abs(xc-x));
   sill=Math.max(sill,s(.018,.055,a0)*(1-s(.84,1.12,a0))*g*(.15+.7*tw));
  }
  const damp=clamp(gr*.84+sill*.25);
  if(y<strip){
   const ph=.244,px=.64,j=Math.floor((y+.06)/ph),ry=frac((y+.06)/ph)*ph;
   const ux=(x+.30*(j&1))/px,i=Math.floor(ux),rx=frac(ux)*px;
   const rock=seed(i,j,style.seed+321),ridge=s(.004,.016,Math.min(rx,px-rx))*s(.005,.017,Math.min(ry,ph-ry));
   const muted=(1-.117*damp)*(.90+.13*tw)+.032*grain;
   const variation=(rock-.5)*25+macro*9;
   const p=style.foot;
   return [mix(p[0]*.77,p[0]+variation,ridge)*muted,mix(p[1]*.79,p[1]+variation,ridge)*muted,
    mix(p[2]*.80,p[2]+variation*.91,ridge)*muted,ridge*(.0031+(tone-.5)*.0045),.91+tone*.064,.927+.06*ridge];
  }
  return arch(x,y,{damp,macro,grain,tone,tint:tw,joint:Math.sin(phase+x*.122+y*.59),
    level:1-s(a.top*.25,a.top*.51,y)});
 };
}
export type Atlas={width:number;height:number;base:Uint8Array;normal:Uint8Array;roughAO:Uint8Array};
const u8=(a:number)=>Math.min(255,Math.max(0,Math.round(a)));
/** Symmetric 2×2 box integration before lossless encoding, plus the
 * standard glTF mipmapped linear filter (WebGL2 also supports these NPOT sizes). */
export function makeAtlas(style:Style,a:AtlasInput):Atlas{
 const [W,H]=style.dim,dx=a.width/W,dy=a.top/H,F=setSurface(style,a);
 const al=new Uint8Array(W*H*3),nr=new Uint8Array(W*H*3),rg=new Uint8Array(W*H*3),Z=new Float32Array(W*H);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const n=j*W+i,k=n*3,x=(i+.5)*dx,y=a.top-(j+.5)*dy;
  const aa=F(x-.25*dx,y-.25*dy),bb=F(x+.25*dx,y-.25*dy),cc=F(x-.25*dx,y+.25*dy),dd=F(x+.25*dx,y+.25*dy);
  for(let q=0;q<3;q++)al[k+q]=u8((aa[q]+bb[q]+cc[q]+dd[q])*.25);
  Z[n]=(aa[3]+bb[3]+cc[3]+dd[3])*.25;
  rg[k]=u8(255*.25*(aa[5]+bb[5]+cc[5]+dd[5]));rg[k+1]=u8(255*.25*(aa[4]+bb[4]+cc[4]+dd[4]));rg[k+2]=0;
 }
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const n=j*W+i,k=n*3,xa=Math.max(0,i-1),xb=Math.min(W-1,i+1),ya=Math.max(0,j-1),yb=Math.min(H-1,j+1);
  const ux=-(Z[j*W+xb]-Z[j*W+xa])/((xb-xa)*dx);
  // +V goes down the PNG and down local Y. The sampled tangent-space
  // perturbation is the negative relief gradient of those actual axes.
  const vy=-(Z[yb*W+i]-Z[ya*W+i])/((yb-ya)*dy);
  const q=1/Math.hypot(ux,vy,1);
  nr[k]=u8(127.5*(1+q*ux));nr[k+1]=u8(127.5*(1+q*vy));nr[k+2]=u8(127.5*(1+q));
 }
 return {width:W,height:H,base:al,normal:nr,roughAO:rg};
}
