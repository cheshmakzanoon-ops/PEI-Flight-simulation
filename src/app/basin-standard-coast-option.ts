/** Versioned local boot study; not a Standard default or legacy inlet alias. */
export const BASIN_STANDARD_COAST='basinStandardCoast';
const permitted=new Set(['departure','scenery','diagnostics','stockBasinSand',BASIN_STANDARD_COAST]);
/** Own the exact offered page only. An unknown/older study must not be
 * normalized away before this decision, and no alternate position is valid. */
export function basinStandardCoastOption(raw:string){
 const body=raw.startsWith('?')?raw.slice(1):raw,parts=body.split('&'),q=new URLSearchParams(body),
  tags=q.getAll(BASIN_STANDARD_COAST),s=q.getAll('scenery'),d=q.getAll('departure'),sand=q.getAll('stockBasinSand');
 if(!tags.length)return {requested:false,selected:false,peerSearch:raw} as const;
 const kept=parts.filter(p=>!new URLSearchParams('&'+p).has(BASIN_STANDARD_COAST)).join('&');
 const peerSearch=raw.startsWith('?')&&kept?'?'+kept:kept;
 return {selected:true,requested:tags.length===1&&tags[0]===''&&parts.includes(BASIN_STANDARD_COAST)&&
  d.length===1&&d[0]==='basin-head-low'&&s.length<=1&&s.every(v=>v===''||v==='standard')&&
  q.getAll('diagnostics').length<=1&&(sand.length===0||sand.length===1&&sand[0]===''&&parts.includes('stockBasinSand'))&&
  [...q.keys()].every(k=>permitted.has(k)),peerSearch};
}
