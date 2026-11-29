"""Replay the exact full-viewport signed colour/coverage differences. Off/restores and entire unchanged source backgrounds are hashed, not packaged."""
from pathlib import Path
import sys,json,hashlib
import numpy as np
from PIL import Image
H=lambda x:hashlib.sha256(x).hexdigest()
keys='old off next oldA oldB nextA nextB nearA nearB farA farB again restored'.split()
def pack(raw,out):
 r=json.loads((out/'native.json').read_text());tt={}
 for i,f in enumerate(r['frames']):
  pix={}
  for k in keys:
   b=(raw/f'{i}-{k}.png').read_bytes();a=np.array(Image.open(raw/f'{i}-{k}.png').convert('RGBA'));u=f['native'][k];assert H(b)==u['png']and H(a.tobytes())==u['RGBA']and np.all(a[:,:,3]==255);pix[k]=a[:,:,:3].astype('i2')
  delta=pix['next']-pix['old'];assert np.abs(delta).max()<127;tt[f'delta{i}']=delta.astype('i1')
  for role,pair in [('oldMark',('oldA','oldB')),('newMark',('nextA','nextB')),('near',('nearA','nearB')),('far',('farA','farB'))]:tt[role+str(i)]=(pix[pair[0]]-pix[pair[1]]).astype('<i2')
 np.savez_compressed(out/'signed-optics.npz',**tt)
def check(out):
 r=json.loads((out/'native.json').read_text());e=json.loads((out/'world-envelope.json').read_text());d=json.loads((out/'stock-domain.json').read_text());assert r['pass']and r['travelMetres']>=150 and r['begin']=={'id':'start','trusted':True} and not r['errors'] and len(r['frames'])==2 and [len(r['frames']),d['stockCensus']]==[2,1281]
 with np.load(out/'signed-optics.npz',allow_pickle=False)as v:
  assert len(v.files)==10
  for i,f in enumerate(r['frames']):
   sc=f['scored'];assert f['route']=='georgetown-low' if 'route'in f else f['exactPose']['status']=='flying'
   assert [14,18][i]<=f['exactPose']['time']<=[14.14,18.14][i] and f['seal'][0:2]==[d['stockPrograms']['v'],d['stockPrograms']['f']]
   assert f['native']['old']==f['native']['off']==f['native']['restored'] and f['native']['next']==f['native']['again'];assert all(len({f['native'][k][what]for k in keys})==1 for what in ('draws','triangles','queue'))
   dif=np.abs(v['delta'+str(i)]).max(2);om=v['oldMark'+str(i)];nm=v['newMark'+str(i)];full=(om==[255,-255,255]).all(2);role=np.any(om!=0,axis=2);assert dif.shape==(760,1200)and not (dif[~role]>0).any()and np.array_equal(full,(nm==[255,-255,255]).all(2))and np.abs(om-nm).max()<=1
   assert [int((dif>0).sum()),int((dif>2).sum()),int(full.sum()),int((full&(dif>2)).sum()),int(role.sum())]==[sc[k]for k in ('rgb','strong','fullyCovered','fullyCoveredStrong','visibleSupport')]
   assert sc['pass']and sc['allAlphaUnchanged']and not sc['exterior']and e['poses'][i]['actualOutsideWorldEnvelope']==e['poses'][i]['signedOutsideWorldEnvelope']==0
   for name in ['near','far']:
    hit=(v[name+str(i)]==[255,-255,255]).all(2);assert [int(hit.sum()),int(np.count_nonzero(dif[hit]))]==sc['unchangedNearFar4x'][name]and hit.sum()>0 and not dif[hit].any()
   print(f"t={f['exactPose']['time']:.3f}: {int((dif>2).sum()):,} strong changes, {int((full&(dif>2)).sum()):,} fully covered, none outside the signed optical support.")
if __name__=='__main__':
 if sys.argv[1]=='pack':pack(Path(sys.argv[2]),Path(sys.argv[3]))
 else:check(Path(sys.argv[2]))
