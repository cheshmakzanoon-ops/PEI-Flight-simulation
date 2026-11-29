/** Pure chart ownership. One allocation per signed root, one exact pose/format/epoch; no PEI source. */
export interface Slot{root:number;cell:number;generation:number;epoch:number}
export const SIZE=512,GUTTER=2,PITCH=516,AW=1032,AH=516,NEAR=.1,FAR=18,FRONT=.025;
export function allocate(roots:readonly number[],generation:number,epoch:number):readonly Readonly<Slot>[]|null{
 if(roots.length!==2||new Set(roots).size!==roots.length||roots.some(v=>!Number.isInteger(v)||v<1||v>254)||![generation,epoch].every(v=>Number.isInteger(v)&&v>=1&&v<=254))return null;
 return Object.freeze(roots.map((root,cell)=>Object.freeze({root,cell,generation,epoch})));
}
export function accept(slots:readonly Readonly<Slot>[],root:number,idx:number,g:number,e:number,profile:boolean){const s=slots[idx];return !!s&&profile&&s.root===root&&s.cell===idx&&s.generation===g&&s.epoch===e&&Number.isInteger(idx);}
export function taps(uv:readonly number[],cell:number){
 if(![0,1].includes(cell)||uv.length!==2||!uv.every(v=>Number.isFinite(v)&&v>0&&v<1))return null;
 const X=cell*PITCH+GUTTER+uv[0]*SIZE-.5,Y=GUTTER+uv[1]*SIZE-.5,ix=Math.floor(X),iy=Math.floor(Y),fx=X-ix,fy=Y-iy;
 return [[ix,iy,(1-fx)*(1-fy)],[ix+1,iy,fx*(1-fy)],[ix,iy+1,(1-fx)*fy],[ix+1,iy+1,fx*fy]]as const;
}
export interface Texel{owner:number;generation:number;epoch:number;prim:number;rgb:readonly number[];a:number;z:number;ambiguous:boolean}
export function filtered(slot:Readonly<Slot>,set:ReadonlyArray<readonly [number,Texel]>,d:number){
 if(set.length!==4||!Number.isFinite(d)||d<=FRONT||set.some(([w])=>!Number.isFinite(w)||w<0||w>1)||Math.abs(set.reduce((a,v)=>a+v[0],0)-1)>1e-7)return null;
 const rgb=[0,0,0],ids=new Set<number>();let a=0;
 for(const [w,t]of set){if(!w)continue;if(t.owner!==slot.root||t.epoch!==slot.epoch||t.generation!==slot.generation||t.ambiguous||!Number.isFinite(t.a)||t.a<0||t.a>1||t.rgb.length!==3||!t.rgb.every(v=>Number.isFinite(v)&&v>=0&&v<=t.a)||!Number.isInteger(t.prim)||t.prim<0||t.prim>254)return null;
 if(!t.prim){if(t.a!==0||t.rgb.some(x=>x!==0)||t.z!==1)return null;continue;}
 if(t.a<=0||!Number.isFinite(t.z)||t.z<=0||t.z>=1)return null;const dist=(2*NEAR*FAR)/(FAR+NEAR-(2*t.z-1)*(FAR-NEAR));if(!(dist<d-FRONT))return null;
 ids.add(t.prim);a+=w*t.a;for(let k=0;k<3;k++)rgb[k]+=w*t.rgb[k];}
 return a>0?{rgb,a,single:ids.size===1?[...ids][0]:0}:null;
}
