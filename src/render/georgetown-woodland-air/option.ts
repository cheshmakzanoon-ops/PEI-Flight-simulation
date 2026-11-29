export const GEORGETOWN_AIR_ROUTE='georgetown-low';
export const GEORGETOWN_AIR_TOKEN='georgetownWoodlandAir';
export const GEORGETOWN_AIR_LABEL='Georgetown woodland airlight';
/** The convenience card never grants an option: approval is parsed from the original URL only. */
export function georgetownAirOption(search:string){
 const p=new URLSearchParams(search),flag=p.getAll(GEORGETOWN_AIR_TOKEN);if(!flag.length)return {requested:false,stockSearch:search};
 const body=search.startsWith('?')?search.slice(1):search,bits=body.split('&');
 const requested=flag.length===1&&flag[0]==='1'&&bits.includes(GEORGETOWN_AIR_TOKEN+'=1')&&
  p.getAll('departure').length===1&&p.get('departure')===GEORGETOWN_AIR_ROUTE&&p.getAll('diagnostics').length<=1&&p.getAll('scenery').length<=1&&
  Array.from(p).every(([k,v])=>k===GEORGETOWN_AIR_TOKEN||k==='departure'||k==='scenery'&&(v===''||v==='standard')||k==='diagnostics'&&v==='');
 if(!requested)return {requested:false,stockSearch:search};
 const flat=bits.filter(k=>!new URLSearchParams(k).has(GEORGETOWN_AIR_TOKEN)).join('&');return {requested:true,stockSearch:flat?'?'+flat:''};
}
