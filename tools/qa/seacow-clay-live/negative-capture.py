#!/usr/bin/env python3
"""Truthful browser-level consent negatives for the exact locally served candidate.

Read-only, no source edits and no time/plane overrides. Does not launch without
--execute; native always takes the explicitly supplied project QA flock.
"""
from __future__ import annotations
import argparse
from dataclasses import dataclass, field
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urlsplit
import fcntl, hashlib, json, os, re, sys, time, traceback

ROUTE='seacow-head-coast'
OPT='seacowClayPreview=1'
LABEL='Seacow Head clay material preview ready.'
ALL=('default','duplicate','cold-trusted','warm-synthetic','view-cycle','atlas-reposition')
JS="""(() => {
 const historic={events:[], rows:[], applications:[], frame:0, previous:null};
 window.__seacowNegative=historic;
 const dom=()=>document.querySelector('#ui')?.dataset.mode??null;
 const clamp=s=>s&&{phase:s.phase,admitted:s.admitted,draws:s.draws};
 const game=d=>d&&{site:d.site,mode:d.mode,camera:d.camera,x:d.x,z:d.z,altitude:d.altitude,speed:d.speed};
 const scene=()=>game(window.islandAirDiagnostics??null);
 const sequence=new WeakMap(); let nextSequence=0;
 const seq=()=>{const d=window.islandAirDiagnostics;if(!d)return 0;
  if(!sequence.has(d))sequence.set(d,++nextSequence);return sequence.get(d);};
 const label=()=>{const p=document.querySelector('#local-scenery');return p&&!p.hidden?p.textContent.trim():null;};
 const read=()=>({dispatch:dom(),phase:clamp(window.islandAirSeacowClay??null),scene:scene(),label:label(),
   hud:[...document.querySelectorAll('#kt,#ft,#pwr')].map(e=>e.textContent.trim()),f:historic.frame,sourceSequence:seq()});
 historic.snapshot=read;
 window.addEventListener('click',e=>{
  const b=e.target?.closest?.('button');
  if(!['start','view','nav-map','fly-here','close','again','site-list'].includes(b?.id))return;
  historic.events.push({id:b.id,trusted:e.isTrusted,mode:dom(),label:label(),live:clamp(window.islandAirSeacowClay??null),
    scene:scene(),frame:historic.frame,sourceSequence:seq(),realMs:performance.now()});
 },true);
 // Observe legitimate app RAF, never change pace, inputs, matrices, source
 // responses (except the designated cold module grant) or game/clock state.
 // The public fixture diagnostic emits a fresh state object every app frame.
 let oldScene=null;
 const tick=()=>{
  const d=window.islandAirDiagnostics??null;
  if(d&&d!==oldScene){
   historic.frame++;oldScene=d;
   const p=read();p.stamp=performance.now();
   if(historic.rows.length<6000)historic.rows.push(p);
  }
  requestAnimationFrame(tick);
 };
 requestAnimationFrame(tick);
})()"""
def sha(b:bytes): return hashlib.sha256(b).hexdigest()
def need(x,msg):
 if not x:raise AssertionError(msg)
def identify(build:Path):
 matches=[]
 for p in (build/'assets').glob('controller-*.js'):
  b=p.read_bytes()
  if b'SeacowClayPreview' in b:
   matches.append((p,sha(b),len(b)))
 need(len(matches)==1,f'Expected one exact Seacow controller chunk, got {matches}')
 p,h,n=matches[0]
 return {'path':'/assets/'+p.name,'sha256':h,'bytes':n}
def atomic(p:Path,j):
 p.parent.mkdir(parents=True,exist_ok=True)
 with NamedTemporaryFile('w',dir=p.parent,prefix=p.name+'.',delete=False) as f:
  json.dump(j,f,indent=2,ensure_ascii=True);f.write('\n')
 os.replace(f.name,p)
def route_url(base:str,case:str):
 core=base+'/?departure='+ROUTE
 if case=='default':return core
 if case=='duplicate':return core+'&diagnostics&'+OPT+'&'+OPT
 return core+'&diagnostics&'+OPT
