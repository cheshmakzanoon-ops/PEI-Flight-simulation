"""Two genuine unsteered ordinary Seacow Head Chase stock frames and post-sort native owner coding. No authored bank shader."""
from playwright.sync_api import sync_playwright
import numpy as np,time,re,base64,hashlib,json,sys,os,shutil,traceback
from pathlib import Path
from PIL import Image
from io import BytesIO
D=Path(sys.argv[1]);url='http://127.0.0.1:'+sys.argv[2];D.mkdir(exist_ok=True);sha=lambda data:hashlib.sha256(data).hexdigest()
R={'scope':'Detached V4 analytically filtered and lighter natural clay, paired with V3 of the same frame. Two actual Standard native moving Chase views, all original surface/plane positions and unchanged scenery owners. No runtime promotion.', 'departure':'/?departure=seacow-head-coast','frames':[],'errors':[],'pass':False}
def save(): (D/'receipt.json').write_text(json.dumps(R,indent=1)+'\n')
def png(x,n,ix):
 data=base64.b64decode(x.split(',',1)[1]); arr=np.asarray(Image.open(BytesIO(data)).convert('RGBA'))
 result={'nativePngSha256':sha(data),'rgba':sha(arr.tobytes())}
 old=D/f'{ix}-real.png'
 if n in ('real','art-fit'):
  dest=D/f'{ix}-{n}.png';dest.write_bytes(data);result['file']=dest.name
 else:
  baseline=np.asarray(Image.open(old).convert('RGBA'));raw=arr.reshape(-1,4)
  difference=np.flatnonzero(np.any(raw!=baseline.reshape(-1,4),axis=1)).astype('<u4')
  dest=D/f'{ix}-{n}.npz'
  np.savez_compressed(dest,index=difference,replace=raw[difference])
  result.update({'deltaFile':dest.name,'deltaSHA256':sha(dest.read_bytes()),'relativeTo':old.name})
  assert np.array_equal(recover(old,dest),arr)
 return arr,result

def recover(baseline,patch):
 original=np.array(Image.open(baseline).convert('RGBA'),copy=True)
 with np.load(patch,allow_pickle=False) as data:original.reshape(-1,4)[data['index']]=data['replace']
 return original

