"""Independent closed same-context native phase custody, no launch/authority side effects."""
import argparse, base64, collections, hashlib, json, math, re
from pathlib import Path
from runpy import run_path
import numpy as np

R=Path(__file__).resolve().parent
g=run_path(str(R/'lacardy-aperture.py'))
load_view=g['load_view'];check=g['checked'];h=g['p256'];STOCK=g['STOCK'];M=g['M'];PINS=g['PINS']
W,H=1200,760;F=[8,8,8,8,24,4]
SRC='d886d3ddc50f174b4a5fa4e8135f63b2ca0d819d22e7e8fad23aac44904a412d'
BUILD='4ad05cfb0755c1df350e61ff300efdd215ac4a8e4b478b8bbd62ba234cd7780a'
DRIVER='71acac8a45d85ff6bb57b88ae44687d8628adc9e65f658041ea03030164eda19'
PEER='36096ce52a456296c7a1dbbd9de312589f7df88913ba405ec3c891f05c382a6c'
OP='23943b7a11ae91f2b1d80adbf682421810db379f469d03d41ccda570ebb99d56'
BROWSER='ed65d54a43663fa60ed8a277329fe73f307c31dd5b5db8dcfe91fda4274cf963'
SCOPE='cornwall-lacardy-two-facade-only'
oldstages={35633:'5525932130cc7d2aa34bf5b58f83fb48b956fad3f60c6f617b39ca96e857875d',35632:'3f9e34cf6b5792411a4e7452dc984a1870239cf5e75ed07b775ef2bd25745c92'}
fixed={'depth':[True,True,515],'color':[True]*4,'alphaCoverage':False,'cull':None,'polygon':None,'scissor':None,
       'viewport':[0,0,W,H],'dither':True,'stencil':False,'blend':None}
old={
 'position':(35665,5126,3,STOCK),'normal':(35665,5126,3,'2f129839807af61f007fcb86072bb4b785a9280210cb7720926cc9d9ff8ee223'),
 'uv':(35664,5126,2,'c27e6db31f4c567a05a6c6849a2dc4f36b7c2cbf2921e16f3753a17e5e78016c'),
 'color':(35665,5126,3,'acce4f027605fb6acf6dc943393bd53e196d98892431b08502af1bc60840fc01'),
 'topFlag':(5126,5126,1,'3eee0fc342312cf8bc4984f412745e12d924d8501a365d1de928452dadfea479'),
 'facadeStyle':(5126,5121,1,'8d789244aec132c710e6016af1b2bb1163dac208d64bc04d8fa3df5da44d4391')}
author={k:(35665,5126,3,PINS['payload/'+k+'.bin'])for k in ('position','normal','color')}
f32=lambda a:np.array(a,dtype='f4').tolist()
clock=lambda L,k:float(L[k])

def manifest(stage,key,expected):
 f=check(stage/key,expected)
 members={}
 for line in f.decode().splitlines():
  sha,fn=line.split('  ',1);p=stage/fn
  assert p.resolve().is_relative_to(stage.resolve()) and fn not in members
  check(p,sha);members[fn]=sha
 return members

