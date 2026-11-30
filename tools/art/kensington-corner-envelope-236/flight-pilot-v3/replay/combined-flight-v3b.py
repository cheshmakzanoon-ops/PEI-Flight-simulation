"""Local application probe only: exact asset server, real Dispatch and pilot input."""
from pathlib import Path
import argparse,base64,gzip,hashlib,http.server,json,mimetypes,re,subprocess,threading
from urllib.parse import urlsplit
from PIL import Image
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('repo',type=Path);P.add_argument('chrome',type=Path)
P.add_argument('--dry',action='store_true');P.add_argument('--raster',choices=['1200x760','1280x720'],required=True);q=P.parse_args()
W,Y=map(int,q.raster.split('x'))
A=Path(__file__).resolve().parent;C=q.repo.resolve();H=lambda b:hashlib.sha256(b).hexdigest()
def manifest(p):
 raw=p.read_bytes();d={}
 for line in raw.decode().splitlines():
  h,n=line.split('  ',1);f=A/n
  assert f.is_file() and f.resolve().is_relative_to(A) and H(f.read_bytes())==h and n not in d
  d[n]=h
 return H(raw),d
source,_=manifest(A/'SOURCE.sha256');build,b=manifest(A/'BUILD.sha256')
assert b['pilot/broadway-236-corner-flight-lod1.glb']=='d9fbb529b4504568c30731c5217a96204fbfc661d351a9e129fc5affd54ded8f'
files={n.removeprefix('dist/'):(A/n).read_bytes()for n in b}
original=subprocess.check_output(['git','-C',str(C),'ls-files','-z','public']).decode().strip('\0').split('\0')
for o in original:
 n=o.removeprefix('public/')
 assert n not in files and (C/o).is_file()and (C/o).resolve().is_relative_to(C/'public')
 files[n]=(C/o).read_bytes()
assets={n:H(v)for n,v in sorted(files.items())};served=H(json.dumps(assets,sort_keys=True).encode())
identity={'raster':q.raster,'source':source,'build':build,'assets':served,'observer':H(Path(__file__).read_bytes()),'browser':H(q.chrome.read_bytes())}
if q.dry:print(json.dumps(identity));raise SystemExit
assert json.loads((A/('V3B-COMBINED-GRANT-'+q.raster+'.json')).read_bytes())==identity
O=A/('combined-v3b-result-'+q.raster);O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'exact local app bits without diagnostics, normal and explicit opt-in player controls', 'served':assets,'complete':False,'stages':[]}
def save():
 tmp=O/'receipt.next';tmp.write_text(json.dumps(receipt,indent=2,allow_nan=False)+'\n');tmp.replace(O/'receipt.json')
save()
class Handler(http.server.BaseHTTPRequestHandler):
 protocol_version="HTTP/1.1"
 def log_message(self,*_):pass
 def do_GET(self):
  path=urlsplit(self.path).path.removeprefix('/') or 'index.html'
  if path not in files:self.send_error(404);return
  data=files[path];r=self.headers.get('Range');status=200;lo=0;hi=len(data)-1
  if r:
   m=re.fullmatch(r'bytes=(\d+)-(\d*)',r)
   if not m:self.send_error(416);return
   lo=int(m[1]);hi=min(len(data)-1,int(m[2]))if m[2]else len(data)-1
   if not 0<=lo<=hi<len(data):self.send_error(416);return
   status=206
  self.send_response(status)
  if r:self.send_header('Content-Range',f'bytes {lo}-{hi}/{len(data)}')
  self.send_header('Accept-Ranges','bytes')
  self.send_header('Content-Type',mimetypes.guess_type(path)[0]or'application/octet-stream')
  self.send_header('Content-Length',str(hi-lo+1));self.end_headers()
  try:self.wfile.write(data[lo:hi+1])
  except (BrokenPipeError,ConnectionResetError):pass
