"""Check compact endpoint masks on the original Kings stock poses, optionally reconstruct them from all 52 raw readbacks."""
from pathlib import Path
import argparse,hashlib,json,sys
import numpy as np
from PIL import Image
from scipy.ndimage import label
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE/'phase2'))
from score import card,roles
H=lambda b:hashlib.sha256(b).hexdigest()
NAMES=('primary-120','companion-120','primary-240','companion-240');SHAPE=(760,1200)
def must(a,why):
 if not a:raise ValueError(why)
def js(p):return json.loads(p.read_bytes())
def build(raw,d):
 agg=js(raw/'receipt.json');out={};published=[]
 for i,s in enumerate(agg['frames']):
  meta=(raw/(NAMES[i]+'.json')).read_bytes();must(H(meta)==s['metadata'],'original renderer metadata');q=json.loads(meta);q['rawMetadataSHA256']=s['metadata'];q.pop('forest',None)
  imgs={}
  for n in roles:
   data=(raw/f'{i}-{n}.png').read_bytes();a=np.asarray(Image.open(raw/f'{i}-{n}.png').convert('RGBA'));r=q['native'][n];must(a.shape==(*SHAPE,4)and H(data)==r['png']and H(a.tobytes())==r['RGBA']and H(a[::-1].tobytes())==r['pixels'],'whole original RGB, direct bytes or encoded file mismatch');imgs[n]=a
  l=imgs['old'];must(np.all(l[:,:,3]==255) and all(np.array_equal(im[:,:,3],l[:,:,3])for im in imgs.values()),'old opaque alpha');must(np.array_equal(l,imgs['off'])and np.array_equal(l,imgs['restored']),'old/off/restore')
  dif=lambda k:imgs[k+'A'][:,:,:3].astype(np.int16)-imgs[k+'B'][:,:,:3].astype(np.int16)
  u=dif('union');v=dif('id0');codes=np.sum((v==255)*np.array([1,2,4],dtype=np.uint8),axis=2,dtype=np.uint8);good=(abs(v)==255).all(2)
  out[f'{i}/binaryEndpoint']=np.where(good,codes,np.uint8(255))
  masks={'allMarkerRGB':np.logical_or.reduce([np.any(l!=imgs[k],axis=2)for k in('unionA','unionB','id0A','id0B')]),'unionAny':np.any(u!=0,axis=2),'unionFull':(u==[255,-255,255]).all(2)}
  for n in('near','far','aircraft'):masks[n]=(dif(n)==[255,-255,255]).all(2)
  for n,m in masks.items():out[f'{i}/{n}']=np.packbits(m,axis=None,bitorder='little')
  # Keep exact full canonical queue as opposed to inferring unseen peers from image masks.
  published.append(q)
 np.savez_compressed(d/'signed-endpoints.npz',**out)
 (d/'native-meta.json').write_text(json.dumps(published,separators=(',',':'),allow_nan=False)+'\n')
