"""Actual normal Dispatch paths. One scenario per fresh browser; never add a QA URL key."""
from pathlib import Path
from playwright.sync_api import sync_playwright, Error
from hashlib import sha256
import re,json,time,sys,os,shutil
url,case,out=sys.argv[1:4];out=Path(out);out.mkdir(exist_ok=True);j={'case':case,'events':[],'errors':[],'passed':False};dest=out/'receipt.json'
def save():dest.write_text(json.dumps(j,indent=1)+'\n')
with sync_playwright()as w:
 b=w.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 p=b.new_page(viewport={'width':1080,'height':640},device_scale_factor=1,service_workers='block');p.set_default_timeout(75000)
 p.on('pageerror',lambda e:j['errors'].append(str(e)))
 p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda q:(j['errors'].append('Unexpected external request'),q.abort()))
 # Known original asset is deliberately withheld only for two declared authority tests.
 pending=[];pack=[];delay=[case=='dispatch'];index=0
 def packet(q):
  pack.append(q.request.url.split('/')[-1])
  if delay[0]:pending.append(q)
  else:q.continue_()
 p.route(re.compile(r'/assets/farm-v2\.bin-.*\.gz'),packet)
 def now():return p.evaluate('window.__kc.state()')
 def wait(expr):p.wait_for_function('!!window.__kc&&('+expr+')',polling=75)
 def note(name):
  a=now();j['events'].append({'name':name,'packRequests':len(pack),'state':a});save();print(name,a['phase'],a['grant'],a['time'],len(pack),flush=True);return a
 def permit():wait('window.__kc.state().grant');a=now();assert a['mode']=='dispatch' and a['phase']=='ready' and not a['cohort'] and 'contact' in a['label'].lower();return a
 def packetWait():
  until=time.time()+60
  while not pending and time.time()<until:p.wait_for_timeout(60)
  assert pending,'did not observe the actual requested archive'
 def release():
  while pending:
   q=pending.pop(0)
   try:q.continue_()
   except Error as e:j.setdefault('requestControl',[]).append('canceled after stock choice' if 'already' in str(e).lower() or 'not found' in str(e).lower() or 'interception' in str(e).lower() else str(e))
 def stock():
  wait('window.__kc.state().time>=.3');a=now();assert a['status']=='flying' and not a['cohort'] and not a['measured'] and not a['held'] and not a['grant'];return a
 def chooseAgain():
  p.locator('#nav-pause').click();wait('window.__kc.state().mode==="paused"');p.locator('#site-list').click();wait('window.__kc.state().mode==="dispatch"');a=now();assert a['time']==0 and not a['cohort'] and not a['grant']
 try:
  route='?departure=kings-fields'
  if case=='stripped':route+='&woodIslandsDryGrade=1'
  elif case=='explicit':route+='&stockKingsFieldShoulder'
  elif case=='other':route='?departure=east-light'
  p.goto(url+'/'+route,wait_until='domcontentloaded');wait('window.__kc.state().mode==="dispatch"');start=note('initial')
  if case=='dispatch':
   packetWait();held=note('actual source held');assert not held['grant'] and held['phase']=='pending'
   p.locator('#start').click();wait('window.__kc.state().mode==="flight"');delay[0]=False;release();stock();late=note('trusted cold Begin still stock after delayed source');assert late['phase']=='stock'
   chooseAgain();assert now()['x']==start['x'] and now()['z']==start['z'];permit();first=note('new epoch warm after actual same-route Dispatch reentry')
   p.locator('#nav-help').click();wait('window.__kc.state().mode==="help"');h=note('Help revoked warm grant');assert h['phase']=='cold' and not h['cohort'] and not h['grant']
   p.locator('#close').click();permit();h=note('Help closed and freshly reauthorized');assert h['time']==0 and len(pack)>=3
   p.evaluate("document.querySelector('#start').click()");stock();x=note('synthetic Begin with a ready label remains stock');assert x['phase']=='stock'
   delay[0]=True;chooseAgain();packetWait();n=len(pack);p.locator('#nav-map').click();wait('window.__kc.state().mode==="map"');x=note('Map cancels pending source');assert x['phase']=='cold' and not x['grant']
   release();p.locator('#close').click();packetWait();x=note('reentry waits for replacement source');assert len(pack)>n and not x['grant']
   delay[0]=False;release();permit();note('map return, own new source ready')
   v=p.locator('#site').input_value();options=p.locator('#site option').evaluate_all('(o)=>o.map(v=>v.value)');other=next(x for x in options if x!=v)
   p.locator('#site').select_option(other);wait('window.__kc.state().site!=="kings-fields"');x=note('changed route revokes old permission');assert not x['grant'] and not x['cohort'] and x['phase']=='cold'
   p.locator('#site').select_option(v);permit();note('selected Kings again, newly authorized')
  else:
   if case not in ['other','explicit','stripped']:raise ValueError('unsupported test case')
   if case!='other':assert not start['allowed']
   assert not start['grant'] and not start['cohort'] and not pack
   p.locator('#start').click();stock();x=note('stable original after trusted nonqualifying launch');assert not pack and x['phase']=='none'
  assert not j['errors'];j['requestNames']=pack;j['passed']=True;save();print('PASS',case,flush=True)
 except BaseException as e:
  j['errors'].append(str(e));save()
  try:note('final state at rejected test')
  except:pass
  raise
 finally:b.close()
