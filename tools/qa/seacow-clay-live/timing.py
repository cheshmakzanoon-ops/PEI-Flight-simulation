"""One exploratory lower-level software timing run. Never restores captured poses."""
from playwright.sync_api import sync_playwright
import json, sys, os, re
from pathlib import Path
from statistics import median,quantiles
p=Path('timing-result.json')
report={'scope':'Software GPU queue only. Exact live opt-in path. No desktop FPS claim.', 'status':'incomplete'}
def save():p.write_text(json.dumps(report,indent=2)+'\n')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['PEI_CHROME'],args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 pg=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block')
 base='http://127.0.0.1:'+sys.argv[1]
 pg.route(re.compile(r'^(?!'+re.escape(base)+r'/)https?://'),lambda route:route.abort())
 err=[]; pg.on('pageerror',lambda x:err.append(str(x)))
 pg.set_default_timeout(220000)
 try:
  pg.goto(base+'/?departure=seacow-head-coast&seacowClayPreview=1&diagnostics',wait_until='domcontentloaded')
  pg.wait_for_function('window.islandAirSeacowClay?.phase==="ready"',polling=400)
  pg.get_by_role('button',name='Begin flight',exact=True).click()
  print('Trusted Begin issued; collecting two true flight stages',flush=True)
  pg.wait_for_function('window.__scLiveQA?.length===2',polling=500,timeout=360000)
  pg.wait_for_function('window.__scGpuTimers().every(q=>q.status!=="pending")',polling=500,timeout=45000)
  raw=pg.evaluate('__scGpuTimers()'); poses=pg.evaluate('__scLiveQA')
  report.update({'raw':raw,'poses':poses,'errors':err})
  assert not err and len(raw)==len(poses)==2
  assert all(r['status']=='software-queue-results' and len(r['ms'])==12 and r['extension'] for r in raw)
  assert len({r['renderer'] for r in raw})==1 and 'SwiftShader' in raw[0]['renderer']
  pairs=[q for rr in raw for q in rr['ms']]
  assert all(x>0 and y>0 and x<20000 and y<20000 for x,y in pairs)
  d=[y-x for x,y in pairs]
  report['pairedMs']={'count':len(pairs),'oldMedian':median(x for x,_ in pairs),'newMedian':median(y for _,y in pairs),
   'deltaMedian':median(d),'deltaP90':quantiles(d,n=10,method='inclusive')[8],'renderer':raw[0]['renderer']}
  report['status']='measured software queue latency only'
 except BaseException as e:
  report['detail']=str(e)
  raise
 finally:save();b.close()
print(json.dumps(report['pairedMs'],indent=2))
