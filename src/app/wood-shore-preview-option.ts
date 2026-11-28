const OPTION='woodIslandsShoreJoin';
const ROUTE='wood-islands-harbour';
const localKeys=new Set(['departure','diagnostics','scenery',OPTION]);

/** Own only this literal explicit option. It is never passed to scenery
 * selection and does not opt foreign comparisons into Standard. */
export function woodShorePreviewOption(input:string) {
 const q=new URLSearchParams(input),body=input.replace(/^\?/,'');
 if(!q.has(OPTION))return {allowed:false,stockSearch:input};
 const words=body.split('&'),owned=words.filter(w=>new URLSearchParams(w).has(OPTION));
 if(owned.length!==1||owned[0]!==OPTION+'=1')return {allowed:false,stockSearch:input};
 const remaining=words.filter(w=>w!==owned[0]).join('&');
 const stockSearch=remaining&&input.startsWith('?')?'?'+remaining:remaining;
 const routes=q.getAll('departure'),profiles=q.getAll('scenery');
 const allowed=routes.length===1&&routes[0]===ROUTE&&profiles.length<=1&&profiles.every(p=>p===''||p==='standard')&&
   q.getAll('diagnostics').length<=1&&[...q.keys()].every(k=>localKeys.has(k));
 return {allowed,stockSearch};
}
