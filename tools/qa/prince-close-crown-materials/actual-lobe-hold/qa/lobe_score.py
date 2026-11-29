"""Independent current original/lobe arithmetic on true raw captures, not historical authorization."""
from PIL import Image
import numpy as np
from scipy.ndimage import label
from endpoints import decode
from score import H

def assess(root,i,frame):
 def read(k):
  f=root/f'{i}-{k}.png'
  x=np.asarray(Image.open(f).convert('RGBA'))
  assert x.shape==(760,1200,4)
  q=frame['native'][k]
  assert H(f.read_bytes())==q['png'] and H(x[::-1].tobytes())==q['rawNativeSHA']
  return x
 old=read('old');off=read('lobeOff');active=read('lobeActive');again=read('lobeRepeat');restore=read('lobeRestore')
 fields=['queue','calls','triangles','crown','shade','planeDraws','planeRefs','planeRoster']
 assert all(all(frame['native'][k][p]==frame['native']['old'][p] for p in fields) for k in ('lobeOff','lobeActive','lobeRepeat','lobeRestore'))
 assert np.array_equal(old,off) and np.array_equal(old,restore) and np.array_equal(active,again)
 pa=old[:,:,3]
 diff=lambda a,b:a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')
 union=diff(read('unionA'),read('unionB'));full=(union==[255,-255,255]).all(2)
 ids,valid=decode([(read(t+'A'),read(t+'B'))for t in ('id0','id1')],pa,allowed=[x['id']for x in frame['reg'] if x['admitted']],bits=4)
 ids=np.where(full&valid,ids,0)
 neg=np.logical_or.reduce([(diff(read(t+'A'),read(t+'B'))==[255,-255,255]).all(2)for t in ('near','far','aircraft')])
 wire=(root/f'{i}-chart-bottom-up.rg8').read_bytes()
 assert len(wire)==1200*760*2 and H(wire)==frame['lobe']['chartHash']
 atlas=np.frombuffer(wire,np.uint8).reshape(760,1200,2)[::-1]
 seat=atlas[:,:,0];gain=atlas[:,:,1];scope=(seat!=0)&(gain!=0)
 assert np.array_equal(seat!=0,gain!=0) and not ((seat!=ids)&scope).any() and not (scope&neg).any() and not (seat==11).any()
 assert int(scope.sum())==frame['lobe']['chart']['authorized']
 D=diff(active,old);amp=np.max(np.abs(D),axis=2);positive=amp!=0;strong=amp>=3
 never=int((positive&~scope).sum());alpha=int((pa!=active[:,:,3]).sum());bright=int(((D>1).any(2)).sum())
 data=amp[positive];peak=int(data.max(initial=0));p99=int(np.sort(data)[int(.99*(len(data)-1))])if len(data)else 0
 good=0;per={}
 for root in np.unique(seat[strong]):
  q=(seat==root)&strong;L,n=label(q[::-1],np.ones((3,3),np.uint8));counts=np.bincount(L.ravel());counts[0]=0
  who=int(np.argmax(counts));Y,X=np.nonzero((L==who)&q[::-1])
  size=int(counts[who]);w=int(np.ptp(X)+1) if size else 0;h=int(np.ptp(Y)+1) if size else 0
  per[str(root)]={'count':int(q.sum()),'largest':size,'w':w,'h':h};good+=size>=96 and w>=12 and h>=10
 stats={'strong':int(strong.sum()),'changes':int(positive.sum()),'spill':never,'alpha':alpha,'bright':bright,'max':peak,'p99':p99,'group':per,'qualified':good,
        'pass':int(strong.sum())>=2000 and good>=4 and not (never or alpha or bright) and peak<=16 and p99<=12}
 assert stats==frame['lobe']['score']
 return stats
