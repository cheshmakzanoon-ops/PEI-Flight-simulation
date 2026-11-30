"""One prospective original-input player flight, matched Souris art only."""
import argparse,base64,functools,gzip,hashlib,http.server,json,threading
from pathlib import Path
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
for k in ('dist','out','chromium'):p.add_argument('--'+k,required=True,type=Path)
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=False)
h=lambda b:hashlib.sha256(b).hexdigest()
R={'scope':'Detached native appearance only of literal original q130331/72 Main Street face. No geometry, roof, recess physics, stair, or current condition claim.','errors':[],'frames':{},'transport':{}}
def save():(a.out/'receipt.json').write_text(json.dumps(R,indent=2)+'\n')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)))as server,sync_playwright()as pw:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
 with pw.chromium.launch(executable_path=str(a.chromium),args=flags)as b:
  route='souris-waterfront-pass';q=b.new_page(viewport={'width':1080,'height':700},device_scale_factor=1);served={}
  q.on('response',lambda v:served.setdefault(v.url.split('/',3)[-1],v))
  q.on('pageerror',lambda e:R['errors'].append(str(e)));q.on('console',lambda x:R['errors'].append(x.text)if x.type=='error'else None)
  try:
   q.goto(f'http://127.0.0.1:{server.server_port}/?departure={route}&diagnostics',wait_until='domcontentloaded')
   q.wait_for_function("""(s)=>{let x=window.__sourisCivicPaint,d=window.islandAirDiagnostics;
    return x?.stage==='held'||((x?.stage==='ready'||x?.stage==='asset-ready')&&d?.site===s&&d.camera==='Chase'&&d.mode==='dispatch'&&
     !d.buildingTiles?.loading&&!d.buildingTiles?.pending);}""",arg=route,timeout=160000)
   stage=q.evaluate("()=>{const x=window.__sourisCivicPaint;return [x.stage,x.why??null]}");R['dispatch']=stage;save()
   assert stage in (['ready',None],['asset-ready',None]),stage
   pins={
    'world/buildings/index.json':'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0',
    'world/buildings/tiles.pack':'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557',
    'art/souris-town-front.webp':'96ffd6946cec9c34da093c78b75af257c3579e4b5f593361e96de64075c36f25'}
   for k,v in pins.items():
    x=served[k];data=x.body();assert x.status==200 and h(data)==v,k
    R['transport'][k]={'sha256':v,'bytes':len(data)}
    if k.endswith('tiles.pack'):
     old=data[3127037:3127037+16254];assert h(old)=='a7ee1263f0c19b2b570f24cf1874c0e882b895d778ad63ab3939d8adcaca7d55'
     row=json.loads(gzip.decompress(old))['features'][72];assert h(json.dumps(row,separators=(',',':')).encode())=='4a8640174516455adddabd75df45ba8e9210719180287a31a3f2814991350df1'
   save();q.get_by_role('button',name='Begin flight',exact=True).click()
   for i in (520,534):
    q.wait_for_function("(i)=>!!window.__sourisCivicPaint?.frames[i]||window.__sourisCivicPaint?.stage==='held'",arg=i,timeout=360000)
    z=q.evaluate("""async(i)=>{
      const w=window.__sourisCivicPaint,g=window.__sourisFrontOptical;
      const f=g.frames[i],z=w.frames[i]??w.partial[i];
      if(!f||!z)return {errors:[w.why??'no stored raw frame'],paintSubmissions:w.paintSubmissions};
      const x=f.old;
      const promise=Object.entries({...f.arms,...z.arms});
      const [own,hash,raw]=await Promise.all([x.native,x.originalFrameHash,Promise.all(promise.map(async([k,b])=>[k,{...b,sha:await b.sha}]))]);
      return {old:{...x,native:own,originalFrameHash:hash},arms:Object.fromEntries(raw),ranges:f.ranges,hud:z.hud,closed:z.closed,paintSubmissions:w.paintSubmissions,errors:w.stage==='held'?[w.why]:[]};
    }""",i)
    R['paintSubmissions']=z.get('paintSubmissions',0)
    R['errors'].extend(z.get('errors',[]))
    if 'old' not in z:save();raise ValueError(z.get('errors'))
    old=z['old'];assert old['prior']['d']<i<=old['d']<i+8 and old['prior']['time']<old['f']['time'] and z['ranges']==[4890,4896]
    old['png']=old.pop('originalPNG');old['sha']=old.pop('originalFrameHash')
    R['frames'][str(i)]=z;save()
    for k,v in [('original',old),*z['arms'].items()]:
     dest=a.out/f'{i}-{k}.png';payload=base64.b64decode(v.pop('png').split(',',1)[1],validate=True);dest.write_bytes(payload)
     rr=np.array(Image.open(dest).convert('RGBA'));assert rr.shape==(700,1080,4)and h(rr[::-1].tobytes())==v['sha']
     v['file']=dest.name;v['pngSHA256']=h(payload)
    R['frames'][str(i)]=z;save()
    if z['errors']:raise ValueError(z['errors'])
    assert z['closed'] and set(z['arms'])=={'neutral','frontA','frontB','restore','paintNeutral','paint','paintRepeat','paintRestored'}
    print(i,old['d'],z['arms']['paint']['proof'],flush=True)
  finally:save()
