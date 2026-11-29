export const SEACOW_CLAY_ROUTE='seacow-head-coast';
export const SEACOW_CLAY_TOKEN='seacowClayPreview';
export const SEACOW_CLAY_LABEL='Seacow Head clay material';
export function seacowClayOptions(search:string){
 const original=new URLSearchParams(search),gate=original.getAll(SEACOW_CLAY_TOKEN);
 if(!gate.length)return {requested:false,stockSearch:search};
 original.delete(SEACOW_CLAY_TOKEN);
 const raw=search.startsWith('?')?search.slice(1):search;
 const stock=raw.split('&').filter(section=>!new URLSearchParams(section).has(SEACOW_CLAY_TOKEN)).join('&');
 const stockSearch=stock?'?'+stock:'';
 const entries=Array.from(original);
 const one=(key:string)=>original.getAll(key).length<=1;
 const requested=raw.split('&').includes(SEACOW_CLAY_TOKEN+'=1')&&gate.length===1&&gate[0]==='1'&&original.get('departure')===SEACOW_CLAY_ROUTE&&
  one('departure')&&one('scenery')&&one('diagnostics')&&entries.every(([k,v])=>
   k==='departure'||k==='scenery'&&(v===''||v==='standard')||k==='diagnostics'&&v==='');
 return {requested,stockSearch};
}
