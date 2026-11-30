"""Same-context exact native cap pigment-only disposition, without graphics."""
from pathlib import Path
import gzip,hashlib,json,sys
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import label
Q=Path(__file__).resolve().parent
f=Path(sys.argv[1]); H=lambda b:hashlib.sha256(b).hexdigest(); b=f.read_bytes(); d=json.loads(b)
assert d['complete'] and not d['errors'] and not d['failedRequests'] and not d['awaitingIndependentCornwall']
p=Q/'CORNWALL-ROOF-INDEPENDENT-GO-0.json'; pm=p.read_bytes(); q=json.loads(pm)
s0=f.parent/'CORNWALL-STOCK-SEALED.json'; old=json.loads(s0.read_bytes())
assert q['neutralReceipt']==H(s0.read_bytes()) and d['seal']==old['seal'] and q['arm']==old['arm']==d['arm']==0
assert d['stockPeers']==old['stockPeers'] and d['neutral']==old['neutral']
a=d['active']; assert a['passed'] and a['finger']==old['seal']['pose'] and a['pose']==old['neutral']['pose']
assert a['permit']=={**{k:q[k]for k in ('scope','arm','neutralReceipt','context','seal')},'review':H(pm)}
ph=('original','control','controlRestore','fitted','repeat','restore')
g=d['activePeers']; fs=g['frames']; assert len(fs)==6 and not g['error']
shots={}
def get(entry):
 p=f.parent/entry['raw']; assert p.resolve().parent==f.parent.resolve() and not p.is_symlink()
 z=gzip.decompress(p.read_bytes())
 assert len(z)==3648000 and H(z)==entry['sha256'] and z[3::4]==b'\xff'*912000
 assert entry['raster']==[1200,760,1200,760,1] and entry['format']==[8,8,8,8,24,4]
 return z
for x in ph:shots[x]=get(a[x])
assert shots['original']==shots['control']==shots['controlRestore']==shots['restore']==get(old['neutral']['original'])==get(old['neutral']['restore'])
assert shots['fitted']==shots['repeat'] and shots['original']!=shots['fitted']
prev=old['stockPeers']['frames'][0]; queue=prev['queue']; i=next(i for i,z in enumerate(queue)if z.get('role')=='cornwall')
assert i==157 and len(queue)==179
ref=queue[i]; exp=json.loads((Q/'CORNWALL-404-ARM0-FRESH-LINKED-EXPECTATION.json').read_bytes())
alt_ids=[]
for k,z in zip(ph,fs):
 qq=z['queue']; assert len(qq)==len(queue)==a[k]['nativeCalls'] and [v['tuple']for v in qq]==a[k]['trace']
 for field in ('readFbo','format','actualPixels'):assert z[field]==prev[field]
 assert qq[:i]+qq[i+1:]==queue[:i]+queue[i+1:]
 o=qq[i]; assert o['role']=='cornwall' and o['tuple']==[0,4,0,31812] and o['state']==ref['state']
 assert o['uniforms']==ref['uniforms'] and o['samplers']==ref['samplers'] and o['ebo'] is None
 if k not in ('control','fitted','repeat'):
  assert o==ref;continue
 al=o['binding']; assert set(al)==set(ref['binding'])|{'cwRoofMark'}
 assert len({v['key'][0]for v in al.values()})==7
 m={**{k:v['abi'] for k,(_, (v,)) in ref['attrs'].items()},'cwRoofMark':[1,5121,False,False,0,1,0]}
 for n,zs in o['attrs'].items():assert zs[1]==[{'key':al[n]['key'],'abi':m[n],'enable':True}]
 assert {n:(o['binding'][n]['bytes'],o['binding'][n]['sha256'])for n in ref['binding']}=={n:(v['bytes'],v['sha256'])for n,v in ref['binding'].items()}
 assert al['cwRoofMark']['sha256']=='b5a8606f6c2acd9b2795855ef3d86a44fc0dad9ad5247fedcabea988baf832df' and al['cwRoofMark']['bytes']==31812
 want={35633:exp['expectedMaterialNativeV'],35632:exp['expectedMaterialNativeF']}
 assert {x['type']:x['sha256']for x in o['shader']}==want
 assert {35633:H(o['expanded']['V'].encode()),35632:H(o['expanded']['F'].encode())}==want
 assert o['gain']==int(k!='control') and o['program']!=ref['program'] and o['vao']!=ref['vao']
 alt_ids.append((o['program'],o['vao'],al))
assert len(alt_ids)==3 and alt_ids[0]==alt_ids[1]==alt_ids[2]

W,Z=1200,760; getim=lambda n:np.frombuffer(shots[n],dtype='u1').reshape(Z,W,4)[::-1]
u,v=getim('original'),getim('fitted'); d0=v.astype('i2')-u.astype('i2'); amp=np.abs(d0[:,:,:3]).max(2); hits=amp>0
mask=np.load(Q/'CORNWALL-404-ARM0-FRESH-CAP-MASK.npy',allow_pickle=False); assert mask.sum()==2037 and mask.shape==(760,1200)
guard=np.arange(760)[:,None]<q['conservativeFooterScreenY']; robust=(amp>=4)&guard&mask
f7,_=label(robust,np.ones((3,3),'i1')); nc=int(robust.sum()); largest=int(np.bincount(f7.ravel())[1:].max(initial=0))
off=int(np.sum(hits&~mask)); alpha=int((d0[:,:,3]!=0).sum())
shape=[int(hits.sum()),nc,largest,off,alpha]
out={'actualReceipt':H(b),'neutralReceipt':q['neutralReceipt'],'nativeOldPeersExact':178,'nativeOriginalTargetSlot':i,'sixOriginalPayloadsAndOneExtraMarkExact':True,
 'terminalControlOriginalRestoreExact':True,'activeRepeatExact':True,'effectTotalRGBMaxDeltaGT0':shape[0],'outsideFooterStrongMaxDeltaGE4':nc,
 'outsideFooterLargestConnected8':largest,'closedExteriorAnyRGB':off,'alphaDiff':alpha,'effectPeakMaxChannel':int(amp.max()),
 'colorDeltaMedianAtStrong':np.median(d0[:,:,:3][robust],axis=0).tolist()if nc else None, 'qualifier': 'One naturally paused lens, geometry support only; no opposed-pure native score or HTML HUD proof.'}
(Q/'CORNWALL-404-ARM0-FINISH-TERMINAL-INDEPENDENT.json').write_text(json.dumps(out,indent=2)+'\n')
print(out)
assert off==alpha==0 and nc>=q['predeclaredStrongMinOutsideConservativeFooter'] and largest>=q['strongComponentMin']
box=(415,302,664,424); w,y=box[2]-box[0],box[3]-box[1]
panel=Image.new('RGB',(w*2+12,y+20),(236,236,236));draw=ImageDraw.Draw(panel)
for j,(n,b1)in enumerate([('Original stock, unchanged aperture',u),('Paint only, same roof geometry',v)]):
 im=Image.fromarray(b1[:,:,:3],'RGB'); x=j*(w+12)
 draw.text((x+2,2),n,fill=(24,24,25));panel.paste(im.crop(box),(x,20))
 im.save(Q/f'CORNWALL-404-ARM0-1X-{"OLD"if j==0 else "FINISH"}.png')
panel.save(Q/'CORNWALL-404-ARM0-1X-PAIR.png')
