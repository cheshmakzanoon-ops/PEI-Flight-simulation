"""Signed East Point studio artwork only; no live simulator or geometry insertion."""
import argparse,base64,hashlib,json,re,struct,threading
from pathlib import Path
from urllib.parse import urlsplit
import numpy as np
from closed_origin import load,Origin
from geometry_mask import F64,sheet
from finish_boundary import GLB,compare as exact_geometry
HERE=Path(__file__).resolve().parent
TOKEN=HERE/'STUDIO-REVIEW-ONCE.json';OUT=HERE/'native'
W,H=1200,760;PART=196608
VIEWS=('corner','main','return');ARMS=('base','patch','repeat','restore')
MODELS={'model/east-193-v1.glb':'13482211c9d56637b438b6f37e3323ccc261fddb2acd6f65fbd9f23e39f6cfcd',
 'model/east-193-v3.glb':'14187e8b012d27482c11714f4d9b7fccd866e1de25528010a8eeb1b4ae1fa89a'}
def sha(b):return hashlib.sha256(b).hexdigest()
def need(x,r):
 if not x:raise RuntimeError(r)
def prepare():
 pins={n:sha((HERE/n).read_bytes())for n in ('SOURCE.sha256','BUILD.sha256')}
 for line in (HERE/'SOURCE.sha256').read_text().splitlines():
  h,k=line.split('  ',1);p=HERE/k;need(p.resolve().is_relative_to(HERE)and sha(p.read_bytes())==h,'wrong signed source')
 files=load(HERE,pins['BUILD.sha256'])
 features=set(files)-set(MODELS)-{'index.html'}
 need(len(features)==1 and re.fullmatch(r'assets/index-[a-zA-Z0-9_-]+[.]js',next(iter(features))),'wrong strict studio static closure')
 original=HERE/'dist/model/east-193-v1.glb'; finish=HERE/'dist/model/east-193-v3.glb'
 need(exact_geometry(GLB(original),GLB(finish))['artistRoleMaterialChanged'],'not a changed opaque finish')
 triangles=[]
 for f,h in MODELS.items():
  m=files[f].content;need(sha(m)==h,'wrong Q801 GLB')
  magic,version,whole,jlen,jtype=struct.unpack_from('<5I',m);d=json.loads(m[20:20+jlen])
  need((magic,version,whole,jtype)==(0x46546c67,2,len(m),0x4e4f534a)and not (d.keys()&{'skins','animations'}),'bad glTF topology')
  dat=m[28+jlen:]
  for mesh in d['meshes'][1:2]:
   for p in mesh['primitives']:
    a=d['accessors'][p['attributes']['POSITION']];v=d['bufferViews'][a['bufferView']]
    need(a['componentType']==5126 and a['type']=='VEC3'and 'indices'not in p and v.get('byteStride',12)==12,'original P not typed F32 triangle list')
    t=np.frombuffer(dat,'<f4',count=3*a['count'],offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3,3).astype(float)
    need(np.isfinite(t).all(),'nonphysical P')
    triangles.append(t)
 return dict(**pins,models=MODELS,shots=VIEWS,arms=ARMS,raster=[W,H,4]),files,np.concatenate(triangles)
