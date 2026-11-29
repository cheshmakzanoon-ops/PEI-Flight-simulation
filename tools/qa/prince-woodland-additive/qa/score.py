"""Strict source-bound attribution; an optically valid negative is not a pass."""
from pathlib import Path
import hashlib,json,sys,itertools
import numpy as np
from scipy.ndimage import label
from PIL import Image
from endpoints import decode
H=lambda b:hashlib.sha256(b).hexdigest();W=1200;h=760
get=lambda R,i,k:np.asarray(Image.open(R/f'{i}-{k}.png').convert('RGBA'))
def evaluate(raw,i,q):
 names=q['armNames'];rec=q['native'];old=get(raw,i,'old');new=get(raw,i,'new');alpha=old[...,3];active=set(sum(q['binding']['ids'],[]))
 base=rec['old'];dig=lambda k:rec[k]['RGBA'];ident=(dig('old')==dig('off')==dig('restored')and dig('new')==dig('again'));checks={};allQ=True
 stages=[('queue','calls'),('planeRoster',''),('hardRoster','')]
 for k in names:
  z=get(raw,i,k);n=rec[k];add=len(n['add']);on=k in ('new','again')or k.startswith(('union','combinedUnion','id','depth','corner','c0','c1'));allQ&=all(n[tag]==base[tag]for tag in ('queue','planeRoster','hardRoster','crown','shade','planeRefs','planeDraws','hardCandidate','hardCovered','poseProfile'))and n['calls']==base['calls']+(q['binding']['draws']if on else 0)and n['triangles']==base['triangles']+(q['binding']['tris']if on else 0)and add==(q['binding']['draws']if on else 0)and (not on or len(set(n['add']))==add)
  assert n['RGBA']==H(z.tobytes())and n['png']==H((raw/f'{i}-{k}.png').read_bytes())and np.array_equal(z[...,3],alpha)
 assert np.all(alpha==255)
 def pair(k):return [get(raw,i,k+'A'),get(raw,i,k+'B')]
 def delta(k):
  a,b=pair(k);return a[:,:,:3].astype('i2')-b[:,:,:3].astype('i2')
 def mask(k):
  d=delta(k);assert (d[:,:,[0,2]]>=0).all()and(d[:,:,1]<=0).all(),k;return(np.any(d!=0,2),(d==[255,-255,255]).all(2))
 oldAny,oldFull=mask('oldUnion');mixed,mixedFull=mask('combinedUnion');union,ufull=mask('union')
 ids,pure=decode([pair('id0'),pair('id1')],alpha,allowed=sorted(active),bits=4);assert not (pure&~ufull).any()
 diff=abs(new[:,:,:3].astype('i2')-old[:,:,:3].astype('i2')).max(2);controls={}
 for k in ['near','far','aircraft','hard','eleven']:
  a,b=mask(k);controls[k]={'full':int(b.sum()),'changedFull':int(((diff>0)&b).sum()),'strongFull':int(((diff>2)&b).sum())}
 rows=[];strictIds=True
 for j,group in enumerate(q['triple']):
  o=delta('o'+str(j));c=delta('c'+str(j));assert(o>=0).all()and(c>=0).all()
  for ch,id in enumerate(group):
   oldR=o[:,:,ch]>0;combined=c[:,:,ch]>0;plus=int((combined&~oldR).sum());before=int(oldR.sum());got=ids==id;yy,xx=np.nonzero(got);cc,n=label(got,np.ones((3,3),'u1'));largest=0 if not n else int(np.bincount(cc.ravel())[1:].max());ex=[int(np.ptp(xx)+1),int(np.ptp(yy)+1)]if len(xx)else [0,0]
   loss=int(((o[:,:,ch]==255)&(c[:,:,ch]!=255)).sum());strong=int((got&(diff>2)).sum())
   rows.append({'id':id,'active':id in active,'pure':len(xx),'pureStrong':strong,'largestEight':largest,'extent':ex,'oldAny':before,'newOutsideOld':plus,'gainRatio':(plus/before if before else None),'oldFullNoLongerSameRole':loss,'readable':len(xx)>=96 and largest>=24 and min(ex)>=9})
   strictIds&=plus*100<=15*before and (before>0 or not plus)
  # ID enrollments cannot be inferred at mixed alpha-to-coverage pixels; channel-specific pairs provide those bounds.
 ug=int((mixed&~oldAny).sum());oloss=int((oldFull&~mixedFull).sum());dmask=int(((diff>0)&~union).sum());r={'sourceEpoch':q['revision'],'distanceM':q['distanceM'],'restored':ident,'queueSamePlusExactBranches':bool(allQ),'nativeCalls':base['calls'],'extraDraws':q['binding']['draws'],'extraTris':q['binding']['tris'],'oldAny':int(oldAny.sum()),'oldFull':int(oldFull.sum()),'branchAny':int(union.sum()),'branchFull':int(ufull.sum()),'pureIDs':int(pure.sum()),'unionNewOutsideOld':ug,'unionGrowth':ug/int(oldAny.sum()),'oldFullNoLongerFull':oloss,'any':int((diff>0).sum()),'strong':int((diff>2).sum()),'outsideNativeBranch':dmask,'maxRGB':int(diff.max()),'opaqueProtected':controls,'root':rows}
 checks={'completeOriginalRestore':ident,'exactOriginalQueueAndCost':bool(allQ),'strong2000':int((diff>2).sum())>=2000,'atLeastFourReadablySigned':sum(z['readable']for z in rows)>=4,'aggregateWithin8pct':100*ug<=8*int(oldAny.sum()),'perRootWithin15pct':bool(strictIds),'allStockFullRemainCovered':not oloss,'sameRootFullStaySame':not any(z['oldFullNoLongerSameRole']for z in rows),'nativeExteriorExact':not dmask,'fullyOpaqueProtected':not any(z['changedFull'] for z in controls.values())}
 r['directChecks']=checks;r['passesCurrentPrimaryGates']=all(checks.values()) if not q['companion']else None;return r
if __name__=='__main__':
 R=Path(sys.argv[1]);rec=json.loads((R/'receipt.json').read_bytes());stats=[evaluate(R,i,q)for i,q in enumerate(rec['frames'])];out={'scope':'Direct optical/counts checks; independent literal triangle/anchor reproject and art inspection still required for an overall decision.','complete':rec['complete'],'direct':stats};print(json.dumps(out,indent=2,allow_nan=False))
