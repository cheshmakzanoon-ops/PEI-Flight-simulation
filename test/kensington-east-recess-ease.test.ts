import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eastFrontReveal} from '../src/render/kensington-east-buildings/near-frontages.ts';
import {finiteMat3s,makeCleanIntactStages} from '../src/render/kensington-east-buildings/clean-intact-stages.ts';
import {WALLS} from '../src/render/kensington-east-buildings/shape.generated.ts';
const poses=[{"V":[0.034284211695194244,0.1050499901175499,-0.9938758015632629,0,-3.903127820947816e-18,0.99446040391922,0.10511177778244019,0,0.9994121193885803,-0.0036036744713783264,0.03409429267048836,0,-5879.404296875,3552.684814453125,-34484.71875,1],"P":[1.2702701091766357,0,0,0,0,2.0056896209716797,0,0,0,0,-1.0000004768371582,-1,0,0,-0.1600000411272049,0],"M":[1,0,0,0,0,1,0,0,0,0,1,0,-35005.1640625,0,6886.095703125,1],"along":170.4850342697607},{"V":[0.03428728133440018,0.10510051995515823,-0.9938703179359436,0,-3.0357660829594124e-17,0.9944550395011902,0.1051623597741127,0,0.9994120001792908,-0.0036057312972843647,0.03409716114401817,0,-5879.52978515625,3550.791015625,-34452.125,1],"P":[1.2702701091766357,0,0,0,0,2.0056896209716797,0,0,0,0,-1.0000004768371582,-1,0,0,-0.1600000411272049,0],"M":[1,0,0,0,0,1,0,0,0,0,1,0,-35005.1640625,0,6886.095703125,1],"along":203.12105937039348}] as const;
function eye(v:readonly number[]){
 return [0,4,8].map(k=>-v.slice(k,k+3).reduce((a,x,i)=>a+x*v[12+i],0));
}
function pose(station:number){
 const [a,b]=poses,u=(station-a.along)/(b.along-a.along);
 const next=eye(a.V).map((x,i)=>x+u*(eye(b.V)[i]-x));
 const slide:number[]=[...a.V];
 for(let i=0;i<3;i++)slide[12+i]=Math.fround(-next.reduce((sum,x,j)=>sum+x*slide[i+4*j],0));
 return slide;
}
test('same exact measured cameras have full art, while the authored gate is closed outside the local route band',()=>{
 const [a,b]=poses;
 assert.equal(eastFrontReveal(a.P,a.V),1);
 assert.equal(eastFrontReveal(b.P,b.V),1);
 assert.equal(eastFrontReveal(a.P,pose(124)),0);
 assert.equal(eastFrontReveal(a.P,pose(240)),0);
 assert.equal(eastFrontReveal([0,1],a.V),0);
 assert.ok(finiteMat3s(a.P,a.V,a.M,WALLS,1200,760));
});
test('full artist effect is surrounded by increasing/decreasing fade arms',()=>{
 const [p]=poses;
 const inc=[135,140,150,159,163].map(s=>eastFrontReveal(p.P,pose(s)));
 const dec=[210,214,218,222,227,231,234].map(s=>eastFrontReveal(p.P,pose(s)));
 assert.ok(inc.every((x,i)=>x>0&&x<1&&(i===0||x>inc[i-1])));
 assert.ok(dec.every((x,i)=>x>0&&x<1&&(i===0||x<dec[i-1])));
});
test('unknown shader or changed camera dimensions cannot create authored Q',async()=>{
 const [p]=poses;
 assert.equal(await makeCleanIntactStages('stock-not-exact','unknown',WALLS),undefined);
 assert.equal(finiteMat3s(p.P,p.V,p.M,WALLS,1920,1080),undefined);
});
