"""Evaluate frozen rectangles only; no parameter fits or revised proposals."""
from pathlib import Path
import sys,json,hashlib
import numpy as np
from fit import scorepts,groups
d=Path(sys.argv[1]);fit=json.loads((d/'FIT.json').read_text());m=json.loads((d/'tiles.json').read_text());study={q['name']:q for q in m['study']};out={}
def check(p,box,half,cal,pair):
 s0,s1,w0,w1=box;S=p['s'];W=p['w'];z,_=scorepts(p,cal);valid=np.isfinite(z)
 # 50cm outside boundaries are not interior evidence; collar has ≥1m gap and avoids runway centre and outside edge.
 inside=valid&(S>=s0+1)&(S<s1-1)&(W>=w0+.45)&(W<w1-.45);atW=(W>=w0)&(W<w1);atS=(S>=s0+1)&(S<s1-1);outside=(abs(W)>2.5)&(abs(W)<half-1.25)&valid
 collars={'near':(S>=s0-12)&(S<s0-2)&atW,'far':(S>=s1+2)&(S<s1+12)&atW,'minus':(W>=w0-4)&(W<w0-1)&atS,'plus':(W>=w1+1)&(W<w1+4)&atS}
 for k in collars:collars[k]&=outside
 collar=np.logical_or.reduce(list(collars.values()))
 for a,b,x,y in pair:collar&=~((S>=a-1)&(S<b+1)&(W>=x-.75)&(W<y+.75))
 cells=np.floor(S).astype(int)*128+np.floor(W).astype(int)+64;ids=p['id'];v=np.full(len(p),np.nan);hot=np.full(len(p),np.nan);sources=[];bad=[]
 for gid in np.unique(ids[inside]):
  hit=inside&(ids==gid);ct=collar&(ids==gid)
  if hit.sum()<12:continue
  if ct.sum()<32 or len(np.unique(cells[ct]))<10:
   bad.append('unpaired-strip-'+str(gid));continue
  Q=np.quantile(p['intensity'][ct],[.25,.5,.75,.8]);den=max(2,Q[2]-Q[0]);mask=(ids==gid)&valid;v[mask]=(p['intensity'][mask].astype(float)-Q[1])/den;hot[mask]=(p['intensity'][mask]>Q[3]);kk,mv=groups(cells[hit],v[hit]);_,mb=groups(cells[hit],hot[hit]);src={'id':int(gid),'inside':int(hit.sum()),'asphalt':int(ct.sum()),'sameFlightlineCells':len(kk),'medianIQR':float(np.median(mv)),'aboveLocalQ80Fraction':float(np.mean(mb>=.5)),'medianAsphalt':float(Q[1]),'medianInside':float(np.median(p['intensity'][hit]))};sources.append(src)
  if len(kk)>=15 and (src['medianIQR']<=1. or src['aboveLocalQ80Fraction']<.75):bad.append('weak-source-'+str(gid))
 sel=inside&np.isfinite(v);ko,mv=groups(cells[sel],v[sel]);_,hb=groups(cells[sel],hot[sel]);ss=np.floor_divide(ko,128)+.5;ww=ko%128-64+.5
 if not len(ko):return {'pass':False,'reason':'no paired blind support'}
 mI=float(np.median(mv));bright=float(np.mean(hb>=.5));sgrid=np.unique(np.clip(np.floor((ss-s0-1)/2).astype(int),0,int(np.ceil((s1-s0-2)/2))-1));wgrid=np.unique(np.clip(np.floor((ww-w0-.45)/1).astype(int),0,int(np.ceil(w1-w0-.9))-1));coverage=[min(1.,len(sgrid)/np.ceil((s1-s0-2)/2)),min(1.,len(wgrid)/np.ceil(w1-w0-.9))]
 if mI<=1 or bright<.75 or min(coverage)<.8:bad.append('weak-core')
 quarters=[]
 for arr,lo,hi,key in[(ss,s0+1,s1-1,'station'),(ww,w0+.45,w1-.45,'width')]:
  div=np.clip(np.floor((arr-lo)*4/(hi-lo)).astype(int),0,3);rate=[float(np.mean(hb[div==i]>=.5)) if (div==i).any()else 0. for i in range(4)];quarters.append([key,rate])
  if min(rate)<.60:bad.append('nonrectangular-'+key)
 surrounds={}
 for name,part in collars.items():
  g=part&collar&np.isfinite(hot);ki,hs=groups(cells[g],hot[g]);rate=float(np.mean(hs>=.5)) if len(hs)else 1;surrounds[name]=[len(ki),rate]
  if len(ki)<7 or rate>.40:bad.append('continues-'+name)
 return {'box':box,'coreCells':len(ko),'medianIQR':mI,'brightFraction':bright,'coverage':coverage,'quarters':quarters,'collars':surrounds,'sources':sources,'pass':not bad,'hold':bad}
for name,z in fit['ends'].items():
 p=np.load(d/'held'/(name+'.npz'))['p'];pairs=[];end=study[name]
 for pair in z['pairs']:
  measured=[check(p,b,end['width']/2,z['calibration'],pair)for b in pair];pairs.append({'pass':all(h['pass']for h in measured),'boxes':measured})
 out[name]=pairs;print(name,[(r['pass'],[(i['medianIQR'],i['brightFraction'],i['hold'])for i in r['boxes']])for r in pairs],flush=True)
(d/'blind.json').write_text(json.dumps({'fitSha256':hashlib.sha256((d/'FIT.json').read_bytes()).hexdigest(),'heldAlgorithm':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'ends':out},indent=1)+'\n')
