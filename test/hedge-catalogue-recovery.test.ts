import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HedgeStream} from '../src/sim/hedge-stream.ts';

const metadata=[
 '/world/woodland/hedgerows-v1/index.json','/world/cover.json','/world/roads.json','/world/buildings/index.json',
] as const;
const sources=Object.fromEntries(metadata.map(path=>[path,readFileSync(new URL('../public'+path,import.meta.url),'utf8')]));
const good=(url:string)=>new Response(sources[url]);
const ordinal=(path:string)=>metadata.indexOf(path as (typeof metadata)[number]);
const drain=async()=>{for(let j=0;j<30;j++)await Promise.resolve();};
const deferred=()=>{let release!:()=>void;const done=new Promise<void>(resolve=>{release=resolve;});return {done,release};};
const abort=(name:'TimeoutError'|'AbortError')=>new DOMException('Test boundary',name);
type Result=(k:number,attempt:number,signal:AbortSignal,controller:AbortController)=>Response|Promise<Response>;
function harness(result:Result,wait?: (ms:number)=>Promise<void>){
 const calls:number[]=[],attempts=[0,0,0,0],delays:number[]=[],timerMs:number[]=[],controllers=new Map<AbortSignal,AbortController>(),
  active=new Set<number>();
 const fetcher:typeof fetch=async(url,init)=>{
  const k=ordinal(String(url)),sig=init?.signal as AbortSignal;
  assert(k>=0,'catalogue test should not fetch a binary pack');assert(controllers.has(sig));
  assert(!active.has(k),'duplicate in-flight metadata');
  active.add(k);calls.push(k);
  try{return await result(k,++attempts[k],sig,controllers.get(sig)!);}finally{active.delete(k);}
 };
 const stream=new HedgeStream('/',fetcher,{timeout(ms){
  timerMs.push(ms);const c=new AbortController();controllers.set(c.signal,c);return c.signal;
 },async sleep(ms){assert.equal(active.size,0,'previous batch requests remain in flight');delays.push(ms);await wait?.(ms);}});
 return {stream,calls,attempts,delays,timerMs,controllers};
}

test('first-success catalogue keeps exactly the four original starts and zero backoff',async()=>{
 const h=harness(k=>good(metadata[k]));
 assert.deepEqual(h.calls,[0,1,2,3]);await h.stream.settleCatalogue();
 assert.deepEqual(h.attempts,[1,1,1,1]);assert.deepEqual(h.delays,[]);assert.deepEqual(h.timerMs,[8000,8000,8000,8000]);
 assert.deepEqual(h.stream.state,{revision:0,loaded:0,loading:0,failed:0,missing:false});
});

test('retry waits for complete sibling body and canceled non-OK response before one failed-path retry',async()=>{
 const sibling=deferred(),cancel=deferred(),delay=deferred();let didCancel=false;
 const h=harness(async(k,j)=>{
  if(k===1&&j===1)return new Response(new ReadableStream<Uint8Array>({cancel(){didCancel=true;return cancel.done;}}),{status:503});
  if(k===2&&j===1){const bytes=new TextEncoder().encode(sources[metadata[k]]);
   return new Response(new ReadableStream<Uint8Array>({async pull(c){await sibling.done;c.enqueue(bytes);c.close();}}));}
  return good(metadata[k]);
 },()=>delay.done);
 await drain();assert(didCancel);assert.deepEqual(h.delays,[]);
 cancel.release();await drain();assert.deepEqual(h.delays,[]);
 sibling.release();await drain();assert.deepEqual(h.delays,[180]);
 assert.deepEqual(h.calls,[0,1,2,3]);assert.equal(h.stream.state.missing,false);
 delay.release();await h.stream.settleCatalogue();
 assert.deepEqual(h.calls,[0,1,2,3,1]);assert.deepEqual(h.attempts,[1,2,1,1]);assert.equal(h.stream.state.missing,false);
});

test('catalogue-owned pre-header timeout and post-header body abort recover independently',async()=>{
 const h=harness((k,j,s,controller)=>{
  if(k===0&&j===1){controller.abort(abort('TimeoutError'));throw s.reason;}
  if(k===3&&j===1)return new Response(new ReadableStream<Uint8Array>({pull(c){controller.abort(abort('TimeoutError'));c.error(abort('AbortError'));}}));
  return good(metadata[k]);
 });
 await h.stream.settleCatalogue();
 assert.deepEqual(h.calls,[0,1,2,3,0,3]);assert.deepEqual(h.delays,[180]);assert(!h.stream.state.missing);
});

test('transient fetch network error plus allowlisted status are bounded to initial + two fresh attempts',async()=>{
 for(const result of [()=>{throw new TypeError('Failed to fetch');},()=>new Response(null,{status:408}),()=>new Response(null,{status:502})]){
  const h=harness(k=>k===0?result():good(metadata[k]));await h.stream.settleCatalogue();
  assert.deepEqual(h.delays,[180,480]);assert.deepEqual(h.attempts,[3,1,1,1]);
  assert.equal(h.timerMs.length,6);assert.equal(h.stream.state.missing,true);
  assert.equal(h.stream.state.loading,0);assert.equal(h.stream.state.revision,0);
 }
});