def optionals(stage,d):
 pins=json.loads(check(stage/'CORNWALL-OPTIONAL-SOURCE-PINS.json',OP))
 z=pins['detailIndex']
 source={(z['path'],None):(z['timerMS'],z['expectedStatus'],z['byteLength'],None,z['sha256'],None)}
 for z in pins['rows']:
  source[(z['path'],z['requestedRange'])]=(z['exactDefaultTimeoutMs'],z['expectedStatus'],z['spanBytes'],z['HTTP206'],z['compressedSHA'],z)
 f=d['failedRequests'];t=d['optionalTransport'];m=t['known'];ss=t['sourceSignals'];cc=t['cdpCanceled'];server=t['server']
 K=lambda x:(x['path'],x['range'])
 assert collections.Counter(map(K,f))==collections.Counter(map(K,m)) and len(f)<=12
 assert collections.Counter(map(K,f))==collections.Counter(map(K,cc))
 unused=list(cc); results=[]
 for err,proof in zip(f,m):
  k=K(err)
  assert K(proof)==k and k in source and err['why']=='net::ERR_ABORTED'
  timer,status,length,rng,sha,row=source[k]
  s,c=proof['signal'],proof['browserCDP']
  assert K(s)==k==K(c) and s in ss and proof['ms']==s['signalMS']==timer
  assert c in unused and c['why']==err['why'] and c['canceled'] is True
  assert abs(c['finish']-err['tick']/1e9)<.40 and abs(c['start']-s['start'])<90
  assert s['abort']['name']=='TimeoutError' and clock(s['abort'],'at')-clock(s,'start')>=timer-10
  assert any(z['when']=='write' and z['ok'] and K(z)==k and z['status']==status and z['bytes']==length for z in server)
  unused.remove(c)
  if proof['mode']=='natural-recovery-before-Begin':
   assert proof['laterRequestStart']>c['start']
   response=proof
  else:
   assert proof['mode']=='optional-stock-fallback-not-residency-proof' and proof['afterExternalReadNeeded'] is True
   response=proof['afterExternalBody'];assert response['range']==rng
  assert (response['status'],response['bytes'],response['sha'])==(status,length,sha)
  if row is not None:
   assert (response['tile'],response['decodedSHA'],response['gzipCRC32'])==(row['tile'],row['decodedSHA'],row['gzipCRC32'])
  results.append(dict(path=k[0],range=k[1],mode=proof['mode'],sameFrameNoResidencyClaim=True))
 return results

def bindings(z, expected, n, indexed=False):
 source=z['binding'];assert set(z['attrs'])==set(expected)
 assert set(source)==set(expected)|({'index'} if indexed else set())
 assert len({tuple(w['key'])for w in source.values()})==len(source)
 for k,(sh,ty,sz,sha) in expected.items():
  a,b=source[k],z['attrs'][k]
  byte=sz*(4 if ty==5126 else 1)
  assert a['bytes']==n*byte and a['sha256']==sha and len(a['key'])==2 and min(a['key'])>=1
  assert b==[sh,[{'enable':True,'abi':[sz,ty,False,False,0,byte,0],'key':a['key']}]]
 if indexed:
  a=source['index'];assert a['key']==z['ebo'] and a['bytes']==63600 and a['sha256']==PINS['payload/future-unchanged-stock-complement.u16le.bin']
 else:assert z['ebo'] is None

def linked(z):
 s=z['shader'];assert len(s)==2 and {o['type']for o in s}=={35633,35632}
 assert all(re.fullmatch(r'[a-f0-9]{64}', x['sha256']) for x in s)
 return {x['type']:x['sha256']for x in s}
def q_uniforms(q,p):
 assert q['uniforms']=={'modelMatrix':f32(M.reshape(-1,order='F')),'viewMatrix':f32(p['inverse']),
  'projectionMatrix':f32(p['projection']),'cameraPosition':f32(p['eye'])}
def row_valid(y,shot):
 assert y['format']==F and y['actualPixels']==[W,H,W,H,1] and y['readFbo']==0
 queue=y['queue']
 assert len(queue)==shot['nativeCalls'] and [o['tuple']for o in queue]==shot['trace']
 for q in queue: assert q['program']>0 and q['vao']>0;linked(q)
 return queue
def rol(Q,kind,n=1):
 out=[(j,z)for j,z in enumerate(Q)if z.get('role')==kind]
 assert len(out)==n
 return out
def q_row(z,p,n=31812):
 assert z['tuple']==([0,4,0,n] if n==31812 else [1,4,n,5123,0]) and z['state']==fixed and z['samplers']=={} and linked(z)==oldstages
 q_uniforms(z,p)
 bindings(z,old,31812,n!=31812)

