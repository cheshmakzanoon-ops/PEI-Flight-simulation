import {readFileSync as read,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const [repo,reg,out]=process.argv.slice(2);
const need=(n:string)=>import(pathToFileURL(repo+'/src/'+n).href),world=(n:string)=>read(repo+'/public/world/'+n);
const j=(n:string)=>JSON.parse(world(n).toString());
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const [{Cover},{Terrain},{FIXED_STEP,neutral,spawn,step},{runwayAt},{loadMontagueFoundation,supportedMontagueFoundation},{MONTAGUE_FOUNDATION:pin}]=await Promise.all([
 need('sim/cover.ts'),need('sim/terrain.ts'),need('sim/flight.ts'),need('sim/places.ts'),need('sim/montague-foundation.ts'),need('sim/montague-foundation.generated.ts')]);
const t=j('terrain.json'),w=j('cover.json'),t0=gunzipSync(world(t.file)),b=gunzipSync(world(w.file)),pack=world(pin.asset);
assert(supportedMontagueFoundation(sha(world(w.file)),sha(t0),sha(b)));
assert.equal(sha(pack),'1fc0731870b4695526d6f82d4ee98da83c7e49f73bfb477f6fc11174a8bdacea');assert.equal(sha(gunzipSync(pack)),pin.sha256);
const f0=await loadMontagueFoundation('fake/',async()=>new Response(Uint8Array.from(pack)),1000);assert(f0);
const e=new Int16Array(t0.buffer,t0.byteOffset,t0.byteLength/2);
const a=new Terrain(t,e),d=new Terrain(t,e,[f0.ground]);
const c0=new Cover(w.width,w.height,b,undefined,sha(world(w.file)),undefined,undefined,sha(b));
const c1=new Cover(w.width,w.height,b,undefined,sha(world(w.file)),undefined,f0.water,sha(b));
const s=(terrain:any,cover:any)=>(x:number,z:number)=>{
 const land=cover.distance(terrain,x,z)>=0;
 return {height:terrain.contactHeight(x,z,land),land,runway:!!runwayAt(x,z)};
};
const sa=s(a,c0),sb=s(d,c1);const lock=JSON.parse(read(reg).toString());const st=lock.site;
const before=spawn(st,sa),after=spawn(st,sb);
assert.deepEqual(before,after);
const same={...before};let minimum=[Infinity,Infinity,Infinity,Infinity],delta=[Infinity,-Infinity],newWet=0,lastT=0;
const windows=lock.windows.map(([lo,hi]:[number,number])=>({lo,hi,samples:0,aglMin:[Infinity,Infinity],aglMax:[-Infinity,-Infinity],groundDelta:[Infinity,-Infinity]}));
for(let i=0;i<1350;i++){
 step(before,neutral,sa,FIXED_STEP);step(after,neutral,sb,FIXED_STEP);
 assert.deepEqual(before,after);assert.equal(before.status,'flying');lastT=before.time;
 const {x,y,z}=before,g=sa(x,z),p=sb(x,z),t=Math.hypot(x-same.x,z-same.z),diff=p.height-g.height;
 delta=[Math.min(delta[0],diff),Math.max(delta[1],diff)];
 if(g.land&&!p.land)newWet++;
 const agl=[y-g.height,y-p.height];
 minimum[0]=Math.min(minimum[0],agl[0]);minimum[1]=Math.min(minimum[1],agl[1]);
 let b0=-Infinity,b1=-Infinity;
 for(let i=-15;i<=15;i+=5)for(let j=-15;j<=15;j+=5){
  b0=Math.max(b0,sa(x+i,z+j).height,a.meshElevation(x+i,z+j));b1=Math.max(b1,sb(x+i,z+j).height,d.meshElevation(x+i,z+j));
 }
 minimum[2]=Math.min(minimum[2],y-b0);minimum[3]=Math.min(minimum[3],y-b1);
 for(const w of windows)if(t>=w.lo&&t<w.hi){
  w.samples++;
  for(const k of [0,1]){w.aglMin[k]=Math.min(w.aglMin[k],agl[k]);w.aglMax[k]=Math.max(w.aglMax[k],agl[k]);}
  w.groundDelta=[Math.min(w.groundDelta[0],diff),Math.max(w.groundDelta[1],diff)];
 }
}
assert(windows.every(w=>w.samples>0));assert(Math.min(...minimum)>35);
const o={scope:'CPU stock vs exact existing optional complete foundation, not new contact, visual or aviation authorization. No change in sampled neutral aircraft pose. Bare Cover/Terrain, no assertion on every live renderer owner.',
 referenceSite:st,start:same,time:lastT,pack:sha(pack),groundMinimum:{stock:minimum[0],optional:minimum[1],sweptStock:minimum[2],sweptOptional:minimum[3]},groundDeltaRange:delta,newWetCenterTicks:newWet,windows};
writeFileSync(out,JSON.stringify(o,null,2)+'\n');console.log(JSON.stringify(o,null,2));
