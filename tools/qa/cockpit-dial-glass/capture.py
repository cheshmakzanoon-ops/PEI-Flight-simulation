from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFilter
import sys,json,re,base64,hashlib,numpy as np
root=Path(sys.argv[1]);f=root/'cockpit-pair.json';origin=sys.argv[3]
r={'status':'INCOMPLETE','errors':[],'external':[],'scope':'Native real current camera, same-frame instrument glass-only toggle. No control or geometry change between arms.' ,'frames':[]}
def save():f.write_text(json.dumps(r,indent=2)+'\n')
save()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 try:
  g=b.new_page(viewport={'width':1200,'height':760},device_scale_factor=1)
  g.route(re.compile(r'^(?!'+re.escape(origin)+r'/)https?://'),lambda z:(r['external'].append(z.request.url),z.abort()))
  g.on('pageerror',lambda e:r['errors'].append(str(e)))
  g.on('console',lambda m:r['errors'].append(m.text) if m.type=='error' else None)
  g.goto(origin+'/?departure=wood-islands-harbour&diagnostics',wait_until='domcontentloaded')
  g.get_by_role('button',name='Begin flight',exact=True).click(timeout=90000)
  g.wait_for_function("window.islandAirDiagnostics?.mode==='flight'",timeout=90000)
  g.keyboard.press('v')
  def capture(number,requested=1):
   g.evaluate("()=>{window.qaDialResult=undefined;window.qaDialCapture=true;}")
   g.wait_for_function("v=>window.qaDialResult?.view===v",arg=requested,timeout=60000)
   z=g.evaluate("window.qaDialResult")
   keys=['off','on','restore','final']+(['bezelLow','bezelHigh'] if requested==1 else [])
   for nm in keys:
    d=base64.b64decode(z[nm].pop('image').split(',',1)[1])
    z[nm]['sha256']=hashlib.sha256(d).hexdigest()
    (root/f'{number}-{nm}.png').write_bytes(d)
   assert z['off']['sha256']==z['restore']['sha256']==z['final']['sha256'],z
   if requested!=1:
    assert z['on']==z['off'],(requested,z)
    r['exterior']={'view':requested,'old':z['off'],'withGlassVisibleInHiddenCockpit':z['on'],'exact':True}
    save();return
   assert z['on']['calls']==z['off']['calls']+1 and z['on']['triangles']==z['off']['triangles']+384,z
   aa,bb=(np.asarray(Image.open(root/f'{number}-{nm}.png').convert('RGBA')).astype(np.int16)for nm in ('off','on'))
   plane=Image.new('1',(1200,760));painter=ImageDraw.Draw(plane)
   for ring in z['rings']:painter.polygon([tuple(v)for v in ring],fill=1)
   px=np.asarray(plane.convert('L').filter(ImageFilter.MaxFilter(7)))>0
   ep=np.abs(bb-aa);delta=np.max(ep[:,:,:3],axis=2)
   lo,hi=(np.asarray(Image.open(root/f'{number}-{rn}.png').convert('RGBA'))for rn in ('bezelLow','bezelHigh'))
   rim=np.any(lo[:,:,:3]!=hi[:,:,:3],axis=2)
   assert int(rim.sum())>300
   z['visibleStockRimPixels']=int(rim.sum())
   z['rgbChangesAtOldRimPixels']=int(((delta>0)&rim).sum())
   fully=np.min(hi[:,:,:3].astype(np.int16)-lo[:,:,:3].astype(np.int16),axis=2)>=250
   z['fullyMarkedRimPixels']=int(fully.sum())
   z['rgbChangesAtFullyMarkedRimPixels']=int(((delta>0)&fully).sum())
   assert z['fullyMarkedRimPixels']>300
   assert z['rgbChangesAtFullyMarkedRimPixels']==0
   out=int(((delta>0)&~px).sum());alpha=int((ep[:,:,3]!=0).sum())
   assert alpha==0 and out==0 and (delta>0).sum()>100,(number,alpha,out,int((delta>0).sum()))
   bt=(aa[:,:,:3].mean(axis=2)>155)&px
   z['byDial']=[]
   for ring in z['rings']:
    a=Image.new('1',(1200,760));ImageDraw.Draw(a).polygon([tuple(v)for v in ring],fill=1)
    inner=np.asarray(a)
    row={'rgbPixels':int(((delta>0)&inner).sum()),'brightDetailPixels':int((bt&inner).sum())}
    assert row['rgbPixels']>=20 and row['brightDetailPixels']>=3,(number,row)
    z['byDial'].append(row)
   z['observedOriginalBrightDetail']=int(bt.sum())
   v=bb[:,:,:3].mean(axis=2)
   z['retainedAbove90PercentOfOriginalBrightness']=int((bt&(v>=.9*aa[:,:,:3].mean(axis=2))).sum())
   z['difference']={'rgbPixels':int((delta>0).sum()),'outside':out,'alpha':alpha,'maxRGBCode':int(delta.max())}
   assert z['retainedAbove90PercentOfOriginalBrightness']==z['observedOriginalBrightDetail']
   r['frames'].append(z);save()
  capture(0)
  g.keyboard.down('ArrowRight');g.wait_for_timeout(4200);g.keyboard.up('ArrowRight')
  capture(1)
  g.keyboard.press('v')
  capture('wide-chase',2)
  assert abs(r['frames'][1]['camera']-r['frames'][0]['camera'])>.01
  assert not r['errors'] and not r['external']
  r['status']='PASS mounted cockpit glazing only'
 except BaseException as e:r['status']='HOLD '+repr(e);raise
 finally:save();b.close()
