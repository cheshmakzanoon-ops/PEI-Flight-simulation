"""Replay decoded native controls, class masks and conservative screen bounds; no image refit."""
from pathlib import Path
import json,sys,hashlib
import numpy as np
from PIL import Image
d=Path(sys.argv[1]);q=json.loads((d/'receipt.json').read_text());assert q['errors']==[] and q['delayed']['drawn']==1 and q['delayed']['count']==11988;h=lambda b:hashlib.sha256(b).hexdigest();assert len(q['frames'])==3
for i,f in enumerate(q['frames']):
 im={};z=f['frames'];assert z['new']['rgba']==f['ordinary']['rgba']==z['newRestore']['rgba'];assert z['old']['rgba']==z['oldRestore']['rgba']
 assert len({x['q']for x in z.values()})==len({x['draws']for x in z.values()})==1;assert all(x['n']==1 and x['tri']==z['new']['tri']-(34 if k.startswith('old')else 0)for k,x in z.items())
 for k,a in z.items():
  if k.endswith('Restore'):continue
  p=d/f'{i}-{k}.png';im[k]=np.array(Image.open(p).convert('RGBA'));assert h(p.read_bytes())==a['png'] and h(im[k].tobytes())==a['rgba']
 old=im['old'];new=im['new'];assert all(np.array_equal(old[:,:,3],x[:,:,3]) for x in im.values());D=abs(new[:,:,:3].astype('i2')-old[:,:,:3].astype('i2')).max(2);ch=D>0
 mark=lambda k:np.any(im[k+'A'][:,:,:3]!=im[k+'B'][:,:,:3],2);mask=mark('old')|mark('new');l,t,r,b=f['score']['boxes'][1];box=np.zeros_like(ch)
 if b>=0 and r>=0 and t<ch.shape[0] and l<ch.shape[1]:box[max(0,t):min(ch.shape[0],b+1),max(0,l):min(ch.shape[1],r+1)]=True
 full=lambda k:np.all(im[k+'A'][:,:,:3]==[255,255,0],2)&np.all(im[k+'B'][:,:,:3]==[0,0,255],2)
 lower=full('oldLow')&full('newLow');s=f['score'];assert s['changed']==ch.sum() and s['gt2']==(D>2).sum()and s['max']==D.max();assert not np.any(ch&~mask) and not np.any(mask&~box) and not np.any(ch&~box);low=s['roles'][1]
 assert lower.sum()==low['mutualOpaqueBelowEave']and (lower&ch).sum()==low['belowChanged']and (lower&(D>2)).sum()==low['belowGt2'] and (int(D[lower].max())if lower.any()else 0)==low['belowMax']
 assert (s['gt2']>20)if i<2 else(s['changed']==0);print(i,f['travel'],s['changed'],s['gt2'],low['belowGt2'],low['belowMax'])
