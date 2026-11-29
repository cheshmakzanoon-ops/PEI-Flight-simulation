const KEY='woodIslandsDryGrade',ROUTE='wood-islands-harbour';
const SIMPLE=new Set([KEY,'scenery','diagnostics','departure']);
export function woodDryGradeOption(input:string){
 const q=new URLSearchParams(input),body=input.replace(/^\?/,'');
 if(!q.has(KEY))return {allowed:false,stockSearch:input};
 const terms=body.split('&'),ours=terms.filter(e=>new URLSearchParams(e).has(KEY));
 if(ours.length!==1||ours[0]!==KEY+'=1')return {allowed:false,stockSearch:input};
 const stock=terms.filter(e=>e!==ours[0]).join('&');
 const stockSearch=stock&&input.startsWith('?')?'?'+stock:stock;
 const allowed=q.getAll('departure').length===1&&q.get('departure')===ROUTE&&
   q.getAll('scenery').length<=1&&['','standard',null].includes(q.get('scenery'))&&
   q.getAll('diagnostics').length<=1&&[...q.keys()].every(k=>SIMPLE.has(k));
 return {allowed,stockSearch};
}