def check_physical(stage,where,d,arm):
 assert d['arm']==arm and d['raster']=='1200x760' and d['source']==SRC and d['build']==BUILD and d['observer']==DRIVER and d['browser']==BROWSER
 assert d['assets']==h(json.dumps(d['served'],sort_keys=True).encode())
 assert len(d['served'])>280 and d['served']['index.html']
 approved=json.loads((stage/f'LACARDY-FACES-APPROVAL-{arm}.json').read_bytes())
 assert all(d[k]==v for k,v in approved.items()) and approved==json.loads((where/'CONSUMED.json').read_bytes())
 ms=manifest(stage,'SOURCE.sha256',SRC);manifest(stage,'BUILD.sha256',BUILD)
 assert ms['cornwall-peer-observer.js']==PEER
 check(stage/'lacardy-native.py',DRIVER)
 check(stage/'cornwall-peer-observer.js',PEER)
 assert not d['errors'] and d['stages']==[]
 transport=optionals(stage,d)
 s=d['neutral'];p=s['pose'];after=d['paused']
 assert d['trustedInput']==[[v,True,False]for v in ['start','KeyV','KeyV','KeyV','KeyP']]
 dp=d['dispatch']
 assert dp['mode']=='dispatch' and dp['ready'] and dp['route']=='cornwall-roof-low' and dp['t']==0 and dp['view']==0 and dp['error'] is None
 lo,hi=((220,228),(285,293))[arm]
 assert s['arm']==arm and s['exact'] and lo<=p['d']<hi and p['t']>0 and p['y']-p['ground']>60 and p['groundEpoch']==1
 assert p['route']=='cornwall-roof-low' and p['mode']=='paused' and p['view']==3 and p['status']=='flying'
 assert {k:after[k]for k in p}==p and after['ready'] and after['cameraSettled'] and after['arm']==arm and not after['error']
 se=d['seal'];assert re.fullmatch(r'[0-9a-f-]{36}',se['context']) and se['arm']==arm and se['pose']==s['finger'] and json.loads(se['pose'])==p
 x,a=map(lambda k:load_view(s[k],where),('original','restore')); assert x==a
 assert se['seal']==h(json.dumps([se['context'],arm,se['pose'],h(base64.b64encode(x))],separators=(',',':')).encode())
 t=d['stockPeers'];a,b=t['frames'];assert a==b and not t['error']
 Q=row_valid(a,s['original']);assert Q==row_valid(b,s['restore']) and all(z.get('role')!='lacardy-authored' for z in Q)
 (slot,oq),=rol(Q,'cornwall');q_row(oq,p)
 meta=s['meta'];qm=json.loads((stage/'src/render/cornwall-fit/geometry-index.json').read_bytes())
 assert all(meta[k]==v for k,v in qm.items()) and meta['removed']==list(range(4935,4941))+list(range(5799,5805))
 return transport,Q,slot,oq,x,p