def take(i,q):
 imgs={};imgs['real'],q['real']=png(q['real'],'real',i)
 dense=q.pop('dense');art=q.pop('art'); stockArt=np.asarray(Image.open(BytesIO(base64.b64decode(art.pop('ordinary').split(',',1)[1]))).convert('RGBA'));
 for n,r in q['frames'].items():
  im,h=png(r.pop('png'),n,i);imgs[n]=im;r.update(h)
 real=imgs['real'];s={};counts=[]
 auth={}
 for n,r in art['images'].items():
  arr,pair=png(r.pop('png'),'art-'+n,i)
  auth[n]=arr
  r.update(pair)
 queue={tuple(o.pop('invocations')) for o in art['images'].values()}
 original_dense=np.asarray(Image.open(BytesIO(base64.b64decode(dense.pop('ordinary').split(',',1)[1]))).convert('RGBA'))
 V={}
 for n,r in dense['images'].items():
  im,digest=png(r.pop('png'),'v3-'+n,i);V[n]=im;r.update(digest)
 q1={tuple(o.pop('invocations')) for o in dense['images'].values()}
 V1queue= len(q1)==1 and q1==queue
 assert art['poses']==dense['poses'] and V1queue
 assert np.array_equal(original_dense,real) and np.array_equal(V['old'],real) and np.array_equal(V['restore'],real)
 assert all(np.array_equal(V[k][:,:,3],real[:,:,3]) for k in V)
 assert dense['gl']==0 and np.array_equal(V['maskA'],auth['maskA']) and np.array_equal(V['maskB'],auth['maskB'])
 q['sameFrameSparseV3']={'sameUndilatedPaletteAAndB':True,'sameNativeQueue':V1queue,'resolved':dense['images']}

 mask=(auth['maskA'][:,:,:3]!=auth['maskB'][:,:,:3]).any(2)
 delta=np.max(np.abs(auth['fit'][:,:,:3].astype('i2')-real[:,:,:3].astype('i2')),axis=2)
 colorDelta=real[:,:,:3].astype('i2')-auth['fit'][:,:,:3].astype('i2')
 selected=(delta>2)&mask
 medianLumaLoss=float(np.median(colorDelta[selected]@np.array([.2126,.7152,.0722]))) if selected.any() else None
 q['art']={'actualOwnerChainLength':art['oldChainLength'],'comparisons':art['images'],'glError':art['gl'],
   'artMarkerPixels':int(mask.sum()),'medianLumaLoss':medianLumaLoss, 'rgbAny':int((delta>0).sum()),'rgbOver2':int((delta>2).sum()),'rgbOver6':int((delta>6).sum()),
   'rgbAnyOutsideUndilatedExactMarker':int(((delta>0)&~mask).sum()),'alphaDifferences':sum(int((a[:,:,3]!=real[:,:,3]).sum())for a in auth.values()),
   'stockAndRestoreExactlyOrdinary':all(np.array_equal(x,real)for x in [stockArt,auth['old'],auth['restore']]),
   'v4VsSparseV3rgbMax':int(np.abs(auth['fit'].astype('i2')-V['fit'].astype('i2')).max()),
   'v4VsSparseV3rgbOver2':int((np.max(np.abs(auth['fit'][:,:,:3].astype('i2')-V['fit'][:,:,:3].astype('i2')),axis=2)>2).sum()),
   'nativeWholeQueueExact':len(queue)==1 and all(a['count']==1 and a['calls']==q['cost']['calls'] and a['tris']==q['cost']['tri'] for a in art['images'].values())}
 # Older stock marker codes from the same *actual* 1200×760 pose.
 A,B=imgs['A'],imgs['B']
 fully=(A[:,:,1]==255)&(A[:,:,2]==0)&(B[:,:,1]==0)&(B[:,:,2]==255)&(A[:,:,0]==B[:,:,0])
 oldWet=np.zeros(fully.shape,bool)
 for k in range(7):oldWet|=fully&(np.abs(A[:,:,0].astype('i2')-round(255*(k+9)/16))<=1)
 N,M=imgs['NA'],imgs['NB']
 adjacent=(N[:,:,1]==255)&(N[:,:,2]==0)&(M[:,:,1]==0)&(M[:,:,2]==255)&(N[:,:,0]==M[:,:,0])
 q['art'].update({'oldFullyWetOrMarginPixels':int(oldWet.sum()),'oldWetOrMarginChanged':int(((delta>0)&oldWet).sum()),
  'oldFullyNeighbourPixels':int(adjacent.sum()),'oldFullyNeighbourChanged':int(((delta>0)&adjacent).sum())})
 for a,b,title in [('A','B','selected'),('NA','NB','neighbours')]:
  aa,bb=imgs[a],imgs[b];m=(aa[:,:,:3]!=bb[:,:,:3]).any(2);d=(aa[:,:,1]==255)&(aa[:,:,2]==0)&(bb[:,:,1]==0)&(bb[:,:,2]==255)&(aa[:,:,0]==bb[:,:,0]);count=7 if title=='selected' else len(q['negatives']);n=16 if title=='selected' else 8
  col=aa[:,:,0].astype(int);r=[int((d&(np.abs(col-round(255*(k+1)/n))<=1)).sum()) for k in range(count)]
  wet=[int((d&(np.abs(col-round(255*(k+9)/n))<=1)).sum())for k in range(count)]if title=='selected'else[]
  s[title]={'sign':int(m.sum()),'fullyCodedDryOrNeighbor':r,'retainedWetOrEndMargin':wet,'outsideSign':int(((real!=aa).any(2)&~m).sum()+((real!=bb).any(2)&~m).sum())}
  counts.append(m)
 s['alpha']=sum(int((im[:,:,3]!=real[:,:,3]).sum())for im in imgs.values());s['exactOrdinaryRestore']=np.array_equal(real,imgs['old'])and np.array_equal(real,imgs['restore'])
 s['jointMSAASignPixels']=int((counts[0]&counts[1]).sum());s['allQueuesExact']=all(v['sameQueue']and v['sameNamed']and v['nTarget']==1 and v['calls']==q['cost']['calls']and v['tri']==q['cost']['tri']for v in q['frames'].values());q['scores']=s
 R['frames'].append(q);save();print('NATIVE',i,q['pose']['t'],q['submitted'],s,flush=True)
 # Both end-neighbours are reported even when one lies outside the field of view; it is never a positive subject substitute.
 assert s['alpha']==0 and s['exactOrdinaryRestore'] and s['allQueuesExact'] and all(x['outsideSign']==0 for x in [s['selected'],s['neighbours']]) and s['selected']['sign']>=500 and all(n>=3 for n in s['selected']['fullyCodedDryOrNeighbor']) and s['neighbours']['sign']>0
 k=q['art']
 assert k['glError']==0 and k['stockAndRestoreExactlyOrdinary'] and k['nativeWholeQueueExact'] and k['alphaDifferences']==0,k
 assert k['artMarkerPixels']>=1200 and k['rgbOver2']>=600 and k['rgbOver6']>=175,k
 assert k['medianLumaLoss'] is not None
 assert k['rgbAnyOutsideUndilatedExactMarker']==k['oldWetOrMarginChanged']==k['oldFullyNeighbourChanged']==0,k
 assert q['glError']==0 and q['textureStable'] and q['pose']['detail']==1 and q['pose']['status']=='flying' and q['pose']['tower'] and any(k.startswith('tower: ') for k in q['submitted'])
