#!/usr/bin/env python3
"""Independent raw native comparison, exact part bytes, projected envelope, and separate original wall statistics."""
import argparse,base64,hashlib,json,math
from pathlib import Path
import numpy as np
from PIL import Image
sha=lambda b:hashlib.sha256(b).hexdigest()
def frames(repo,raw):
 data=json.loads((raw/'receipt.json').read_text());assert not data['errors'] and len(data['captures'])==3;old=json.loads((repo/'tools/geodata/elmira-station/geometry.json').read_text());src=(repo/'src/render/elmira-station/elmira.generated.ts').read_text();s=json.loads(src[src.index('={')+1:src.rindex(' as const')]);stock=base64.b64decode(old['oldBodyPosition']);assert sha(stock)==old['oldBodyPositionSHA']==data['stockTuples']['out']['position'][1];o=data['stockTuples']['origin'];assert o[0]in(s['tileOrigin'][0],88941.43916029067)and o[1:]==s['tileOrigin'][1:];uh=s['stockHash']['uv']if o[0]==s['tileOrigin'][0]else'b7babb0ae6f5e348606ee35d2fe01ce3a80cbbdf9579d95d5558a5b99ed0bc87';assert all(data['stockTuples']['out'][k][0]==(uh if k=='uv'else v)for k,v in s['stockHash'].items());v=data['delayedStock'];assert v['calls']==1 and v['vertices']==16416 and v['meta']['rows']==284 and not v['meta']['promoted'];xyz=lambda b:np.frombuffer(b,dtype='<f4').astype(np.float64).reshape(-1,3);target=np.concatenate((xyz(stock)+o,xyz(base64.b64decode(s['body']['position']))+o,xyz(base64.b64decode(s['upper']['position']))+s['origin']));points=np.column_stack([target,np.ones(len(target))]);out=[]
 def load(p,sign):
  b=p.read_bytes();a=np.asarray(Image.open(p).convert('RGBA'));assert sha(b)==sign['png']and sha(a.tobytes())==sign['rgba'];return a
 for i,c in enumerate(data['captures']):
  assert c['kind']==('real neutral Chase'if i<2 else'independent fixed low track-side diagnostic');f=c['frames'];assert len(f)==11;im={}
  for n,v in f.items():
   p=raw/f'{i}-{n}.png';p=p if p.exists()else raw/f'{i}-candidate.png';im[n]=load(p,v)
  q=raw/f'{i}-ordinary.png';pure=load(q if q.exists()else raw/f'{i}-candidate.png',c['ordinary']);a=im['candidate'];assert np.array_equal(a,pure)and np.array_equal(a,im['restore']);assert all(np.array_equal(a[:,:,3],x[:,:,3])for x in im.values());assert len({v['queue']for v in f.values()})==1
  for n,v in f.items():
   legacy=n=='stock'or n.startswith('old');assert v['hits'].count('body')==v['hits'].count('upper')==1 and v['direct']==f['stock'if legacy else'candidate']['direct'];assert v['calls']==f['candidate']['calls']-int(legacy)and v['tri']==f['candidate']['tri']-int(legacy)*72
  cut=lambda x,y:np.any(im[x]!=im[y],2);og,ng=cut('oldA','oldB'),cut('newA','newB');oldLow,newLow=cut('oldLowA','oldLowB'),cut('newLowA','newLowB');full=lambda x,y:(im[x][:,:,:3]==[255,0,255]).all(2)&(im[y][:,:,:3]==[0,255,0]).all(2);common=full('oldLowA','oldLowB')&full('newLowA','newLowB');delta=abs(a[:,:,:3].astype('i2')-im['stock'][:,:,:3].astype('i2')).max(2);changed=delta>0;assert not np.any(changed&~(og|ng))
  cam=c['camera'];vv=np.array(cam['view']).reshape(4,4).T;pp=np.array(cam['projection']).reshape(4,4).T;clip=(pp@vv@points.T).T;pix=clip[:,:3]/clip[:,3,None];assert np.all((pix[:,2]>-1)&(pix[:,2]<1));pix[:,0]=(.5+.5*pix[:,0])*cam['w'];pix[:,1]=(.5-.5*pix[:,1])*cam['h'];l,t=np.floor(pix[:,:2].min(0)-2).astype(int);r,b=np.ceil(pix[:,:2].max(0)+2).astype(int)+1;assert list(map(int,[l,t,r,b]))==c['score']['box'];ok=np.zeros_like(changed);ok[max(0,t):min(a.shape[0],b),max(0,l):min(a.shape[1],r)]=True;assert not np.any((og|ng)&~ok)
  p={'changed':int(changed.sum()),'gt2':int((delta>2).sum()),'oldOwner':int(og.sum()),'newOwner':int(ng.sum()),'mutualOpaqueLower':int(common.sum()),'mutualOpaqueLowerChanged':int((common&changed).sum()),'mutualOpaqueLowerGt2':int((common&(delta>2)).sum()),'mutualOpaqueLowerMax':int(delta[common].max())};assert all(v==c['score'][k]for k,v in p.items())and p['changed']>50;out.append(p)
 c=data['captures'];a,b=[v['pose']for v in c[:2]];distance=math.hypot(b['x']-a['x'],b['z']-a['z']);assert distance>35 and all(v['site']=='elmira-station-low'and v['mode']=='flight'and v['view']=='Chase'for v in(a,b));return{'horizontalTravelM':distance,'frames':out,'allFramesRestored':True,'noChangeOutsideBothOwners':True,'noChangeToOutsideAlpha':True}
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('raw',type=Path);p.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[3]);a=p.parse_args();print(json.dumps(frames(a.repo.resolve(),a.raw.resolve()),indent=1))
