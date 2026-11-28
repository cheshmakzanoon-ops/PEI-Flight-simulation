import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {PlaneGeometry} from 'three';
const sha=b=>createHash('sha256').update(b).digest('hex');
const [C,R]=process.argv.slice(2);
const cfg=JSON.parse(readFileSync(join(C,'public/world/terrain.json')));
const b=gunzipSync(readFileSync(join(C,'public/world',cfg.file)));
assert.equal(sha(b),cfg.sha256);
const f=JSON.parse(readFileSync(join(C,'tools/qa/data/holman-ground/reserved-controls.json')));
assert.equal(sha(b),f.protectedRosters.terrain);
const locations=JSON.parse(readFileSync(join(R,'held-geographic.json')));
const impr=s=>import(pathToFileURL(join(C,'src/sim',s)));
const {project}=await impr('geo.ts');
const {Terrain}=await impr('terrain.ts');
const {facet,GROUND_LIFT,WORLD_COLS,WORLD_ROWS}=await impr('coastal-terrain.ts');
const raster=new Int16Array(b.buffer,b.byteOffset,b.byteLength/2);
const T=new Terrain(cfg,raster),n=112,w=(T.right-T.left)/WORLD_COLS,d=(T.bottom-T.top)/WORLD_ROWS;
const [u,v]=T.uv(...Object.values(project(...locations[0])));
const i=Math.floor(u*WORLD_COLS),j=Math.floor(v*WORLD_ROWS);
const x0=T.left+i*w,z0=T.top+j*d;
const g=new PlaneGeometry(w,d,n,n);g.rotateX(-Math.PI/2);
const p=g.getAttribute('position');
for(let k=0;k<p.count;k++)p.setY(k,T.atlasElevation(p.getX(k)+x0+w/2,p.getZ(k)+z0+d/2)+GROUND_LIFT);
const pSha=sha(Buffer.from(p.array.buffer));const eSha=sha(Buffer.from(g.index.array.buffer));
const ys=(x,z)=>{
 const a=(x-x0)/w*n,b=(z-z0)/d*n;assert(a>=0&&a<n&&b>=0&&b<n);
 const s=Math.floor(a),t=Math.floor(b),k=t*(n+1)+s;
 return facet(a-s,b-t,p.getY(k),p.getY(k+1),p.getY(k+n+1),p.getY(k+n+2));
};
const errors=locations.map((a,k)=>ys(...Object.values(project(...a)))-f.rows[k][3]);
const max=Math.max(...errors.map(Math.abs));
const out={tile:i+'-'+j,vertices:p.count,indexCount:g.index.count,pSha,eSha,oldExpectedP:f.protectedRosters.pos,oldExpectedE:f.protectedRosters.index,
 heldMaximumHeightDeltaM:max,holdsRepresentation:pSha===f.protectedRosters.pos&&eSha===f.protectedRosters.index&&max<1e-6};
console.log(JSON.stringify(out,null,2));
assert(out.holdsRepresentation);

const projected=readFileSync(join(R,'source-wgs-f64.bin'));
assert.equal(projected.length,44688*16);
const output=Buffer.alloc(44688*4);
for(let i=0;i<44688;i++){
  const {x,z}=project(projected.readDoubleLE(i*16),projected.readDoubleLE(i*16+8));
  output.writeFloatLE(ys(x,z),i*4);
}
writeFileSync(join(R,'STOCK-LATTICE.f32'),output);
