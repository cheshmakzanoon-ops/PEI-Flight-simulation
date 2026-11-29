import {readFileSync as read,writeFileSync as write}from'node:fs';import * as T from 'three';import {makeVictoriaCrown}from'../../../src/render/victoria-canopy/crown.ts';
const [,,f]=process.argv,points=JSON.parse(read(f)),tree=makeVictoriaCrown(()=>0),m=tree.children[0],t=m.material.map,d=t.image.data,n=t.image.width,r=new T.Raycaster(),down=new T.Vector3(0,-1,0);r.near=0;r.far=30;m.updateMatrixWorld();
function alpha(uv){const x=uv.x*n-.5,y=uv.y*n-.5,xx=Math.floor(x),yy=Math.floor(y),get=(i,j)=>d[4*(Math.min(n-1,Math.max(0,j))*n+Math.min(n-1,Math.max(0,i)))+3]/255;
 const a=x-xx,b=y-yy;return(1-b)*(get(xx,yy)*(1-a)+get(xx+1,yy)*a)+b*(get(xx,yy+1)*(1-a)+get(xx+1,yy+1)*a);}
const results=[];for(const [x,z,h]of points){const heights=[];
 for(const dx of [-.22,0,.22])for(const dz of [-.22,0,.22]){r.set(new T.Vector3(x+dx,20,z+dz),down);
 const a=r.intersectObject(m,false).find(a=>a.uv&&alpha(a.uv)>=m.material.alphaTest);if(a)heights.push(a.point.y);}
 heights.sort((a,b)=>a-b);const height=heights.at(-1)??0;results.push({x,z,h,hit:heights.length,top:height,error:Math.abs(height-h)});}
const errs=results.map(q=>q.error).sort((a,b)=>a-b),Q=q=>errs[Math.ceil(q*errs.length)-1];console.log(f,results.length,'cells',results.filter(x=>x.hit).length,'nonempty; P90 worst maxTopAbs',Q(.9),Q(1));write(f.replace('.json','-mesh.json'),JSON.stringify(results));

if(!results.length||results.filter(row=>row.hit).length/results.length<.85||Q(.9)>1.60)throw Error('optical first-return bounds not met');