def check(d):
 r=js(d/'optical-flight.json');groups=js(d/'COMMON-STOCK-SELECTION.json')['immutableWords'];M=js(d/'native-meta.json');must(r['complete'] and len(M)==len(r['frames'])==4 and not r['errors'] and not r['scoringErrors'],'reported operational capture');must(H((d/'COMMON-STOCK-SELECTION.json').read_bytes())==r['authority']=='6123e39a9f1ad01613564930e219ff92656ddb0b750f7e8600651d41181d4e47','bound no-image authority')
 seen=[]
 with np.load(d/'signed-endpoints.npz',allow_pickle=False)as masks:
  for i,(m,s) in enumerate(zip(M,r['frames'])):
   must(m['rawMetadataSHA256']==s['metadata'] and m['name']==s['name']==NAMES[i] and m['thresholdM']<=s['d']<=m['thresholdM']+5.5 and [a['words']for a in m['register']]==groups[i//2],'actual source window and exact ordered words');out=s['score'];must(out==m['scored'] and m['distanceM']==s['d'],'matching coordinates')
   old=m['native']['old'];must(old['pixels']==m['native']['off']['pixels']==m['native']['restored']['pixels']and old['png']==m['native']['off']['png']==m['native']['restored']['png'],'canonical original/off/restore')
   originals=[a for a in old['physical']if a['role']=='shadow'];must(len(originals)==1 and originals[0]['samples']==4 and originals[0]['depthTest']and not originals[0]['depthWrite'],'unchanged original shadow registration')
   qh=H(json.dumps(m['queueOriginal'],separators=(',',':'),ensure_ascii=False).encode());must(all(a['queueSHA']==qh and [o for o in a['physical']if o['role']=='shadow']==originals and a['calls']==old['calls']and a['triangles']==old['triangles']and a['airRoster']==old['airRoster'] for a in m['native'].values()),'source, cost, ordered peers, or unmarked shadow')
   ind=lambda n:np.unpackbits(masks[f'{i}/{n}'],bitorder='little',count=SHAPE[0]*SHAPE[1]).reshape(SHAPE).astype(bool)
   union=ind('unionAny');full=ind('unionFull');codes=masks[f'{i}/binaryEndpoint'];must(codes.shape==SHAPE and codes.dtype==np.uint8,'literal endpoint image')
   allowed=[z['id']for z in m['register']if z['admitted']];code=np.where(full & np.isin(codes,allowed),codes,0);must(int((code!=0).sum())==out['purePixels']and int(union.sum())==out['unionPixels']and int(full.sum())==out['unionFull'],'unmixed stock/pixel tally')
   support=np.zeros(SHAPE,bool);legs=[]
   for n,(z,a)in enumerate(zip(m['register'],out['register'])):
    actual=np.zeros(SHAPE,bool)if not z['admitted']else card(m,z['tuple'])
    support|=actual;b=code==n+1;ys,xs=np.nonzero(b);cc,num=label(b,np.ones((3,3),np.uint8));large=int(np.bincount(cc.ravel())[1:].max())if num else 0;xy=[int(np.ptp(xs)+1),int(np.ptp(ys)+1)]if len(ys)else[0,0];spill=int((b&~actual).sum());legible=len(xs)>=64 and large>=24 and min(xy)>=9 and spill==0;must((a['pure'],a['largest8'],a['extent'],a['outsideOwn'],a['legible'])==(len(xs),large,xy,spill,bool(legible)),'original exact component or unpadded support')
    if legible:legs.append(n+1)
   controls={n:[int(ind(n).sum()),int((ind(n)&union).sum())]for n in('near','far','aircraft')};must(controls==out['protected']and int((union&~support).sum())==out['unionOutside']and int((ind('allMarkerRGB')&~support).sum())==out['allSignedOutside']and legs==out['legible'],'unchanged controls/exterior')
   scope=(not int((union&~support).sum())and not int((ind('allMarkerRGB')&~support).sum())and not any(a['outsideOwn']for a in out['register'])and all(n and not overlap for n,overlap in controls.values())and not out['pureNotUnion']);must(bool(scope)==out['correctScope'],'scope eligibility');seen.append(legs)
 pairs=[sorted(set(seen[i])&set(seen[i+1]))for i in(0,2)];expected=all(s['score']['correctScope']for s in r['frames'])and all(len(seen[i])>=4 and len(pairs[i//2])>=2 for i in(0,2));must(expected==r['pass'],'optical qualification cannot be upgraded from projections');print(json.dumps({'originalOnly':True,'actualQualification':r['pass'],'legible':seen,'common':pairs},indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['check','pack']);p.add_argument('docs',type=Path);p.add_argument('--raw',type=Path);a=p.parse_args()
 if a.action=='pack':
  if not a.raw:p.error('--raw is required for packing')
  build(a.raw,a.docs)
 check(a.docs)