test('never retry any permanent HTTP, JSON parsing/hash/schema or extraneous body failure',async()=>{
 const cases:Result[]=[...
  [400,401,403,404,410,429,451,501].map(status=>()=>new Response(null,{status})),
  ()=>new Response('{invalid json'),
  ()=>Response.json({recordBytes:123}),
  ()=>Response.json(null),
  ()=>new Response(new ReadableStream<Uint8Array>({start(c){c.error(new TypeError('Invalid encoding or non-timeout body'));}})),
  ()=>new Response(new ReadableStream<Uint8Array>({start(c){c.error(abort('AbortError'));}})),
  ()=>{throw abort('TimeoutError');},()=>{throw abort('AbortError');},
 ];
 for(const result of cases){
  const h=harness((k,j,s,c)=>k===0?result(k,j,s,c):good(metadata[k]));await h.stream.settleCatalogue();
  assert.equal(h.stream.state.missing,true);assert.deepEqual(h.delays,[]);assert.deepEqual(h.calls,[0,1,2,3]);
 }
});

test('successful callbacks with malformed dependencies veto otherwise recoverable siblings, even when late',async()=>{
 for(const bad of [1,2,3]){
  const later=deferred();
  const h=harness(async k=>{
   if(k===0)return new Response(null,{status:500});
   if(k===bad){await later.done;return Response.json({sha256:'0'.repeat(64),compressedSha256:'f'.repeat(64)});}
   return good(metadata[k]);
  });
  await drain();assert(!h.stream.state.missing);assert.deepEqual(h.delays,[]);
  later.release();await h.stream.settleCatalogue();
  assert.equal(h.stream.state.missing,true);assert.deepEqual(h.calls,[0,1,2,3]);assert.deepEqual(h.delays,[]);
 }
});

test('an externally canceled request or body is not an owned transient deadline',async()=>{
 for(const mode of ['pre-header','body','network TypeError'] as const){
  const h=harness(async(k,_j,s,controller)=>{
   if(k!==0)return good(metadata[k]);
   await Promise.resolve();
   controller.abort(abort('AbortError'));
   if(mode==='body')return new Response(new ReadableStream<Uint8Array>({start(c){c.error(s.reason);}}));
   throw mode==='network TypeError'?new TypeError('externally aborted'):s.reason;
  });
  await h.stream.settleCatalogue();assert(h.stream.state.missing);assert.deepEqual(h.delays,[]);assert.deepEqual(h.calls,[0,1,2,3]);
 }
});

test('permanent failure immediately keeps optional source unavailable, with no later retry or resurrection',async()=>{
 const slow=deferred();
 const h=harness(async(k)=>{
  if(k===0)return new Response(null,{status:404});
  if(k===1){await slow.done;return new Response(null,{status:503});}
  return good(metadata[k]);
 });
 await h.stream.settleCatalogue();
 assert(h.stream.state.missing);assert.deepEqual(h.calls,[0,1,2,3]);
 slow.release();await drain();
 assert(h.stream.state.missing);assert.deepEqual(h.calls,[0,1,2,3]);assert.deepEqual(h.delays,[]);
});

test('a move during catalogue recovery schedules the latest tile, not the former signed pack slice',async()=>{
 // Use the real signed catalogue and real original tile bytes. The new
 // code does not add or alter PackedBytes Range logic or raw decode.
 const {project}=await import('../src/sim/geo.ts');
 const m=JSON.parse(sources[metadata[0]]),[w,s,e,n]=m.bounds,a=project(w,n),b=project(e,s),dx=(b.x-a.x)/32,dz=(b.z-a.z)/22;
 const tileXY=(id:string)=>{const [i,j]=id.split('-').map(Number);return [a.x+(i+.5)*dx,a.z+(j+.5)*dz] as const;};
 const first=m.tiles[0],next=m.tiles.at(-1),world=new URL('../public/world/woodland/hedgerows-v1/',import.meta.url);
 assert(Math.hypot(tileXY(first.id)[0]-tileXY(next.id)[0],tileXY(first.id)[1]-tileXY(next.id)[1])>40000);
 const packs=new Map<string,Buffer>(),wanted:string[]=[];let coverReads=0;
 const delay=deferred();
 const stream=new HedgeStream('/',async (url,init)=>{
  const u=String(url),k=ordinal(u);
  if(k>=0){if(k===1&&++coverReads===1)return new Response(null,{status:503});return good(u);}
  const file=u.split('/').at(-1)!;
  if(!packs.has(file))packs.set(file,readFileSync(new URL(file,world)));
  const bank=packs.get(file)!,rg=new Headers(init?.headers).get('range'),matched=rg?.match(/^bytes=(\d+)-(\d+)$/);
  assert(matched);const low=+matched[1],high=+matched[2];
  const q=m.tiles.find((t:{pack:number,offset:number,bytes:number})=>m.packs[t.pack].file===file&&t.offset===low&&t.bytes===high-low+1);
  assert(q,'exact signed transfer');wanted.push(q.id);
  return new Response(bank.subarray(low,high+1),{status:206,headers:{'Content-Range':'bytes '+low+'-'+high+'/'+bank.length}});
 },{timeout:()=>new AbortController().signal,sleep:()=>delay.done});
 stream.move(...tileXY(first.id));await drain();assert.deepEqual(wanted,[]);
 stream.move(...tileXY(next.id));delay.release();await stream.settleCatalogue();
 assert.equal(coverReads,2);assert(wanted.includes(next.id));assert(!wanted.includes(first.id));
 for(let i=0;i<200&&stream.state.loaded===0;i++)await new Promise<void>(r=>setImmediate(r));
 assert(stream.state.loaded>0);assert(!stream.state.missing);
});