with sync_playwright()as pw:
 br=pw.chromium.launch(executable_path=os.getenv('PEI_CHROME')or shutil.which('chromium')or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disk-cache-size=4194304'])
 p=br.new_page(viewport={'width':1200,'height':760},device_scale_factor=1,service_workers='block');p.set_default_timeout(180000)
 def err(x):R['errors'].append(str(x));save();print('ERROR',str(x)[:1200],flush=True)
 p.on('pageerror',err);p.on('console',lambda m:err(m.text)if m.type=='error'else None);p.route(re.compile(r'^(?!'+re.escape(url)+r'/)https?://'),lambda r:(err('foreign '+r.request.url),r.abort()))
 try:
  p.goto(url+R['departure'],wait_until='domcontentloaded')
  p.wait_for_function('window.__scState && (__scState().errors.length || (__scState().mode==="dispatch" && __scState().registered && __scState().artReady && __scState().detail===1&&__scState().detailClock>=.8&&__scState().lod===112))')
  R['start']=p.evaluate('__scState()');R['pins']=p.evaluate('__scPins');save();print('READY',R['start'],R['pins'],flush=True);assert not R['start']['errors'] and not R['errors'];p.get_by_role('button',name='Begin flight',exact=True).click()
  for i in [0,1]:
   for j in range(900):
    st=p.evaluate('({t:__scState().t,mode:__scState().mode,registered:__scState().registered,flight:__scState().status,frames:__scState().captures,tower:__scState().tower,errors:__scState().errors})')
    if j%20==0:print('t',st,flush=True)
    assert not st['errors'] and not R['errors'] and st['mode']=='flight',str(st)
    if st['frames']>i:break
    time.sleep(.6)
   assert st['frames']>i
   take(i,p.evaluate('i=>__scTakes[i]',i))
  R['seals']=p.evaluate('Promise.all(__scSeals)');R['end']=p.evaluate('__scState()');assert not R['errors']
  U,V=[q['plane'] for q in R['frames']]
  R['travelAcrossFramesM']=float(np.hypot(V['x']-U['x'],V['z']-U['z']))
  assert R['travelAcrossFramesM']>=60
  R['styleRequiresMedianLumaLossAtMost']=14
  R['pass']=all(q['art']['medianLumaLoss']<=14 for q in R['frames'])
  R['heldByFrozenStyleGate']=not R['pass'];save()
 except BaseException as e:
  err(e)
  try:R['last']=p.evaluate('__scState()');save()
  except:pass
  raise
 finally:br.close()