def run(chrome,pins,files,pos):
 need(sha(chrome.read_bytes())=='ed65d54a43663fa60ed8a277329fe73f307c31dd5b5db8dcfe91fda4274cf963','wrong exact physical Chromium')
 # Round-trip frozen tuple values to match JSON token structure.
 pins=json.loads(json.dumps(pins));token=json.loads(TOKEN.read_bytes())
 need(re.fullmatch('[a-f0-9]{64}',token.get('review',''))and token==dict(fixture=pins,review=token['review'])and not OUT.exists(),'exact separately reviewed one-shot scope required')
 from playwright.sync_api import sync_playwright
 from PIL import Image
 OUT.mkdir();(OUT/'CONSUMED.json').write_bytes(TOKEN.read_bytes())
 r=dict(scope='static East Point V1/V3 wall material, exact original geometry; never live scenery',pins=pins,state='started',errors=[],transport=[],cuts={})
 def save():
  p=OUT/'receipt.next';p.write_text(json.dumps(r,indent=2,allow_nan=False)+'\n');p.replace(OUT/'receipt.json')
 save()
 try:
  with Origin(files)as o,sync_playwright()as pw:
   threading.Thread(target=o.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{o.server_port}/'
   with pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--disable-background-networking','--no-proxy-server'])as browser:
    c=browser.new_context(viewport=dict(width=W,height=H),device_scale_factor=1,service_workers='block');c.route(re.compile(r'^(?!(?:'+re.escape(url)+r'|blob:'+re.escape(url.rstrip('/'))+r'/[a-f0-9-]{36}$)).*'),lambda req:req.abort())
    page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('requestfailed',lambda q:r['transport'].append([urlsplit(q.url).path,q.failure]))
    response=page.goto(url,wait_until='domcontentloaded',timeout=35000);need(response and response.status==200,'bad loopback exact startup')
    check=page.wait_for_function("""()=>{const o=window.eastInsetStudio?.readiness();return o&&['hold','ready'].includes(o.state)?structuredClone(o):false}""",timeout=45000)
    status=check.json_value();check.dispose();need(status['state']=='ready'and status['version']=='187','bad signed compiled studio bootstrap '+str(status))
    for v in VIEWS:
     scene={'frames':{}};r['cuts'][v]=scene;bufs={}
     for phase in ARMS:
      j=page.evaluate('([v,f])=>window.eastInsetStudio.frame(v,f)',[v,phase]);scene['frames'][phase]=j;save()
      base=scene['frames']['base'];patch=phase in ('patch','repeat')
      need(not j.get('hold') and not r['transport']and not r['errors']and (j['id'],j['arm'])==(v,phase) and
       (j['calls'],j['triangles'])==(3,232) and j['P']==base['P']and j['V']==base['V'],'bad actual role or projection')
      parts=[]
      for o0 in range(0,W*H*4,PART):
       x=base64.b64decode(page.evaluate('off=>window.eastInsetStudio.read(off)',o0),validate=True)
       need(len(x)==min(PART,W*H*4-o0),'truncated native framebuffer')
       parts.append(x)
      b=b''.join(parts);need(sha(b)==j['rgbaSHA'],'native exact readback drift');bufs[phase]=b
      png=OUT/f'{v}-{phase}.png';Image.frombytes('RGBA',(W,H),b).save(png)
      need(Image.open(png).tobytes()==b,'PNG decode differs')
      j['pngSHA']=sha(png.read_bytes());save()
     a,b,rep,ret=(bufs[k]for k in ARMS);need(a==ret and b==rep,'native repeat or original restore drift')
     A,B=[np.frombuffer(x,np.uint8).reshape(H,W,4)for x in (a,b)]
     support=np.zeros((H,W),bool);sheet(support,pos,F64(base['P']),F64(base['V']),np.eye(4))
     diff=np.abs(A[:,:,:3].astype(np.int16)-B[:,:,:3].astype(np.int16)).max(axis=2)
     need((A[:,:,3]==255).all()and (B[:,:,3]==255).all()and not np.any(diff[~support])and (diff>=4).sum()>=2500,'exterior/alpha or small work change')
     scene['difference']=dict(tones=[int((diff>=x).sum())for x in (1,4,10)],exterior=0,support=int(support.sum()),repeatRestoreExact=True);save()
    need(page.evaluate("()=>window.eastInsetStudio.readiness().state")=='done'and not r['errors']and not r['transport'],'invalid terminal')
  r['state']='passed-static-model-inspection';save()
 except Exception as e:
  r['state']='hold';r['error']=str(e);save();raise
def main():
 p=argparse.ArgumentParser();p.add_argument('--chromium',type=Path);a=p.parse_args();fixture=prepare()
 if a.chromium:run(a.chromium,*fixture)
 else:print(json.dumps(dict(fixture=fixture[0],browserLaunched=False)))
if __name__=='__main__':main()
