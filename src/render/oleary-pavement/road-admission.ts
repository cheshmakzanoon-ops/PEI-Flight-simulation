/** Autonomous-offline addition only; the simulator continues to use its original Start. */
type Offer={current:()=>boolean;retire:()=>void};
type State={scene:'dispatch'|'flight'|'other';route:string;selected:boolean;view:number;
 edition:'standard'|'other';cssWidth:number;cssHeight:number;drawingWidth:number;drawingHeight:number;dpr:number;samples:number;
 agreedOwner:boolean;path:string};
const eligible=(s:State)=>s.route==='oleary-railway-low'&&s.selected&&s.view===0&&s.edition==='standard'&&s.agreedOwner&&
 s.cssWidth===1200&&s.cssHeight===760&&s.drawingWidth===1200&&s.drawingHeight===760&&s.dpr===1&&s.samples===4;

export function optionalRoadAdmission<Flight extends object>(){
 let seat:Offer|undefined,flight:Flight|undefined,path='',epoch=0;
 let phase:'idle'|'waiting'|'ready'|'active'|'old'='idle';
 function retire(){const x=seat;seat=undefined;path='';flight=undefined;phase='old';epoch++;x?.retire();}
 return {
  phase:()=>phase,
  want(s:State){if(phase!=='idle'||s.scene!=='dispatch'||!eligible(s))return;
   path=s.path;phase='waiting';return ++epoch;},
  prepared(token:number,s:State,offer:Offer){
   if(token!==epoch||phase!=='waiting'||s.scene!=='dispatch'||s.path!==path||!eligible(s)||!offer.current()){
     offer.retire();return false;
   }
   seat=offer;phase='ready';return true;
  },
  begin(s:State,next:Flight,trusted:boolean){
   if(phase!=='ready'||!trusted||s.path!==path||s.scene!=='dispatch'||!eligible(s)||!seat?.current()){
    retire();return false;
   }
   phase='active';flight=next;return true;
  },
  active(s:State,world:Flight){
   if(phase!=='active')return false;
   if(world!==flight||s.path!==path||s.scene!=='flight'||!eligible(s)||!seat?.current()){
    retire();return false;
   }
   return true;
  },
  retire
 };
}
