"""Development-only: the actual verified local launcher, real input and signed GPU samples."""
from pathlib import Path
import json,base64,subprocess,sys,re
from playwright.sync_api import sync_playwright
N=Path(__file__).parent;original=Path(sys.argv[1]);chrome=Path(sys.argv[2])
fn=[sys.executable,str(N/'update/play-v5.py'),str(original),'--no-browser']
server=subprocess.Popen(fn,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
try:
 url=server.stdout.readline().strip();assert url.startswith('http://127.0.0.1:');print(url,flush=True)
 with sync_playwright() as s,s.chromium.launch(executable_path=str(chrome),
   args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as c:
  p=c.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
  p.add_init_script("""(()=>{
   const h=WebGL2RenderingContext.prototype,da=h.drawArrays,stock=new Set(),art=new Set(),programs=new WeakMap(),pins=new WeakMap(),events=[],fault=[];
   let counts={old:0,new:0,holes:0};const pinsP='ff57e31b415c70459afa686b8fa6c0f9e9fccd64ac9369801fd0578d0ea0ee69';
   const pinsMark='b5a8606f6c2acd9b2795855ef3d86a44fc0dad9ad5247fedcabea988baf832df';
   document.addEventListener('click',e=>{const b=e.target?.closest?.('#dispatch #start,#dispatch #cornwall-roof-begin');if(b)events.push([b.id,e.isTrusted]);},true);
   const d=b=>crypto.subtle.digest('SHA-256',b).then(x=>[...new Uint8Array(x)].map(z=>z.toString(16).padStart(2,'0')).join(''));
   function identity(g,b,len,hash){
    const live=pins.get(b);if(live!==undefined)return live;
    pins.set(b,false);const current=g.getParameter(g.COPY_READ_BUFFER_BINDING);
    let v;
    try{g.bindBuffer(g.COPY_READ_BUFFER,b);if(g.getBufferParameter(g.COPY_READ_BUFFER,g.BUFFER_SIZE)!==len)return false;
      v=new Uint8Array(len);g.getBufferSubData(g.COPY_READ_BUFFER,0,v);
    }finally{g.bindBuffer(g.COPY_READ_BUFFER,current);}
    d(v).then(s=>pins.set(b,s===hash));return false;
   }
   h.drawArrays=function(...args){
    const r=Reflect.apply(da,this,args);const g=this;
    if(args[0]!==4||args[1]!==0||args[2]!==31812||g.canvas?.id!=='world'||g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)!==null)return r;
    try{
     const p=g.getParameter(g.CURRENT_PROGRAM),l=g.getAttribLocation(p,'position'),k=g.getAttribLocation(p,'cwRoofMark');
     if(l<0)return r;
     const pb=g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
     if(!pb||!identity(g,pb,31812*12,pinsP))return r;
     const u=g.getUniformLocation(p,'viewMatrix'),V=u?g.getUniform(p,u):null;
     if(!V||V.length!==16||!Array.from(V).every(Number.isFinite))return r;
     if(k<0){counts.old++;stock.add(V.join(','));return r;}
     const mb=g.getVertexAttrib(k,g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
     if(!mb||!identity(g,mb,31812,pinsMark))return r;
     const raw=g.getUniformLocation(p,'cwRoofGain');
     if(!raw||g.getUniform(p,raw)!==1){counts.holes++;return r;}
     const s=programs.get(p);
     if(s===undefined){programs.set(p,false);
      Promise.all(g.getAttachedShaders(p).map(S=>d(new TextEncoder().encode(g.getShaderSource(S))))).then(a=>{
       programs.set(p,a.includes('3ad94c747d3a17d5d89d1329109ab14c17631702a1f92ec99a46cb6514b61343')&&
       a.includes('00d546f1d5a298523f2d88bc1fe1f70c5a11658def16be9ab6ca9bb28c6d3449'));
      });return r;}
     if(s){counts.new++;art.add(V.join(','));}
    }catch(e){fault.push(String(e));}return r;
   };
   Object.defineProperty(window,'v5NativeSmoke',{value:()=>({old:counts.old,new:counts.new,oldPoses:stock.size,newPoses:art.size,holes:counts.holes,events:events.slice(),fault:fault.slice()})});
  })()""")
  p.on('pageerror',lambda e:print('pageerror',e,flush=True))
  p.on('requestfailed',lambda r:print('failed',r.url,r.failure,flush=True))
  base=url.split('?')[0]
  p.route(re.compile('^(?!'+re.escape(base)+'|blob:'+re.escape(base)+').+'),lambda r:r.abort())
  assert p.goto(url,wait_until='domcontentloaded').status==200
  btn=p.locator('#cornwall-roof-begin');btn.wait_for(state='visible',timeout=85000);btn.scroll_into_view_if_needed()
  s=btn.bounding_box()
  p.mouse.click(s['x']+s['width']/2,s['y']+s['height']/2,delay=25)
  p.locator('#dispatch').wait_for(state='hidden',timeout=25000)
  p.wait_for_function('v5NativeSmoke().newPoses>=12',timeout=90000)
  a=p.evaluate('v5NativeSmoke()');assert a['events']==[['cornwall-roof-begin',True]] and not a['fault']
  print('preview sent',a,flush=True)
  p.keyboard.press('v')
  p.wait_for_function("document.querySelector('#view')?.textContent.includes('Chase')",timeout=12000)
  leave=p.evaluate('v5NativeSmoke()')
  p.wait_for_function('(x)=>v5NativeSmoke().old>=x+7',arg=leave['old'],timeout=40000)
  for q in ['Cockpit','Wide chase','Scenery']:
   p.keyboard.press('v');p.wait_for_function("(x)=>document.querySelector('#view')?.textContent.includes(x)",arg=q,timeout=18000)
  b=p.evaluate('v5NativeSmoke()')
  p.wait_for_function('(x)=>v5NativeSmoke().old>=x+7',arg=b['old'],timeout=40000)
  c0=p.evaluate('v5NativeSmoke()')
  assert leave['new']==b['new']==c0['new'] and not c0['fault'] and c0['holes']==0
  print(json.dumps({'complete':True,'movingAuthored':a,'exitStock':leave,'returnStock':c0}))
finally:
 server.terminate();server.communicate(timeout=5)