NATIVE = r"""
(() => {
  const proto=WebGL2RenderingContext.prototype,da=proto.drawArrays,de=proto.drawElements;
  const events=[];document.addEventListener('click',e=>{const b=e.target?.closest?.('#dispatch #start,#dispatch #kensington-preview-begin');if(b)events.push({id:b.id,trust:e.isTrusted});},true);
  Object.defineProperty(window,'verifiedKensingtonEvents',{value:()=>events.slice()});
  const trace={old:0,remaining:0,oldPose:0,artPose:0},record=['old','remaining'],state=[new Set(),new Set()];
  const extras={lot:0,hero:0,clean:true},identities={lot:new Set(),hero:new Set()},bound=new WeakMap(),
   heroPins={"4608": ["220813f2fa5bda71bbb3777e7d4f17529127d6ef092948e3e7387cd5e87aa0a8"], "24": ["4ed54a99c58ab6d8c177425c482b502edfe8afc4816eaea42fe6ca8b79e2c4b5", "bbe6ce73f1371727021b5ac9ccfd0aa5b560996ded1d695ae020e41b183b7a5e"], "1740": ["abb77ba99058c0eb6df7b1c4fc38e865e0a2c7e0f2f598b719896de34b93b19e"], "1560": ["7614a51d362d92ae29dd30d30d9e81783b0f57ac6a84172de98f418130d54848"], "630": ["30e721bb285df2022d68256f446fe20cf8a154a99309767a2b478ae2b1b88c54"], "1650": ["37e108812172a8398a66298a1b7bf377eec2f0e37428124425745a6f0e0d0ed4"], "4770": ["23575da683004ac6be7981cd44e55170b95834d8c7349886515c55aa09912158"], "96": ["8b06d4bd9f4769e128a712bc516352339fd13e4c52005a27bbc0fa4639c5966d"], "246": ["ecd3f94733868673734ba4e2c2f8a6415b3ba06d6d56d6c9c1972930f359bb3b"], "264": ["cdcbde4e01424d907e06969e9c4ae4a230a044e641442df395b85b6ef9def3ed"], "66": ["0a9b694d34fb39a2c2064816f11d0a6914df10dfa7819df82716a3fa9ffa1acc"], "30": ["da2cbe8bb349a62ea61ed664d43b20ad759a67dd41718a73e3b0758f9d199c6e"]};
  const known=[new WeakMap(),new WeakMap()],pHash='c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf',
   eHash='12742ff7bdbc185493c273acf0e39361bf95cbbda5494137b48c7bd799d97fab';
  Object.defineProperty(window,'verifiedKensingtonNative',{value:()=>({...trace,oldPose:state[0].size,artPose:state[1].size,...extras,lotHashes:[...identities.lot],heroHashes:[...identities.hero]})});
  function copy(gl,buffer,n){
   const was=gl.getParameter(gl.COPY_READ_BUFFER_BINDING);
   try{
    gl.bindBuffer(gl.COPY_READ_BUFFER,buffer);
    if(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)!==n)return;
    const a=new Uint8Array(n);a.fill(255);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,a);
    return a;
   }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,was);}
  }
  const digest=b=>crypto.subtle.digest('SHA-256',b).then(a=>Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join(''));
  function observe(gl,route){
   if(gl.canvas!==document.querySelector('canvas#world')||gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||
     gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||gl.isContextLost())return;
   const program=gl.getParameter(gl.CURRENT_PROGRAM);
   if(!program)return;
   const loc=gl.getAttribLocation(program,'position'),v=gl.getUniformLocation(program,'viewMatrix');
   if(loc<0||!v||!gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_ENABLED)||gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_SIZE)!==3||
    gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_TYPE)!==gl.FLOAT||gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_STRIDE)!==12||
    gl.getVertexAttribOffset(loc,gl.VERTEX_ATTRIB_ARRAY_POINTER)!==0)return;
   const pos=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),elem=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
   if(!pos||(route===0?elem!==null:!elem))return;
   const root=route===0?pos:elem, previous=known[route].get(root), pose=gl.getUniform(program,v);
   if(!(pose instanceof Float32Array)||pose.length!==16||!pose.every(Number.isFinite))return;
   if(previous===undefined){
    known[route].set(root,false);
    const a=copy(gl,pos,28686*12),b=route===1?copy(gl,elem,28584*2):undefined;
    if(a&&(route===0||b))Promise.all([digest(a),b?digest(b):Promise.resolve('')]).then(([p,e])=>{
     known[route].set(root,p===pHash&&(route===0||e===eHash));});
   }else if(previous===true){
    trace[record[route]]++;
    if(state[route].size<900)state[route].add(pose.join(','));
   }
  }
  function extra(gl,count){
   if(gl.canvas!==document.querySelector('canvas#world')||gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null)return;
   const program=gl.getParameter(gl.CURRENT_PROGRAM),name=count===882?'lot':'hero';
   if(!program||!gl.getProgramParameter(program,gl.LINK_STATUS))return;
   if(name==='lot'&&(gl.getAttribLocation(program,'lotFacadeChart')<0||gl.getAttribLocation(program,'lotJoineryChart')<0))return;
   const p=gl.getAttribLocation(program,'position');
   if(p<0||gl.getVertexAttrib(p,gl.VERTEX_ATTRIB_ARRAY_SIZE)!==3||
     gl.getVertexAttrib(p,gl.VERTEX_ATTRIB_ARRAY_TYPE)!==gl.FLOAT||gl.getVertexAttrib(p,gl.VERTEX_ATTRIB_ARRAY_STRIDE)!==12||
     gl.getVertexAttribOffset(p,gl.VERTEX_ATTRIB_ARRAY_POINTER)!==0)return;
   const b=gl.getVertexAttrib(p,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
   if(!b)return;
   const known=bound.get(b);
   if(known===undefined){
    bound.set(b,false);
    const data=copy(gl,b,count*12);
    if(data)digest(data).then(h=>{
     if(name==='lot'?h==='44fb4c1146e32ad055ab01cfad8d7838e6ccd8a9c9c9de88e710645034be6f29':heroPins[count]?.includes(h)){bound.set(b,name);identities[name].add(h);}
    });
   }else if(known===name){extras[name]++;if(gl.getError()!==gl.NO_ERROR)extras.clean=false;}
  }
  proto.drawArrays=function(mode,start,count){
    const v=Reflect.apply(da,this,arguments);
    if(mode===4&&start===0&&count===28686)observe(this,0);
    if(mode===4&&start===0&&(count===882||heroPins[count]))extra(this,count);
    return v;
  };
  proto.drawElements=function(mode,count,type,offset){
    const v=Reflect.apply(de,this,arguments);
    if(mode===4&&count===28584&&type===5123&&offset===0)observe(this,1);
    return v;
  };
})();
"""
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as s,sync_playwright()as p:
 threading.Thread(target=s.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{s.server_port}/'
 with p.chromium.launch(executable_path=str(q.chrome),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-proxy-server'])as c:
  for choice in ('ordinary-begin','preview-begin'):
   con=c.new_context(viewport={'width':W,'height':Y},device_scale_factor=1,service_workers='block')
   con.add_init_script(NATIVE)
   local_blob=re.compile(r'^blob:'+re.escape(base)+r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$')
   con.route('**/*',lambda b:b.continue_()if b.request.url.startswith(base)or local_blob.fullmatch(b.request.url)else b.abort())
   page=con.new_page();errors=[];urls=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('request',lambda r:urls.append(r.url))
   t={'choice':choice};receipt['stages'].append(t);save()
   try:
    url=base if choice=='default'else base+'?departure=kensington-broadway-low&kensingtonEnvelope=1&sceneryObserver'
    assert page.goto(url,wait_until='domcontentloaded').status==200
    start=page.locator('#dispatch #start')
    start.wait_for(state='visible',timeout=85000)
    if choice=='default':
     assert page.locator('#kensington-preview-begin').count()==0
    else:
     btn=page.locator('#dispatch #kensington-preview-begin')
     btn.wait_for(state='visible',timeout=85000);assert btn.is_enabled()
     assert page.get_by_text('The detailed Kensington buildings are ready for this pass.',exact=True).is_visible()
     if choice=='preview-begin':start=btn
    assert page.evaluate("typeof window.islandAirKensingtonPilot==='undefined'")
    start.evaluate("(el)=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
    hit=start.evaluate("(el)=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,valid:el.contains(document.elementFromPoint(x,y))}}")
    assert hit['valid']
    t['beforeRealStart']=page.evaluate('window.verifiedKensingtonNative()')
    assert t['beforeRealStart']['remaining']==0
    page.mouse.click(hit['x'],hit['y'],delay=25)
    page.locator('#dispatch').wait_for(state='hidden',timeout=20000)
    t['realClicks']=page.evaluate('window.verifiedKensingtonEvents()')
    assert t['realClicks']==[{'id':'kensington-preview-begin' if choice=='preview-begin' else 'start','trust':True}];save()
    seen='window.verifiedKensingtonNative()'
    if choice=='preview-begin':
     assert 'Scenery' in page.locator('#view').inner_text()
     page.wait_for_function(seen+'.remaining>=8&&'+seen+'.artPose>=8&&'+seen+'.lot>=4&&'+seen+'.hero>=8&&'+seen+'.clean',timeout=25000)
     before=page.evaluate(seen);t['previewNative']=before;assert len(before['lotHashes'])==1 and len(before['heroHashes'])>=1;save()
     # Physically leave the camera, then verify a sequence of actual old
     # WebGL draws, not an app diagnostic mode flag or one same-time frame.
     page.keyboard.press('v')
     page.wait_for_function("document.querySelector('#view').textContent.includes('Chase')",timeout=8000)
     after=page.evaluate(seen)
     page.wait_for_function("(p)=>window.verifiedKensingtonNative().old>=p.old+8&&window.verifiedKensingtonNative().oldPose>=p.oldPose+8",arg=after,timeout=22000)
     exit=page.evaluate(seen);assert exit['remaining']==after['remaining'] and exit['lot']==after['lot'] and exit['hero']==after['hero']
     t['exitNative']={'before':after,'after':exit};save()
     for camera in ('Cockpit','Wide chase','Scenery'):
      page.keyboard.press('v')
      page.wait_for_function("(name)=>document.querySelector('#view').textContent.includes(name)",arg=camera,timeout=8000)
     startAgain=page.evaluate(seen)
     page.wait_for_function("(p)=>window.verifiedKensingtonNative().old>=p.old+8&&window.verifiedKensingtonNative().oldPose>=p.oldPose+8",arg=startAgain,timeout=22000)
     end=page.evaluate(seen);assert end['remaining']==startAgain['remaining']==exit['remaining'] and end['lot']==exit['lot'] and end['hero']==exit['hero']
     t['realReentryNative']={'before':startAgain,'after':end};save()
    elif choice=='ordinary-begin':
     assert 'Chase' in page.locator('#view').inner_text()
     page.wait_for_function(seen+'.old>=8',timeout=25000)
     for camera in ('Cockpit','Wide chase','Scenery'):
      page.keyboard.press('v')
      page.wait_for_function("(name)=>document.querySelector('#view').textContent.includes(name)",arg=camera,timeout=8000)
     after=page.evaluate(seen)
     page.wait_for_function("(p)=>window.verifiedKensingtonNative().old>=p.old+8&&window.verifiedKensingtonNative().oldPose>=p.oldPose+8",arg=after,timeout=22000)
     t['ordinaryNative']=page.evaluate(seen);assert t['ordinaryNative']['remaining']==t['ordinaryNative']['lot']==t['ordinaryNative']['hero']==0
    else:
     assert 'Chase' in page.locator('#view').inner_text()
     page.wait_for_timeout(600)
     assert not any('/pilot/' in u or '/assets/pilot-' in u or '/assets/ground-owner-' in u for u in urls)
     assert page.evaluate(seen)['remaining']==0
    t['previewResourceRequests']=[urlsplit(u).path for u in urls if '/pilot/' in u or '/assets/pilot-' in u or '/assets/ground-owner-' in u]
    assert not errors
    t['complete']=True;save()
   except Exception as e:
    t['errors']=errors;t['failure']=str(e)
    t['observed']=page.evaluate('window.verifiedKensingtonNative?.()??null');save()
    page.screenshot(path=str(O/(choice+'-terminal.png')),timeout=15000)
    raise
   finally:con.close()
receipt['complete']=True;save()
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes())}))
