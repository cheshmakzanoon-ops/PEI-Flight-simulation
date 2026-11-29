"""Ordinary raw and independent signed roles. No decimation and no positive retuning."""
import sys,json,hashlib,gzip,math
import numpy as np
from PIL import Image
from pathlib import Path
R=Path(sys.argv[1]);x=json.loads((R/'receipt.json').read_bytes());collected=[]
def H(b):return hashlib.sha256(b).hexdigest()
def pnp(arr,typ=int):return np.asarray(arr,dtype=typ)
def pack(q,name,kind):
 a=q(name+'A');b=q(name+'B');v=a[...,:3].astype('int16')-b[...,:3].astype('int16');return(np.any(v!=0,2),np.all(v==[255,-255,255],2),v)
def largest(a):return int(np.max(a,initial=0))
for ent in x['poses']:
 p=R/ent['name'];m=json.loads((p/'pose.json').read_bytes());assert H((p/'pose.json').read_bytes())==ent['sha'];imgs={}
 def q(k):
  if k not in imgs:
   z=np.asarray(Image.open(p/(k+'.png')).convert('RGBA'));assert H(z.tobytes())==m['files'][k]['topRGBA'];imgs[k]=z
  return imgs[k]
 old=q('old');new=q('next');delta=np.max(np.abs(old[...,:3].astype('int16')-new[...,:3].astype('int16')),2);on=delta>0;z3=delta>2
 row=dict(name=ent['name'],rgb=int(on.sum()),strong=int(z3.sum()),max=int(delta.max()),alpha=int(np.sum(old[:,:,3]!=new[:,:,3])),native=bool(m['records']['old']['queue']==m['records']['next']['queue'] and m['records']['old']['calls']==m['records']['next']['calls']),colorspace=m['output'])
 if 'restore'in m['files']:
  row['originalExact']=all_unchanged=all(m['files'][k]['topRGBA']==m['files']['old']['topRGBA']for k in('restore','off','zero'));row['repeatExact']=m['files']['again']['topRGBA']==m['files']['next']['topRGBA']
  am,af,va=pack(q,'oldRoot1','A');la,lf,lv=pack(q,'liveRoot1','A');bm,bf,vb=pack(q,'oldRoot2','B');bl,blf,blv=pack(q,'liveRoot2','B');hm,hf,vh=pack(q,'hit',None)
  row.update(outsideA=int((on&~am).sum()),outsideHits=int((on&~hm).sum()),pureBChanged=int((on&bf).sum()),pureAChanged=int((on&af).sum()),aPartialSignedVectorDiff=int(np.any(va!=lv,axis=2).sum()),bPartialSignedVectorDiff=int(np.any(vb!=blv,axis=2).sum()),bPartialSignedVectorMax=int(np.abs(vb-blv).max()),bNonemptyCoverageDiff=int((bm!=bl).sum()),bFullCoverageDiff=int((bf!=blf).sum()),bNearestQuarterLevelDiff=int(np.any(np.rint(np.abs(vb)/63.75)!=np.rint(np.abs(blv)/63.75),axis=2).sum()),ownEndpointPixels=int(af.sum()),oppositeEndpointPixels=int(bf.sum()),pureBOnlyChanged=int(np.count_nonzero(bf&np.any(q('BOnly')[...,:3]!=old[...,:3],2))))
  # Decode opposed native prim bits only at all literal +/-255 endpoints. ID0 cannot masquerade as a candidate.
  codes=np.zeros(delta.shape,'uint16');pure=np.ones(delta.shape,bool)
  for k in range(3):
   v=q('code%dA'%k)[...,:3].astype('int16')-q('code%dB'%k)[...,:3].astype('int16');pure&=np.all(np.abs(v)==255,axis=2)
   for ch in range(3):codes|=np.uint16(v[...,ch]==255)<<(3*k+ch)
  P=pnp(m['P'],float).reshape(4,4,order='F');V=pnp(m['V'],float).reshape(4,4,order='F')
  def pt(n):
   calib={5:(.6,-.2,-4),6:(-.75,.4,-1),8:(.46666666666667,.4,-4),9:(.7,.6,-1),12:(.53,-.17666666666667,-4.7),14:(.3,.3,1.2),15:(.8,-.2666666666667,-2),16:(.28392857142857,.28392857142857,.6)}
   w=np.r_[calib[n],1.];z=P@V@w
   if z[3]<=0:return None,{}
   xy=(.5+.5*z[:2]/z[3]*[1,-1])*[1200,760];a,b=np.floor(xy+1e-9).astype('int32')
   if not(0<=a<1200 and 0<=b<760):return None,{'outsideProjection':True}
   return (b,a),dict(xy=xy.tolist(),pixel=[int(a),int(b)],cameraDepth=float(-(V@w)[2]),ID=int(codes[b,a])if pure[b,a]else 0,fullyOldA=bool(af[b,a]),fullyOldB=bool(bf[b,a]),diff=int(delta[b,a]),old=old[b,a].tolist(),new=new[b,a].tolist())
  row['anchors']={str(i):pt(i)[1]for i in(5,6,8,9,12,14,15,16)}
  row['controls']={}
  for ctrl in ('ground','far','shadow','front','behind','wing'):
   if ctrl+'oldA'not in m['files']:continue
   om,of,ov=pack(q,ctrl+'old',ctrl);nm,nf,nv=pack(q,ctrl+'live',ctrl);row['controls'][ctrl]={'visiblePartialOrFull':int(om.sum()),'full':int(of.sum()),'fullOrdinaryChanged':int((of&on).sum()),'signedDifferenceMax':largest(np.abs(ov-nv)),'signedSupportChanged':int((om!=nm).sum())}
  for k in('staleEpoch','staleGeneration','unsupportedFormat','unsupportedCamera','changedPose','noLease','failureFallback','unknownSlot'):
   if k in m['files']:row[k+'ExactOld']=m['files'][k]['topRGBA']==m['files']['old']['topRGBA']
  if 'wrongA_BActive'in m['files']:row['wrongSlotVsBOnlyExact']=m['files']['wrongA_BActive']['topRGBA']==m['files']['BOnly']['topRGBA']
  if 'afterFault'in m['files']:row['afterFaultExactGood']=m['files']['afterFault']['topRGBA']==m['files']['next']['topRGBA']
  for arm in('poison','falseEmpty','tie'):
   if arm not in m['files']:continue
   om,of,_=pack(q,arm+'Reject',None);d=np.any(q(arm)[...,:3]!=new[...,:3],2);ds=np.any(q(arm)[...,:3]!=old[...,:3],2);row[arm]={'actualModifiedVsGood':int(d.sum()),'rejectFullySigned':int(of.sum()),'fullyRejectedStillDiffFromOld':int((of&ds).sum()),'actualChangedOutsideRejectMask':int((d&~om).sum())}
  if 'uncoveredBlockA'in m['files']:om,of,_=pack(q,'uncoveredBlock',0);key=15 if m['pose']['block']==15 else 16;pt0,_=pt(key);row['uncoveredSentinel']={'hiddenCarrierPixels':int(om.sum()),'hiddenCarrierPure':int(of.sum()),'centerTrueWhenUncovered':bool(of[pt0]) if pt0 else None}
  row['faults']=m['faults'];row['rawNativeAvailable']=len(m['raw'])
 print(json.dumps(row,separators=(',',':')),flush=True);imgs.clear()
