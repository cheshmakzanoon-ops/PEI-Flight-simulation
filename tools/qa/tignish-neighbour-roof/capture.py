"""Ordinary Begin flight and autonomous Chase advance; no external browser requests."""
import sys,time,re,json,hashlib,base64
from pathlib import Path
from io import BytesIO
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
f=Path(sys.argv[1]);url='http://127.0.0.1:'+sys.argv[2];out=f/'native';sha=lambda b:hashlib.sha256(b).hexdigest()
report={'errors':[],'cameras':[]};save=lambda :(out/'receipt.json').write_text(json.dumps(report,indent=1)+'\n');save()
site,prep,frame={
 'tignish':('tignish-rooftops','__tignishPrep','__tignishFrame'),
 'charlottetown':('charlottetown-north-roofs','__capitalPrep','__capitalFrame'),
}[sys.argv[4] if len(sys.argv)>4 else 'tignish']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[3],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']);p=b.new_page(viewport={'width':1120,'height':720},device_scale_factor=1,service_workers='block')
 def err(x):report['errors'].append(str(x));save();print('ERR',x,flush=True)
 p.on('pageerror',err);p.on('console',lambda m:err(m.text[:1300])if m.type=='error' else None)
 p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(err('outside '+r.request.url),r.abort()))
 p.goto(url+'/?departure='+site+'&diagnostics',wait_until='domcontentloaded')
 p.wait_for_function('s=>window.islandAirDiagnostics?.mode==="dispatch" && window.islandAirDiagnostics?.site===s',arg=site,timeout=220000)
 p.wait_for_function('k=>window[k]?.()===true',arg=prep,timeout=130000,polling=250)
 p.get_by_role('button',name='Begin flight',exact=True).click();p.wait_for_function('window.islandAirDiagnostics.mode==="flight"&&window.islandAirDiagnostics.camera==="Chase"',timeout=60000)
 first=None
 for i,distance in enumerate((0,65)):
  if first is not None:p.wait_for_function('([x,z,n])=>{const d=window.islandAirDiagnostics;return Math.hypot(d.x-x,d.z-z)>=n;}',arg=[*first,distance],timeout=180000,polling=200)
  rec=p.evaluate('k=>window[k]()',frame);pose=rec['pose'];first=first or[pose['x'],pose['z']]; imgs={};compact={};queues=[];alpha={}
  for name,fr in rec.pop('frames').items():
   raw=base64.b64decode(fr.pop('image').split(',',1)[1]);img=np.asarray(Image.open(BytesIO(raw)).convert('RGBA'));imgs[name]=img;fn=f'{i}-{name}.png';(out/fn).write_bytes(raw);q=fr.pop('queue');queues.append(q);fr['orderedQueueSHA']=sha(json.dumps(q,separators=(',',':')).encode());compact[name]={**fr,'png':fn,'RGBA':sha(img.tobytes())}
  assert all(q==queues[0] for q in queues);assert len({v['calls']for v in compact.values()})==1;assert all(len(v['actual'])==1 for v in compact.values())
  assert np.array_equal(imgs['ordinary'],imgs['restore'])
  diff=(imgs['stock']!=imgs['ordinary']).any(2);delta=np.abs(imgs['stock'].astype('i2')-imgs['ordinary'].astype('i2')).max(2)
  guard=(imgs['stock']!=imgs['stockMask']).any(2)|(imgs['ordinary']!=imgs['newMask']).any(2)
  gtem=max(0,compact['ordinary']['triangles']-compact['stock']['triangles']);assert gtem==(rec['newRange'][1]-rec['newRange'][0]-(rec['oldRange'][1]-rec['oldRange'][0]))//3
  yy,xx=np.where(diff);box=None if not len(xx)else [int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)]
  B=rec['plannedBounds'];y,x=np.indices(diff.shape);outsidePrism=diff&((x<np.floor(B[0][0])-2)|(y<np.floor(B[0][1])-2)|(x>np.ceil(B[1][0])+1)|(y>np.ceil(B[1][1])+1));score=dict(px=int(diff.sum()),gt2=int((delta>2).sum()),outsideMask=int(np.sum(diff&~guard)),outsideBox=int(outsidePrism.sum()),guard=int(guard.sum()),alpha=int((imgs['ordinary'][:,:,3]!=imgs['stock'][:,:,3]).sum()),bbox=box,actualAddedTriangles=gtem);rec.update(frames=compact,score=score);report['cameras'].append(rec);save();print(i,pose['t'],score,flush=True)
 b.close()
