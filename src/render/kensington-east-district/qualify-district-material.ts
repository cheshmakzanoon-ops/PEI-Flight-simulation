/** The district material reuses a prepared close-front Q package. No own
 * camera controller, carrier, geometry or renderer descriptor. */
import{prepareDistrictFromReleased}from'./prepare-composite.ts';
import{SEALED_EAST_DISTRICT as D}from'./authority.ts';
type Config=Omit<Parameters<typeof prepareDistrictFromReleased>[0],'preflightCharts'|'derive'|'linkedPins'>;
const digest=async(s:string)=>{
 const a=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
 return Array.from(a,v=>v.toString(16).padStart(2,'0')).join('');
};
const single=(x:string,anchor:string,replacement:string)=>
 x.split(anchor).length===2?x.replace(anchor,()=>replacement):undefined;
export async function makeSealedDistrictSource(base:{vertex:string;fragment:string}){
 const old=await Promise.all([digest(base.vertex),digest(base.fragment)]);
 if(old[0]!==D.raw.vertex||old[1]!==D.raw.fragment)return;
 const [decl,draw,lighting]=D.anchors, x=D.inserts;
 const v=single(base.vertex,decl,decl+x.vertexHeader),f=single(base.fragment,decl,decl+x.fragmentHeader);
 if(!v||!f)return;
 const vertex=single(v,draw,x.vertexBody+draw),fragment=single(f,lighting,x.fragmentBody+lighting);
 if(vertex&&fragment)return {vertex,fragment};
}
export async function qualifyEastDistrict(i:Config){
 const preflightCharts=i.base.charts(D.emittedProofCameraP,D.emittedProofCameraV);
 if(!preflightCharts||!i.ownedDispatch())return;
 return await prepareDistrictFromReleased({...i,preflightCharts,linkedPins:D.pins,derive:makeSealedDistrictSource});
}
