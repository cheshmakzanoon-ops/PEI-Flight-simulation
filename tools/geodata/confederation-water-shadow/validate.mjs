import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const [repo,dir]=process.argv.slice(2);
const at=rel=>pathToFileURL(repo+'/'+rel);
const T=await import(at('node_modules/three/build/three.module.js'));
const {addConfederationBridge}=await import(at('src/render/confederation.ts'));
const scene=new T.Scene(),bridge=addConfederationBridge(scene);scene.updateMatrixWorld(true);
const opaque=bridge.children.filter((o,i)=>o.visible&&i!==3);
for(const o of opaque)o.material.side=T.DoubleSide;
const m=JSON.parse(readFileSync(dir+'/metadata.json','utf8'));
const ids=JSON.parse(readFileSync(dir+'/sample-ids.json','utf8'));
const grid=gunzipSync(readFileSync(dir+'/coverage.u8.gz'));
const direction=new T.Vector3(...m.sun),start=new T.Vector3();
const ray=new T.Raycaster(undefined,direction,0,120),[w,h]=m.size,k=m.subsamples;
const out=[];
for(const r of [0,128,256])for(let q=0;q<25;q++){
 const id=ids[r+q],ix=id%w,iy=Math.floor(id/w);let n=0;
 for(let j=0;j<k;j++)for(let i=0;i<k;i++){
  const u=m.lo[0]+m.span[0]*(ix+(i+.5)/k)/w,v=m.lo[1]+m.span[1]*(iy+(j+.5)/k)/h;
  start.set(u*m.run[0]+v*m.across[0],m.seaY,u*m.run[1]+v*m.across[1]);
  ray.set(start,direction);if(ray.intersectObjects(opaque,false).length)n++;
 }
 out.push({ix,iy,group:r,expected:grid[id],exact:Math.round(255*n/(k*k))});
}
const err=out.filter(x=>x.expected!==x.exact);
writeFileSync(dir+'/ray-validation.json',JSON.stringify({rays:out.length*k*k,texels:out.length,mismatches:err},null,2)+'\n');
console.log({texels:out.length,rays:out.length*k*k,mismatches:err});
if(err.length)process.exitCode=1;