def active(a,sl,d,Q,slot,oq,orig,p):
 assert d['complete'] and not d['awaitingIndependentCornwall'] and not d['activePeers']['error'] and not d['errors']
 f=d['active'];permit=f['permit']
 assert permit['scope']==SCOPE and permit['arm']==sl['arm'] and permit['seal']==sl['seal']['seal'] and permit['context']==sl['seal']['context'] and f['finger']==d['neutral']['finger'] and f['passed']
 assert permit['neutralReceipt']==h((a/'CORNWALL-STOCK-SEALED.json').read_bytes())
 assert d['failedRequests']==sl['failedRequests'] and f['pose']==p
 phases=['original','control','controlRestore','fitted','repeat','restore'];rows=d['activePeers']['frames']
 assert len(rows)==6 and rows[3]==rows[4] and rows[0]==rows[2]==rows[5]==sl['stockPeers']['frames'][0]
 pics={k:load_view(f[k],a)for k in phases};assert pics['original']==pics['control']==pics['controlRestore']==pics['restore']==orig
 assert pics['fitted']==pics['repeat'] and pics['fitted']!=orig
 native=[]
 for k,y in zip(phases,rows):
  q=row_valid(y,f[k]);actual=k in ('fitted','repeat')
  other=rol(q,'lacardy-authored',int(actual));q0=[z for z in q if z.get('role')!='lacardy-authored']
  assert len(q)==len(Q)+int(actual) and rol(q0,'cornwall')[0][0]==slot and q0[:slot]+q0[slot+1:]==Q[:slot]+Q[slot+1:]
  old0=q0[slot];q_row(old0,p,31800 if actual else 31812)
  assert old0['program']==oq['program']
  if actual:
   assert not set(tuple(v['key'])for k,v in old0['binding'].items() if k!='index')&set(tuple(v['key'])for v in oq['binding'].values())
   j,z=other[0];assert z['tuple']==[0,4,0,1308] and z['state']==dict(fixed,cull=[1029,2305])
   bindings(z,author,1308);assert z['program']!=oq['program'] and z['vao']!=oq['vao'] and all(z['samplers'][k][1]>0 and z['samplers'][k][2]==0 for k in z['samplers'])
   assert np.array_equal(g['mat'](z['uniforms']['projectionMatrix']),np.float32(g['mat'](p['projection'])))
   assert np.array_equal(g['mat'](z['uniforms']['modelViewMatrix']),np.float32(g['mat'](p['inverse'])@M))
   assert len(linked(z))==2 and linked(z)!=oldstages
   native.append({'arm':k,'slot':j,'program':z['program'],'vao':z['vao'],'links':linked(z),'nativeMV':z['uniforms']['modelViewMatrix']})
 return native,pics
def main():
 p=argparse.ArgumentParser()
 p.add_argument('stage',type=Path);p.add_argument('author',type=Path);p.add_argument('oldP',type=Path)
 p.add_argument('--receipt-sha',required=True);p.add_argument('--arm',type=int,choices=[0,1],required=True)
 p.add_argument('--terminal-sha')
 args=p.parse_args();a=args.arm;s=args.stage
 where=s/f'LACARDY-FACES-NATIVE-{a}';d=json.loads(check(where/'CORNWALL-STOCK-SEALED.json',args.receipt_sha))
 assert not d['complete'] and d['awaitingIndependentCornwall']
 trans,Q,slot,oq,orig,pose=check_physical(s,where,d,a)
 source=g['inputs'](args.author,args.oldP)
 if args.terminal_sha:
  final=json.loads(check(where/'receipt.json',args.terminal_sha))
  assert final['source']==SRC and final['build']==BUILD and final['seal']==d['seal'] and final['neutral']==d['neutral']
  sub,pics=active(where,d,final,Q,slot,oq,orig,pose)
  artist,=[z['uniforms']for z in final['activePeers']['frames'][3]['queue']if z.get('role')=='lacardy-authored']
  first,last=(np.frombuffer(pics[k],np.uint8).reshape(H,W,4)[::-1].astype(np.int16)for k in ('original','fitted'))
  assert np.array_equal(first[:,:,3],last[:,:,3]);delta=np.abs(first[:,:,:3]-last[:,:,:3]).max(2)
  score,masks=g['score'](pose,oq['uniforms'],source,artist,delta)
  exterior=(delta>0)&~(masks[71][0]|masks[85][0])
  assert not exterior.any(),('exterior RGB',g['counts'](exterior,(0,0,W,H)))
 else:
  sub=[];score,_=g['score'](pose,oq['uniforms'],source);delta=None
 print(json.dumps(dict(neutralReceipt=args.receipt_sha,context=d['seal']['context'],seal=d['seal']['seal'],arm=a,d=pose['d'],
     terminalReceipt=args.terminal_sha,originalRGBA=h(orig),peerDrawCount=len(Q),qOrdinal=slot,transport=trans,
     allSixNativeOriginal=True,authorNative=sub,faces=score,exteriorChanged=0 if delta is not None else None,
     actualRGBChanges=None if delta is None else int(np.count_nonzero(delta)),scope=SCOPE),indent=2))
if __name__=='__main__':main()