@dataclass
class Lane:
 p: object
 artifact:dict
 base:str
 case:str
 timeout:int
 records:dict=field(default_factory=lambda:{'requests':[],'responses':[],'pending':[],'scopeErrors':[],'external':[],'consoleErrors':[],'failures':[]})
 pending:list=field(default_factory=list)
 response_objects:list=field(default_factory=list)
 release:bool=False
 def on_route(self,rr):
  q=rr.request;u=urlsplit(q.url);s=urlsplit(self.base)
  if (u.scheme,u.hostname,u.port)!=(s.scheme,s.hostname,s.port):
   self.records['external'].append(q.url);rr.abort();return
  if u.path==self.artifact['path']:
   held=self.case=='cold-trusted' and not self.release
   self.records['requests'].append({'url':q.url,'held':held,'at':time.monotonic()})
   if held:
    self.pending.append(rr);self.records['pending'].append('intercepted before cold Begin')
    return
  rr.continue_()
 def finish_hold(self):
  need(len(self.pending)==1,'A single still-held exact controller request is required')
  self.release=True
  self.records['pending'].append('released only after observed trusted flight transition')
  self.pending.pop().continue_()
 def on_response(self,r):
  if urlsplit(r.url).path==self.artifact['path']:
   self.records['responses'].append({'url':r.url,'status':r.status,'at':time.monotonic()})
   self.response_objects.append(r)
 def on_error(self,e):self.records['scopeErrors'].append(str(e))
 def on_console(self,m):
  if m.type=='error':self.records['consoleErrors'].append(m.text)
 def on_failure(self,r):self.records['failures'].append({'url':r.url,'failure':r.failure})
 def snap(self): return self.p.evaluate('window.__seacowNegative.snapshot()')
 def events(self):return self.p.evaluate('window.__seacowNegative.events')
 def snapshots(self):return self.p.evaluate('window.__seacowNegative.rows')
 def until(self,expr,arg=None,timeout=None):
  self.p.wait_for_function(expr,arg=arg,polling=100,timeout=timeout or self.timeout)
 def press(self,name,trusted=True,mode=None):
  k=len(self.events())
  px=self.p.locator('#'+name)
  px.wait_for(state='visible',timeout=self.timeout)
  if trusted:
   # Real Playwright input via the Chromium protocol, not evaluate() or force.
   px.click(timeout=self.timeout)
  else: self.p.evaluate("id=>document.getElementById(id).click()",name)
  events=self.events()
  need(len(events)==k+1,('Unexpected click count',name,events[k:]))
  e=events[-1]
  need(e['id']==name and e['trusted'] is trusted and (mode is None or e['mode']==mode),
    ('Unexpected genuine/synthetic event evidence',e))
  return e
 def state_loaded(self):
  self.until("() => window.__seacowNegative?.snapshot().dispatch === 'dispatch'")
  self.p.locator('#start').wait_for(state='visible',timeout=self.timeout)
 def ready(self):
  self.until("""label=>{const s=window.__seacowNegative.snapshot();return s.dispatch==='dispatch'&&
    s.label===label&&s.phase?.phase==='ready'&&!s.phase.admitted&&s.phase.draws===0&&s.scene?.site==='seacow-head-coast';}""",LABEL)
  return self.snap()
 def wait_flight(self):
  self.until("()=>window.__seacowNegative.snapshot().dispatch==='flight'")
 def wait_writable_positive(self):
  self.until("""()=>{const s=window.__seacowNegative.snapshot();return s.dispatch==='flight'&&
   s.scene?.site==='seacow-head-coast'&&s.scene.camera==='Chase'&&s.phase?.admitted&&s.phase.draws>=1;}""")
  return self.snap()
 def travel(self,where:dict,metres:float):
  if not where or not all(isinstance(where.get(k),(int,float)) for k in ('x','z')):
   raise AssertionError(('No real stock flight coordinate anchor',where))
  self.until("""([a,m])=>{const q=window.__seacowNegative.snapshot().scene;return q?.mode==='flight'&&
    q.site==='seacow-head-coast'&&Number.isFinite(q.speed)&&q.speed>10&&Math.hypot(q.x-a.x,q.z-a.z)>=m;}""",
    [where,metres])
  s=self.snap();q=s['scene'];d=((q['x']-where['x'])**2+(q['z']-where['z'])**2)**.5
  return {'ordinaryMeasuredHorizontalTravelM':d,'requestedM':metres,'snapshot':s}
 def confirm_never(self,start:int):
  selected=[v for v in self.snapshots() if v['sourceSequence']>start and v['dispatch']=='flight' and v['scene'] and v['scene']['mode']=='flight']
  need(len(selected)>=2,('Need two observed actual game frames, not just DOM mode',len(selected)))
  bad=[v for v in selected if v['phase'] and (v['phase']['admitted'] or v['phase']['draws'])]
  need(not bad,('A source frame nevertheless used preview',bad[:4]))
  return {'observedFlightFrames':len(selected),'last':selected[-1]}
 def verify_assets(self,expect:bool):
  xs=self.records['requests'];ys=self.records['responses']
  need(len(xs)==int(expect),('Wrong count of exact optional controller JS fetch',xs))
  need(len(ys)==int(expect),('Wrong count of exact optional controller JS response',ys))
  for r,a in zip(self.response_objects,ys):
   raw=r.body()
   a['bodySha256']=sha(raw)
   need(a['status']==200 and a['bodySha256']==self.artifact['sha256'] and len(raw)==self.artifact['bytes'],
        ('Unexpected optional controller output bytes',a))
 def perform(self,metres):
  P=self.p;final={'case':self.case,'location':route_url(self.base,self.case),'pass':False,'steps':[]}
  def step(k,v):
   final['steps'].append({'gate':k,'observed':v})
  try:
   P.goto(final['location'],wait_until='domcontentloaded',timeout=self.timeout)
   self.state_loaded()
   expect=self.case not in ('default','duplicate')
   if self.case=='default':
    begin=self.press('start',True,'dispatch');step('ordinaryStartTrue',begin);self.wait_flight()
    self.until("""()=>{const s=window.__seacowNegative.snapshot();return s.hud.length===3&&
      Number(s.hud[0])>20&&Number(s.hud[1])>0&&s.phase===null;}""")
    a=self.snap()
    self.until("""([h])=>{const s=window.__seacowNegative.snapshot();return s.dispatch==='flight'&&
       Number(s.hud[0])>20&&s.hud[1]!==h&&s.phase===null;}""",[a['hud'][1]])
    step('actualStandardFlightVisibleHudChanged',[a,self.snap()])
   else:
    self.until("()=>window.__seacowNegative.snapshot().scene?.site==='seacow-head-coast'")
    if self.case=='duplicate':
     need(self.snap()['phase'] is None,'Duplicate raw address must not construct controller')
     begin=self.press('start',True,'dispatch');step('duplicateTrustedStart',begin);self.wait_flight()
     step('ordinaryFlightTravel',self.travel(begin['scene'],40.0))
     step('duplicateNoArm',self.confirm_never(begin['sourceSequence']))
    elif self.case=='cold-trusted':
     until=time.monotonic()+self.timeout/1000
     while not self.pending and time.monotonic()<until:P.wait_for_timeout(100)
     need(len(self.pending)==1 and len(self.records['responses'])==0,'Cold module was not demonstrably withheld')
     need(self.snap()['phase'] is None and self.snap()['label']!=LABEL,'Cold page unexpectedly had a ready agent')
     begin=self.press('start',True,'dispatch');step('coldTrustedActualClickWhileModulePending',begin);self.wait_flight()
     need(begin['label']!=LABEL and begin['live'] is None,'Begin was not cold')
     self.finish_hold()
     step('continuedNativeFlight',self.travel(begin['scene'],metres))
     step('arrivingAuthorityDidNotPromote',self.confirm_never(begin['sourceSequence']))
    elif self.case=='warm-synthetic':
     step('readyActuallyShown',self.ready())
     begin=self.press('start',False,'dispatch');step('untrustedStartClick',begin);self.wait_flight()
     need(begin['label']==LABEL and begin['live']['phase']=='ready','Not a well-formed warm synthetic negative')
     step('continuedNativeFlight',self.travel(begin['scene'],metres))
     step('neverAdmitted',self.confirm_never(begin['sourceSequence']))
    else:
     step('readyActuallyShown',self.ready())
     begin=self.press('start',True,'dispatch');step('trustedBegin',begin);self.wait_flight()
     active=self.wait_writable_positive();step('actualReceiverPreviouslySubmitted',active)
     if self.case=='view-cycle':
      r=self.press('view',True,'flight')
      self.until("()=>window.__seacowNegative.snapshot().scene?.camera==='Cockpit' && !window.islandAirSeacowClay?.admitted")
      self.press('view',True,'flight')
      self.until("()=>window.__seacowNegative.snapshot().scene?.camera==='Wide chase' && !window.islandAirSeacowClay?.admitted")
      self.press('view',True,'flight')
      self.until("()=>window.__seacowNegative.snapshot().scene?.camera==='Chase' && !window.islandAirSeacowClay?.admitted")
      after=self.snap();step('realCockpitWideChaseBackWithoutDispatch',[r,after])
      step('continuedNativeFlight',self.travel(after['scene'],160.0))
      step('noWithinFlightRearming',self.confirm_never(r['sourceSequence']))
     elif self.case=='atlas-reposition':
      atlas=self.press('nav-map',True,'flight')
      self.until("()=>window.__seacowNegative.snapshot().dispatch==='map' && !window.islandAirSeacowClay?.admitted")
      chosen=P.locator('#map-site')
      need(chosen.input_value()==str(P.locator('#site').input_value()),'Atlas did not default to current Seacow route')
      back=self.press('fly-here',True,'map');step('realAtlasFlyFromSameRouteWithoutDispatch',[atlas,back])
      self.wait_flight()
      self.until("""([a,k])=>{const s=window.__seacowNegative.snapshot(),q=s.scene; return s.sourceSequence>k&&
       q.mode==='flight'&&Math.hypot(q.x-a.x,q.z-a.z)<25&&!s.phase?.admitted;}""",[begin['scene'],back['sourceSequence']])
      step('localStockRepositionActuallyObserved',self.snap())
      step('newStockDepartureFlight',self.travel(begin['scene'],metres))
      step('noWithinFlightRearming',self.confirm_never(back['sourceSequence']))
   self.verify_assets(expect)
   need(not self.records['external'] and not self.records['scopeErrors'] and not self.records['consoleErrors'],
     ('Unexpected page/error/outside traffic',self.records))
   final['pass']=True
  except Exception as e:
   final['failure']=str(e)
   final['traceback']=traceback.format_exc()
  try: final['end']=self.snap();final['events']=self.events()
  except Exception as e: final['postReadError']=str(e)
  final['roleTraffic']=self.records
  return final

