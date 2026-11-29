import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const [repo, out] = process.argv.slice(2);
const at = rel => pathToFileURL(repo + '/' + rel);
const T = await import(at('node_modules/three/build/three.module.js'));
const {addConfederationBridge} = await import(at('src/render/confederation.ts'));
const {visualBridgeAt,BRIDGE_LENGTH} = await import(at('src/sim/confederation.ts'));
const {OCEAN_Y} = await import(at('src/sim/terrain.ts'));
const sea=OCEAN_Y,sun=new T.Vector3(-.60,.74,-.31).normalize();
const scene=new T.Scene(),bridge=addConfederationBridge(scene);scene.updateMatrixWorld(true);
const start=visualBridgeAt(0),end=visualBridgeAt(BRIDGE_LENGTH);
const run=new T.Vector2(end.x-start.x,end.z-start.z).normalize();
const perpendicular=new T.Vector2(-run.y,run.x);
const plane=v=>new T.Vector2(v.x-sun.x/sun.y*(v.y-sea),v.z-sun.z/sun.y*(v.y-sea));
function aboveSea(p){
 const result=[];
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],inA=a.y>=sea,inB=b.y>=sea;
  if(inA)result.push(a);
  if(inA!==inB)result.push(a.clone().lerp(b,(sea-a.y)/(b.y-a.y)));
 }
 return result;
}
const local=p=>[p.dot(run),p.dot(perpendicular)];
const ext=[[Infinity,Infinity],[-Infinity,-Infinity]],seen={};
const rows=[];
for(const [ordinal,obj] of bridge.children.entries()){
 const role=obj.name || ['road','parapets and soffits','girder underside','retired paint'][ordinal];
 if(ordinal===3 || !obj.visible)continue;
 const p=obj.geometry.getAttribute('position'), index=obj.geometry.index, m=new T.Matrix4();
 seen[role]={source:0,shadows:0};
 for(let k=0;k<(obj.isInstancedMesh?obj.count:1);k++){
  if(obj.isInstancedMesh){obj.getMatrixAt(k,m);m.premultiply(obj.matrixWorld);}else m.copy(obj.matrixWorld);
  for(let i=0;i<(index?.count??p.count);i+=3){
   const tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i+j):i+j).applyMatrix4(m));
   seen[role].source++;
   const poly=aboveSea(tri).map(v=>local(plane(v)));
   if(poly.length<3)continue;
   for(const q of poly)for(let d=0;d<2;d++){ext[0][d]=Math.min(ext[0][d],q[d]);ext[1][d]=Math.max(ext[1][d],q[d]);}
   rows.push({ordinal,instance:obj.isInstancedMesh?k:null,polygon:poly,source:tri.map(v=>v.toArray())});
   seen[role].shadows++;
  }
 }
}
writeFileSync(out,JSON.stringify({sea,sun:sun.toArray(),bridgeLength:BRIDGE_LENGTH,run:run.toArray(),across:perpendicular.toArray(),ext,seen,rows}));
console.log({sea,bridgeLength:BRIDGE_LENGTH,extent:ext[1].map((n,i)=>n-ext[0][i]),rows:rows.length,seen});
