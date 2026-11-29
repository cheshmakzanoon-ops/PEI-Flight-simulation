/** A detached boot transaction. No rendering, URL mutation, physics or installation. */
const wire='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';
const seal='1fc0731870b4695526d6f82d4ee98da83c7e49f73bfb477f6fc11174a8bdacea';
const labels=[
 ['surveyed deck and approaches',15210],['paired raised concrete walks',7500],
 ['curved steel span profiles',8922],['open galvanized railing',16488],
 ['single visible pier: approximate form',72],['land-qualified approach skirts',1038],
 ['paired yellow deck lines',1416],['curb-edge markings',1044],
] as const;
export type Candidate<T>=Readonly<{bundle:T;foundationWire:string;roadWire:string;originalOwner:string;terrainSurvey:string;
 waterSurvey:string;bridgeParts:readonly Readonly<{name:string;vertices:number}>[]}>;
type Reason='not-requested'|'invalid-candidate'|'failed'|'expired'|'cancelled';
export type Chosen<T>={kind:'stock';bundle:T;reason:Reason}|{kind:'measured';bundle:T};
function coherent<T>(stage:Candidate<T>|undefined,stock:T):stage is Candidate<T>{
 return !!stage&&stage.bundle!==stock&&stage.foundationWire===seal&&stage.roadWire===wire&&stage.originalOwner==='8,7'&&
  stage.terrainSurvey==='montague-bridgehead-dry-preview'&&stage.waterSurvey==='montague-bridge-channel-preview'&&
  Array.isArray(stage.bridgeParts)&&stage.bridgeParts.length===labels.length&&
  labels.every(([name,n],i)=>stage.bridgeParts[i]?.name===name&&stage.bridgeParts[i]?.vertices===n);
}
export async function chooseDetachedMontagueBoot<T>(stock:T,requested:boolean,construct:(signal:AbortSignal)=>Promise<Candidate<T>|undefined>,
 signal?:AbortSignal,limit=2600):Promise<Chosen<T>>{
 const keep=(reason:Reason):Chosen<T>=>({kind:'stock',bundle:stock,reason});
 if(!requested)return keep('not-requested');
 if(signal?.aborted)return keep('cancelled');
 if(!Number.isSafeInteger(limit)||limit<=0)return keep('invalid-candidate');
 const ctrl=new AbortController();
 let timer:ReturnType<typeof setTimeout>|undefined,stop:()=>void=()=>{};
 const deadline=new Promise<Chosen<T>>(resolve=>{
  timer=setTimeout(()=>{resolve(keep('expired'));ctrl.abort();},limit);
  stop=()=>{resolve(keep('cancelled'));ctrl.abort();};
  signal?.addEventListener('abort',stop,{once:true});
 });
 const complete=Promise.resolve().then(()=>construct(ctrl.signal))
  .then((v):Chosen<T>=>coherent(v,stock)?{kind:'measured',bundle:v.bundle}:keep('invalid-candidate')).catch(()=>keep('failed'));
 try{
  const selected=await Promise.race([deadline,complete]);
  if(signal?.aborted)return keep('cancelled');
  return selected;
 }finally{
  if(timer!==undefined)clearTimeout(timer);
  signal?.removeEventListener('abort',stop);
 }
}
