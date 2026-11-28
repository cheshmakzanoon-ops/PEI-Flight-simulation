/** Original producers and pinned public inputs only, without a camera or local elevation fit. */
import * as T from 'three';import {createHash} from 'node:crypto';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {join} from 'node:path';import assert from 'node:assert/strict';
import {Roads,decodeRoads} from '../../../src/render/roads.ts';import {decodeParkingSurfaces,parkingGeometry,seatParking} from '../../../src/render/parking-surfaces.ts';import {Terrain} from '../../../src/sim/terrain.ts';import {Cover} from '../../../src/sim/cover.ts';import {facet,GROUND_LIFT,WORLD_COLS,WORLD_ROWS} from '../../../src/sim/coastal-terrain.ts';
const [C,D]=process.argv.slice(2),file=p=>readFileSync(join(C,p)),h=b=>createHash('sha256').update(b).digest('hex'),AB=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),raw=s=>gunzipSync(file(s)),store=(a,s)=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),k=h(b);writeFileSync(join(D,k+s),b);return {sha256:k,bytes:b.length,file:k+s};};mkdirSync(D);
const tm=JSON.parse(file('public/world/terrain.json')),hgt=raw('public/world/'+tm.file),tr=new Terrain(tm,new Int16Array(AB(hgt)));assert.equal(h(hgt),tm.sha256);
const cm=JSON.parse(file('public/world/cover.json')),cvr=raw('public/world/'+cm.file),cv=new Cover(cm.width,cm.height,cvr);
const road=raw('public/world/roads.bin.gz'),rd=AB(road),digest=h(road);assert.equal(digest,'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');const rr=decodeRoads(rd);
const roads=await Roads.create(new T.Scene(),tr,undefined,undefined,undefined,undefined,{data:rd,roads:rr,digest,montagueVerified:false});
const roadMesh=roads.mesh(roads.tiles.get('-10,2'),[],false),rP=store(roadMesh.geometry.getAttribute('position').array,'.typed');roadMesh.geometry.dispose();
const parking=raw('public/world/ground/odbl/v1/parking-surfaces.bin.gz'),pk=decodeParkingSurfaces(AB(parking)).find(t=>t.id==='-45,11');assert.equal(h(parking),'071f8b599e27afcda8a1924cb152135f342c47756de1667fea28c0fdbb294303');const dst=parkingGeometry(pk,tr,(x,z)=>cv.distance(tr,x,z)>=.55);
const w=(tr.right-tr.left)/WORLD_COLS,d=(tr.bottom-tr.top)/WORLD_ROWS,cache=new Map(),ground=(x,z,n)=>{
 const [u,v]=tr.uv(x,z),i=Math.floor(u*WORLD_COLS),j=Math.floor(v*WORLD_ROWS),key=i+'-'+j+':'+n,x0=tr.left+i*w,z0=tr.top+j*d;
 let geom=cache.get(key);if(!geom){geom=new T.PlaneGeometry(w,d,n,n);geom.rotateX(-Math.PI/2);const a=geom.getAttribute('position');for(let k=0;k<a.count;k++)a.setY(k,tr.atlasElevation(a.getX(k)+x0+w/2,a.getZ(k)+z0+d/2)+GROUND_LIFT);cache.set(key,geom);}
 const a=geom.getAttribute('position'),sx=Math.max(0,Math.min(n,(x-x0)/w*n)),sz=Math.max(0,Math.min(n,(z-z0)/d*n)),p=Math.min(n-1,Math.floor(sx)),q=Math.min(n-1,Math.floor(sz)),k=q*(n+1)+p;
 return facet(sx-p,sz-q,a.getY(k),a.getY(k+1),a.getY(k+n+1),a.getY(k+n+2));
};
const pl=store(dst.geometry.getAttribute('parkLayer').array,'.typed'),pP={};for(const n of [8,56,112]){seatParking(dst,pk,(x,z)=>ground(x,z,n));pP[n]=store(dst.geometry.getAttribute('position').array,'.typed');}
console.log(JSON.stringify({terrain:h(hgt),roads:digest,parking:h(parking),roadP:rP,parkPositions:pP,parkLayers:pl,terrainTileMeshes:[...cache.keys()].sort()},null,2));