def main():
 a=argparse.ArgumentParser(description=__doc__)
 a.add_argument('--build',type=Path,required=True);a.add_argument('--base',default='http://127.0.0.1:4829')
 a.add_argument('--output',type=Path,default=Path('negative-receipt.json'));a.add_argument('--lock',type=Path)
 a.add_argument('--chrome',default=os.environ.get('PEI_CHROME','/usr/bin/chromium'))
 a.add_argument('--case',action='append',choices=ALL);a.add_argument('--execute',action='store_true')
 a.add_argument('--timeout-ms',type=int,default=250000)
 a.add_argument('--travel-m',type=float,default=530)
 args=a.parse_args();q=urlsplit(args.base)
 need(q.scheme=='http' and q.hostname=='127.0.0.1' and q.port and not (q.username or q.password or q.query or q.fragment or q.path not in ('','/')),
      'Only an explicitly local compiled QA server is allowed.')
 need(10000<=args.timeout_ms<=600000 and args.travel_m>=530,'Keep >=530m genuine flight motion for authorization negatives')
 art=identify(args.build);cases=args.case or ALL
 root={'scope':'Detached exact product-bundle consent negatives only, no visual/physics/performance release.',
  'method':'Real Chromium input; captured trusted state and actual app motion. Synthetic case calls native DOM click from JS. Cold case holds one attributed local application chunk until actual Begin. Duration is not fabricated: reported travel does not purport to measure exact simulation seconds.',
  'asset':art,'cases':[],'expectedCases':list(cases),'pass':False}
 if not args.execute: print(json.dumps(root,indent=2));return 0
 need(args.lock is not None and args.lock.is_file(),'Need exact existing project-wide QA mutex before any Chromium')
 from playwright.sync_api import sync_playwright
 with args.lock.open('rb') as f:
  fcntl.flock(f,fcntl.LOCK_EX)
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=args.chrome,
    args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
   try:
    for c in cases:
     con=browser.new_context(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
     try:
      page=con.new_page();page.set_default_timeout(args.timeout_ms)
      lane=Lane(page,art,args.base.rstrip('/'),c,args.timeout_ms)
      page.add_init_script(JS);page.route('**/*',lane.on_route)
      page.on('response',lane.on_response);page.on('pageerror',lane.on_error)
      page.on('console',lane.on_console);page.on('requestfailed',lane.on_failure)
      row=lane.perform(args.travel_m);root['cases'].append(row)
      atomic(args.output,root);print(c,row['pass'],row.get('failure',''),flush=True)
     finally:con.close()
   finally:browser.close()
  fcntl.flock(f,fcntl.LOCK_UN)
 root['pass']=len(root['cases'])==len(cases) and all(row['pass'] for row in root['cases'])
 atomic(args.output,root);return 0 if root['pass'] else 1
if __name__=='__main__':raise SystemExit(main())
