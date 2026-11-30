/* External QA signal and fetch witness only; no timers, delays or replacement body. */
(() => {
 const keep={'/world/detail/index.json':{range:null,timeout:6500},
             '/world/woodland/hedgerows-v1/hedge-04.pack':{range:'bytes=493149-532821',timeout:8000},
             '/world/woodland/hedgerows-v1/hedge-05.pack':{range:'bytes=0-12602',timeout:8000}};
 const f=window.fetch,orig=AbortSignal.timeout,known=new WeakMap(),events=[];
 const now=()=>performance.timeOrigin+performance.now();
 AbortSignal.timeout=function(ms){
   const signal=Reflect.apply(orig,this,arguments);known.set(signal,ms);return signal;
 };
 window.fetch=function(input,init){
   const r=Reflect.apply(f,this,arguments);
   try{
    const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.href);
    const k=keep[url.pathname];if(url.origin!==location.origin||url.search||!k)return r;
    const range=new Headers(init?.headers??input?.headers??{}).get('range');
    if(range!==k.range)return r;
    const signal=init?.signal??input?.signal;
    const row={path:url.pathname.slice(1),range,start:now(),signalMS:known.get(signal)??null,abort:null,headers:null,rejected:null};
    events.push(row);
    if(signal instanceof AbortSignal){
     const abort=()=>{row.abort={at:now(),name:signal.reason?.name??null};};
     if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
    }
    void r.then(resp=>{row.headers={at:now(),status:resp.status};},ex=>{row.rejected={at:now(),name:ex?.name??null};});
   }catch{/* Preserve original app fetch even on observer error. */}
   return r;
 };
 Object.defineProperty(window,'__v4ExternalOptionalAudit',{value:()=>events.map(x=>({...x}))});
})();
