from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib
def score(d,i,q):
 sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();raw={}
 for name,meta in q['frames'].items():
  p=d/f'{i}-{name}.png';img=np.asarray(Image.open(p).convert('RGBA'));assert sha(p)==meta['png'] and hashlib.sha256(img.tobytes()).hexdigest()==meta['rgba'];raw[name]=img.astype('i2')
  if meta.get('preBlend'):
   pp=d/f'{i}-{name}-preBlend.png';im=np.asarray(Image.open(pp).convert('RGBA'));assert meta['preBlend']['png']==sha(pp);raw[name+'PreBlend']=im.astype('i2')
 return score_arrays(raw,q)

def score_arrays(raw,q):
 real,fit,rest=[raw[n]for n in ['real','fit','restore']];assert np.array_equal(real,rest)and real.shape==(640,1080,4)
 x,y,xx,yy=q['roi'];sl=(slice(y,yy),slice(x,xx));maskfull=np.max(abs(fit-real)[:,:,:3],axis=2);e=maskfull.copy();e[sl]=0;r=real[sl];v=fit[sl];md=maskfull[sl];any_=md>0;dp=np.max(abs(fit-real)[:,:,3]);strong=md>2
 def role(label):
  a,b=raw[label+'A'],raw[label+'B'];sx=np.stack([a[:,:,0]-b[:,:,0],b[:,:,1]-a[:,:,1]],axis=2)
  count=np.rint(sx.astype(float)*4/255).astype(int)
  worst=np.abs(sx-count*63.75);return sx,count,worst
 s0,cs0,es0=role('oldSky');s1,cs1,es1=role('newSky');sf,cf,ef=role('fill');ma=(sf!=0).any(2);affected=any_|ma
 def mx(v):return float(np.max(v))if np.size(v)else 0.
 def roleControl(k):
  oa,ob,na,nb=[raw[n]for n in ['old'+k+'A','old'+k+'B','new'+k+'A','new'+k+'B']];sd,c0,en0=role('old'+k);sn,c1,en1=role('new'+k);st= ((c0[:,:,0]>0)|(c1[:,:,0]>0))&affected;direction=np.max(abs((na-oa)[:,:,:3]-(v-r)[:,:,:3]),axis=2);d2=np.max(abs((nb-ob)[:,:,:3]-(v-r)[:,:,:3]),axis=2)
  return {'signedQuantizedCoverageDrift':int(np.any(c1!=c0,axis=2).sum()),'maxSignedChannelDiscrepancy':mx(abs(sn-sd)),'fullyOwnedOrdinaryRgbDrift':int(((c0[:,:,0]==4)&any_).sum()),'oldAndNewCoverageOnChanged':int(st.sum()),'twoPaletteChangeVersusNaturalMax':max(mx(direction),mx(d2))}
 oldSkyFull=(cs0==4).all(2)&(es0<1.1).all(2);veto=(np.max(abs((cs0-cs1)-cf),axis=2)>0)&affected;allAlpha=True
 for k,vv in raw.items():
  a=real[:,:,3] if vv.shape==real.shape else r[:,:,3];allAlpha&=np.array_equal(a,vv[:,:,3])
 deltaSky=np.max(abs((s0-s1)-sf),axis=2);o0=raw['realPreBlend'];o1=raw['fitPreBlend'];do=np.max(abs(o0-r),axis=2);dn=np.max(abs(o1-v),axis=2)
 coverageError=max(mx(x[affected])for x in [es0,es1,ef]);a={'pixelsAny':int(any_.sum()),'pixelsGt2':int(strong.sum()),'max':mx(md),'fullOldSkyStrong':int((oldSkyFull&strong).sum()),'mixedOldSkyStrong':int((~oldSkyFull&strong).sum()),'oldSkyFullEqualsHorizonColor':bool(np.all(r[oldSkyFull,:3]==[201,210,216])),'originalSkyTransferSampleCountViolations':int(veto.sum()),'maxSkyLossMinusFillPaletteCodeInAffected':mx(deltaSky[affected]),'maxDeviationFromUnblendedFourSamplesInAffected':coverageError,'anyAffectedOffFillMask':int((any_&~ma).sum()),'actualEffectOutsideOriginalPredeclaredFaceScreenBounds':int((e>0).sum()),'resolvedAlphaAllArmsExact':bool(allAlpha and dp==0),'numericalVisibleLaterTransparentOriginalPixels':int((affected&(do>0)).sum()),'numericalVisibleLaterTransparentCandidatePixels':int((affected&(dn>0)).sum()),'water':roleControl('Water'),'curtain':roleControl('Curtain'),'oldRGBAHashEqualsRestore':q['frames']['real']['rgba']==q['frames']['restore']['rgba'],'nonDepthWritingOpaqueOwners':[a for a in q['realDraws'][:q['boundary']]if a['colorWrite']and not a['depthWrite']],'actualBlendQueueLength':len(q['realDraws'])-q['boundary'],'receiverDrawDelta':(np.array(q['frames']['fit']['cost'])-q['frames']['real']['cost']).tolist()}
 wr,cr=a['water'],a['curtain'];a['passedTightScope']=bool(a['fullOldSkyStrong']>=12 and a['originalSkyTransferSampleCountViolations']==0 and a['maxSkyLossMinusFillPaletteCodeInAffected']<=2.0 and coverageError<=1.1 and a['anyAffectedOffFillMask']==0 and not np.any(e) and a['resolvedAlphaAllArmsExact']and a['oldSkyFullEqualsHorizonColor'] and not a['numericalVisibleLaterTransparentOriginalPixels']and not a['numericalVisibleLaterTransparentCandidatePixels'] and a['oldRGBAHashEqualsRestore'] and a['receiverDrawDelta']==[1,2] and all(vv['signedQuantizedCoverageDrift']==0 and vv['maxSignedChannelDiscrepancy']<=1 and vv['fullyOwnedOrdinaryRgbDrift']==0 and vv['twoPaletteChangeVersusNaturalMax']<=1 for vv in [wr,cr]))
 return a
if __name__=='__main__':
 import sys
 d=Path(sys.argv[1]);j=json.load(open(d/'receipt.json'));print(json.dumps([score(d,i,q)for i,q in enumerate(j['frames'])],indent=2))
