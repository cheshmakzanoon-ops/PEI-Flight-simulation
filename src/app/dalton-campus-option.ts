import type {Site} from '../sim/places.ts';
import {GROUND_LIFT} from '../sim/coastal-terrain.ts';

export const DALTON_CAMPUS_ROUTE:Readonly<Site>=Object.freeze({
 id:'dalton-studio-campus',name:'Dalton Hall · roof preview',region:'Queens County',
 lon:-63.14559159268212,lat:46.25645202049078,heading:77,height:56,
 note:'Optional roof-only preview on a virtual campus pass. Use Chase and wait for Ready before Begin flight; otherwise the original roof stays in place. Not an aviation route.'
});
export const DALTON_CAMPUS_LABEL='Dalton Hall roof';
export const DALTON_CAMPUS_X=4176.5304363603045,DALTON_CAMPUS_Z=27073.057348314615;
export const DALTON_CAMPUS_TERRAIN='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d';
const BASE_Y=11.191308517139532;
// libm may round the same fixed chart projection by one ULP between Node
// and the browser. A live trusted Begin must still match its own spawn.
const sourcePoint=(x:number,z:number)=>Math.abs(x-DALTON_CAMPUS_X)<=2e-12&&Math.abs(z-DALTON_CAMPUS_Z)<=8e-12;

// The private route never rewrites a peer's raw query.
export function daltonCampusRequested(search:string){
 if(!search.startsWith('?'))return false;
 let route=false,standard=false,diagnostics=false;
 for(const part of search.slice(1).split('&')){
  if(part==='departure=dalton-studio-campus'&&!route)route=true;
  else if(part==='scenery=standard'&&!standard)standard=true;
  else if((part==='diagnostics'||part==='diagnostics=')&&!diagnostics)diagnostics=true;
  else return false;
 }
 return route;
}

export function daltonCampusSiteAdmitted(verified:boolean,terrainSha:string|undefined,x:number,z:number,isLand:boolean,y:number){
 return verified&&terrainSha===DALTON_CAMPUS_TERRAIN&&sourcePoint(x,z)&&
  isLand&&Number.isFinite(y)&&Math.abs(y-BASE_Y)<=1e-5;
}

export function daltonCampusReloadFallback(base:Record<string,string>|undefined,session:boolean){
 return session?{...base,[DALTON_CAMPUS_ROUTE.id]:'charlottetown'}:base;
}

export function daltonCampusTakeReady(q:{
 trusted:boolean;dispatch:boolean;matching:boolean;painted:boolean;shown:boolean;
 stockPath:boolean;origin:{x:number;z:number};x:number;y:number;z:number;time:number;heading:number;
}){
 return q.trusted&&q.dispatch&&q.matching&&q.painted&&q.shown&&q.stockPath&&q.time===0&&
  sourcePoint(q.x,q.z)&&q.x===q.origin.x&&q.z===q.origin.z&&
  Math.abs(q.y-(BASE_Y+GROUND_LIFT+DALTON_CAMPUS_ROUTE.height))<=1e-5&&q.heading===DALTON_CAMPUS_ROUTE.heading*(Math.PI/180);
}
