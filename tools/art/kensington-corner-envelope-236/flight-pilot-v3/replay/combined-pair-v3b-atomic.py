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
assert json.loads((A/('V3B-ATOMIC-PAIR-GRANT-'+q.raster+'.json')).read_bytes())==identity
O=A/('combined-v3b-atomic-result-'+q.raster);O.mkdir();(O/'CONSUMED.json').write_text(json.dumps(identity)+'\n')
receipt={**identity,'scope':'detached internal simulator test, no published gameplay', 'served':assets,'complete':False,'stages':[]}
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
    trace[record[route]]++;current[record[route]]=true;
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
   }else if(known===name){extras[name]++;current[name]++;if(gl.getError()!==gl.NO_ERROR)extras.clean=false;}
  }
  const nativeRead=proto.readPixels;let current={old:false,remaining:false,hero:0,lot:0},snapshots=[];
  Object.defineProperty(window,'combinedReadbackWitness',{value:()=>snapshots.slice()});
  proto.readPixels=function(...a){
   const v=Reflect.apply(nativeRead,this,a);
   if(this.canvas===document.querySelector('canvas#world')&&a[0]===0&&a[1]===0&&a[2]===this.drawingBufferWidth&&a[3]===this.drawingBufferHeight){
    snapshots.push({...current,error:this.getError()});current={old:false,remaining:false,hero:0,lot:0};
   }
   return v;
  };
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

state='window.islandAirKensingtonPilot.state()'
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as s,sync_playwright()as p:
 threading.Thread(target=s.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{s.server_port}/'
 with p.chromium.launch(executable_path=str(q.chrome),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as c:
  con=c.new_context(viewport={'width':W,'height':Y},device_scale_factor=1,service_workers='block')
  con.add_init_script(NATIVE)
  local_blob=re.compile(r'^blob:'+re.escape(base)+r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$')
  con.route('**/*',lambda b:b.continue_()if b.request.url.startswith(base)or local_blob.fullmatch(b.request.url)else b.abort())
  page=con.new_page();errors=[];failed=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('requestfailed',lambda r:failed.append({'url':r.url,'why':r.failure}))
  u=base+'?departure=kensington-broadway-low&kensingtonEnvelope=1&sceneryObserver&diagnostics'
  try:
   assert page.goto(u,wait_until='domcontentloaded').status==200
   page.wait_for_function('window.islandAirKensingtonPilot',timeout=90000)
   hit=page.wait_for_function("""() => {
    const probe=window.islandAirKensingtonPilot, q=probe?.state();
    const b=document.querySelector('#dispatch #kensington-preview-begin'),status=document.querySelector('#local-scenery');
    if(!q||q.phase!=='ready'||q.mode!=='dispatch'||q.ground!=='ready'||q.route!=='kensington-broadway-low'||
      q.selected!==q.route||q.admitted||q.simTime!==0||!b||b.hidden||b.disabled||
      status?.textContent!=='The detailed Kensington buildings are ready for this pass.')return;
    b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if(!b.contains(document.elementFromPoint(x,y)))return;
    return {state:q,x,y};
   }""",timeout=80000).json_value()
   before=hit['state']
   receipt['stages'].append(before);save()
   assert page.evaluate('window.islandAirKensingtonPilot.sample()')
   page.mouse.click(hit['x'],hit['y'],delay=25)
   receipt['realClicks']=page.evaluate('window.verifiedKensingtonEvents()')
   assert receipt['realClicks']==[{'id':'kensington-preview-begin','trust':True}]
   page.wait_for_function(state+".mode==='flight'&&"+state+".simTime>0",timeout=20000)
   started=page.evaluate(state);assert started['admitted'] and started['view']==3;receipt['stages'].append(started);save()
   page.wait_for_function('window.islandAirKensingtonPilot.result()',timeout=80000)
   receipt['physicalAtReadback']=page.evaluate('window.combinedReadbackWitness()')
   receipt['physicalBindings']=page.evaluate('window.verifiedKensingtonNative()');save()
   assert receipt['physicalAtReadback'][-2]['hero']>0 and receipt['physicalAtReadback'][-2]['lot']==1
   assert receipt['physicalAtReadback'][-2]['remaining'] and not receipt['physicalAtReadback'][-2]['old']
   assert receipt['physicalAtReadback'][-1]=={'old':True,'remaining':False,'hero':0,'lot':0,'error':0}
   assert receipt['physicalAtReadback'][-2]['error']==0
   cand=page.evaluate('window.islandAirKensingtonPilot.result()')
   left=page.evaluate(state);assert left['drawn'] and left['count']>0
   page.keyboard.press('v')
   page.wait_for_function(state+".view===0&&!"+state+".admitted&&!"+state+".drawn",timeout=15000)
   outside=page.evaluate(state);receipt['stages'].append({'exited':outside});save()
   for i in range(1,4):
    page.keyboard.press('v')
    page.wait_for_function(state+f'.view==={i}',timeout=15000)
   returned=page.evaluate(state);assert not returned['admitted'] and not returned['drawn'] and returned['count']==outside['count']
   receipt['stages'].append({'reentryHeld':returned});save()
   for name in ('source','finish','restored'):
    b=base64.b64decode(cand[name].pop('rgba'),validate=True);assert len(b)==W*Y*4
    cand[name].update(sha256=H(b),raw=name+'.rgba.gz')
    (O/(name+'.rgba.gz')).write_bytes(gzip.compress(b,5,mtime=0))
    png=Image.frombytes('RGBA',(W,Y),b).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    png.save(O/(name+'.png'));cand[name]['pngSHA256']=H((O/(name+'.png')).read_bytes())
   receipt['actualPair']=cand;save()
   assert cand['ground']=='ready' and cand['source']['sha256']==cand['restored']['sha256']
   assert cand['source']['trace']==cand['restored']['trace']
   assert cand['mounted'] and cand['ordinaryDraws']==1 and cand['view']==3 and cand['source']['sha256']!=cand['finish']['sha256']
   for arm in ('source','finish','restored'):
    assert cand[arm]['raster']==[W,Y,W,Y,1] and cand[arm]['format']==[8,8,8,8,24,4]
   assert 1<=cand['finish']['nativeCalls']-cand['source']['nativeCalls']<=14
   assert not errors
   receipt['failedRequests']=failed;receipt['complete']=True;save()
  except Exception as e:
   receipt['errors']=errors;receipt['failedRequests']=failed;receipt['failure']=str(e);receipt['terminal']=page.evaluate('window.islandAirKensingtonPilot?.state()??null');save()
   page.screenshot(path=str(O/'terminal.png'),timeout=15000)
   raise
print(json.dumps({'complete':True,'receipt':H((O/'receipt.json').read_bytes())}))
