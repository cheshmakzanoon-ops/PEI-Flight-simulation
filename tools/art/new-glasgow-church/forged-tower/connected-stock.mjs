/** QA: closed solids must actually meet the supporting wrought assembly, not hover in front of it. */
export function connectedForging(g,first){
 const p=g.getAttribute('position'),tris=[],points=[],key=new Map(),parents=[];
 function join(a,b){const k=find(a),l=find(b);if(k!==l)parents[k]=l;}
 function find(i){let k=i;while(parents[k]!==k)k=parents[k];while(parents[i]!==i){let j=parents[i];parents[i]=k;i=j;}return k;}
 const id=i=>{const v=[p.getX(i),p.getY(i),p.getZ(i)],s=v.join(',');if(!key.has(s)){key.set(s,points.length);parents.push(points.length);points.push(v);}return key.get(s);};
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 for(let i=first;i<p.count;i+=3){const t=[id(i),id(i+1),id(i+2)];join(t[0],t[1]);join(t[1],t[2]);tris.push(t);}
 const bounds=v=>[v.reduce((a,b)=>a.map((x,i)=>Math.min(x,b[i])),[Infinity,Infinity,Infinity]),v.reduce((a,b)=>a.map((x,i)=>Math.max(x,b[i])),[-Infinity,-Infinity,-Infinity])];
 const overlap=(a,b)=>a[0].every((v,i)=>v<=b[1][i]+1e-8&&a[1][i]>=b[0][i]-1e-8);
 const M=new Map();for(const t of tris){const k=find(t[0]);if(!M.has(k))M.set(k,[]);const v=t.map(i=>points[i]);M.get(k).push({v,bb:bounds(v)});}
 const all=[...M.values()].map(tr=>({tr,bb:bounds(tr.flatMap(f=>f.v))})),bearing=all.findIndex(s=>s.bb[0][1]<11.21);if(bearing<0)throw Error('socket absent');
 function ray(a,dir,b){
  const [x,y,z]=b,e1=sub(y,x),e2=sub(z,x),q=cross(dir,e2),det=dot(e1,q);if(Math.abs(det)<1e-14)return Infinity;
  const h=sub(a,x),u=dot(h,q)/det;if(u< -1e-7||u>1+1e-7)return Infinity;const r=cross(h,e1),v=dot(dir,r)/det;if(v< -1e-7||u+v>1+1e-7)return Infinity;return dot(e2,r)/det;
 }
 function touches(a,b){
  if(!overlap(a.bb,b.bb))return false;
  for(const t of a.tr)for(const q of b.tr){if(!overlap(t.bb,q.bb))continue;for(const [r,s] of [[t,q],[q,t]])for(let k=0;k<3;k++){
   const v=r.v[k],e=sub(r.v[(k+1)%3],v),f=ray(v,e,s.v);if(f>=-1e-6&&f<=1+1e-6)return true;}}
  // A closed collar can surround a smaller closed forging entirely without crossing its outside shell.
  function inside(pt,part){const rayDir=[.702173,.547221,.661293];let n=0;for(const q of part.tr){const t=ray(pt,rayDir,q.v);if(Number.isFinite(t)&&t>1e-7)n++;}return (n&1)===1;}
  return inside(a.tr[0].v[0],b)||inside(b.tr[0].v[0],a);
 }
 const reached=new Set([bearing]),unreached=new Set(all.keys());unreached.delete(bearing);let added=true;
 while(added){added=false;for(const i of unreached)for(const j of reached)if(touches(all[i],all[j])){unreached.delete(i);reached.add(i);added=true;break;}}
 return {components:all.length,reached:reached.size,isolated:[...unreached].map(i=>({i,bb:all[i].bb,triangles:all[i].tr.length}))};
}
