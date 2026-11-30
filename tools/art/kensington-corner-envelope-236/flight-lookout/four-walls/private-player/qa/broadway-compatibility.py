from pathlib import Path
import argparse,json,subprocess,sys
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('original',type=Path);p.add_argument('chrome',type=Path);p.add_argument('size');p.add_argument('--broadway',action='store_true');p.add_argument('--launcher',type=Path,required=True);q=p.parse_args();n=Path(__file__).parent
W,H=map(int,q.size.split('x')); w=subprocess.Popen([sys.executable,str(q.launcher.resolve()),str(q.original),'--no-browser']+(['--broadway']if q.broadway else[]),stdout=subprocess.PIPE,text=True)
try:
 u=w.stdout.readline().strip();print(u,flush=True)
 with sync_playwright()as s,s.chromium.launch(executable_path=str(q.chrome),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as c:
  page=c.new_page(viewport={'width':W,'height':H},device_scale_factor=1,service_workers='block')
  page.add_init_script("""(()=>{
   let count={stock:0,remain:0,port:0,lot:0};
   const g=WebGL2RenderingContext.prototype,da=g.drawArrays,de=g.drawElements;
   g.drawArrays=function(m,f,n){const x=Reflect.apply(da,this,arguments); if(m===4&&f===0&&this.canvas?.id==='world'){
     if(n===28686)count.stock++;
     else if(n===2796&&this.getAttribLocation(this.getParameter(this.CURRENT_PROGRAM),'ptJoineryChart')>=0)count.port++;
     else if(n===882&&this.getAttribLocation(this.getParameter(this.CURRENT_PROGRAM),'lotJoineryChart')>=0)count.lot++;
   }return x;};
   g.drawElements=function(m,n,t,o){const x=Reflect.apply(de,this,arguments);if(m===4&&n===28626&&t===5123&&o===0&&this.canvas?.id==='world')count.remain++;return x;};
   window.captured=()=>({...count});
  })()""")
  fail=[];page.on('pageerror',lambda e:(fail.append(str(e)),print(e,flush=True)))
  page.on('requestfailed',lambda r:print('request failure',r.url,r.failure,flush=True))
  page.route('**/*',lambda r:r.continue_()if r.request.url.startswith(u.split('?')[0])or r.request.url.startswith('blob:'+u.split('?')[0])else r.abort())
  assert page.goto(u,wait_until='domcontentloaded').status==200
  btn=page.locator('#kensington-preview-begin' if q.broadway else '#four-port-begin')
  btn.wait_for(state='visible',timeout=65000)
  btn.scroll_into_view_if_needed()
  v=btn.bounding_box();page.mouse.click(v['x']+v['width']/2,v['y']+v['height']/2)
  page.locator('#dispatch').wait_for(state='hidden',timeout=15000)
  page.wait_for_function("captured().lot>=5" if q.broadway else "captured().port>=6&&captured().remain>=6",timeout=35000)
  art=page.evaluate('captured()');print('preview painted',art,flush=True)
  page.keyboard.press('v');old=page.evaluate('captured()')
  page.wait_for_function("(x)=>captured().stock>=x+6",arg=old['stock'],timeout=25000)
  for camera in ['Cockpit','Wide chase','Scenery']:
   page.keyboard.press('v')
   page.wait_for_function("(x)=>document.querySelector('#view')?.textContent.includes(x)",arg=camera,timeout=10000)
  back=page.evaluate('captured()')
  page.wait_for_function("(x)=>captured().stock>=x+7",arg=back['stock'],timeout=25000)
  after=page.evaluate('captured()')
  assert old['port']==after['port'] and old['remain']==after['remain'] and old['lot']==after['lot'] and not fail
  print(json.dumps({'view':q.size,'broadway':q.broadway,'preview':art,'exit':old,'reentry':after,'complete':True}),flush=True)
finally:
 w.terminate();w.wait(timeout=7)
