"""Fitting only: never opens held data. Rectangular candidate geometry is not inferred from photography."""
from pathlib import Path
import numpy as np,json,sys,hashlib
from scipy import ndimage
d=Path(sys.argv[1]);meta=json.loads((d/'tiles.json').read_text());names={r['name']:r for r in meta['study']}
def sh(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def calib(p,W):
 out=[];ids=np.unique(p['id'])
 for a in ids:
  for k in range(2,10):
   region=(p['id']==a)&(abs(p['s']-(k+.5)*64)<70)&(abs(p['w'])>2.5)&(abs(p['w'])<W-1.5)
   if region.sum()<60:continue
   v=p[region];s0=(k+.5)*64;A=np.c_[v['s']-s0,v['w'],np.ones(len(v))];z=v['z'].astype('f8');ok=np.isfinite(z)
   for _ in range(4):
    co=np.linalg.lstsq(A[ok],z[ok],rcond=None)[0];ok=abs(A@co-z)<.35
    if ok.sum()<60:break
   if ok.sum()<60 or abs(co[0])>.06 or abs(co[1])>.06:continue
   I=v['intensity'][ok];q=np.quantile(I,[.25,.5,.75,.80]);out.append({'id':int(a),'bin':k,'plane':[float(x)for x in co],'q':q.tolist(),'used':len(I),'available':len(v)})
 return out
def scorepts(p,cal):
 out=np.full(len(p),np.nan);flag=np.zeros(len(p),bool)
 for c in cal:
  s0=(c['bin']+.5)*64;use=(p['id']==c['id'])&(np.floor(p['s']/64)==c['bin']);g=p[use];co,q=c['plane'],c['q'];dist=abs(g['z']-co[0]*(g['s']-s0)-co[1]*g['w']-co[2]);z=(g['intensity'].astype('f8')-q[1])/max(2,q[2]-q[0]);z[dist>.35]=np.nan;out[use]=z;flag[use]=z>=max(.85,(q[3]-q[1])/max(2,q[2]-q[0]))
 return out,flag
def groups(keys,values):
 if not len(keys):return np.array([],dtype=keys.dtype),np.array([],dtype=float)
 order=np.argsort(keys,kind='stable');k=keys[order];v=values[order];ss=np.r_[0,1+np.flatnonzero(np.diff(k)),len(k)];return k[ss[:-1]],np.array([np.median(v[a:b]) for a,b in zip(ss[:-1],ss[1:])])
def region_scan(p,W,bits):
 i,j=np.floor(p['s']).astype(int)-160,np.floor(p['w']).astype(int)+32;ib=(i>=0)&(i<407)&(j>=0)&(j<64);keys=((i[ib]*64+j[ib]));cells,rate=groups(keys,bits[ib].astype('f8'));K=(407,64);V=np.zeros(K);M=np.zeros(K);V.ravel()[cells]=rate;M.ravel()[cells]=1;kernel=np.ones((5,3));N=ndimage.convolve(M,kernel,mode='constant');fac=ndimage.convolve(V,kernel,mode='constant')/np.maximum(1,N)
 raw=(fac>=.67)&(N>=4);ww=np.arange(64)+.5-32;raw[:,(abs(ww)<3.25)|(abs(ww)>W-1)]=False
 raw=ndimage.binary_opening(raw,structure=np.ones((7,2)));raw=ndimage.binary_closing(raw,structure=np.ones((5,2)));T,C=ndimage.label(raw);out=[]
 for num,box in enumerate(ndimage.find_objects(T),1):
  if box is None:continue
  rows,cols=box;L=rows.stop-rows.start;B=cols.stop-cols.start;occ=float((T[box]==num).mean())
  if not(16<=L<=76 and 2<=B<=15 and occ>=.55):continue
  out.append([int(rows.start+160),int(rows.stop+160),int(cols.start-32),int(cols.stop-32),round(occ,3)])
 return out
def span(p,bits,dim,lower,upper,step,other,olo,ohi):
 # Longest high-support run in a fixed halo; only original training observations.
 inter=(p[other]>=olo)&(p[other]<ohi)&(p[dim]>=lower)&(p[dim]<upper);k=np.floor((p[dim][inter]-lower)/step).astype(int);m=round((upper-lower)/step);K=np.clip(k,0,m-1);tot=np.bincount(K,minlength=m);on=np.bincount(K,weights=bits[inter],minlength=m);kk=np.ones(3);q=ndimage.convolve1d(on.astype(float),kk,mode='constant')/np.maximum(1,ndimage.convolve1d(tot,kk,mode='constant'));yes=(q>=.56)&(ndimage.convolve1d(tot,kk,mode='constant')>=5);lab,c=ndimage.label(yes)
 if not c:return
 objects=ndimage.find_objects(lab);r=max((o[0]for o in objects),key=lambda s:s.stop-s.start);return [float(lower+r.start*step),float(lower+r.stop*step)]
def fit_one(d,name,R):
 file=d/'author'/(name+'.npz');p=np.load(file)['p'];W=R['width']*.5;cal=calib(p,W);score,bits=scorepts(p,cal);ok=np.isfinite(score);v=p[ok];bi=bits[ok];clusters=region_scan(v,W,bi);boxes=[]
 for a,b,x,y,occ in clusters:
  if not (a>=170 and b<=555):continue
  wx=span(v,bi,'w',x-3,y+3,.25,'s',a+3.,b-3.)
  if wx is None:continue
  w0,w1=wx
  if w1-w0<2:continue
  sy=span(v,bi,'s',a-7.,b+7.,1.,'w',w0+.6,w1-.6)
  if sy is None:continue
  s0,s1=sy;box=[s0,s1,w0,w1]
  if 175<=s0 and s1<=550 and 22<=s1-s0<=64 and 3<=w1-w0<=12 and min(abs(w0),abs(w1))>=4 and max(abs(w0),abs(w1))<=W-2 and w0*w1>0:
   boxes.append({'b':box,'maskOccupancy':occ})
 pairs=[]
 for neg in boxes:
  for pos in boxes:
   a,b,x,y=neg['b'];c,e,u,vv=pos['b']
   if y>=0 or u<=0:continue
   if max(abs(a-c),abs(b-e))<=3 and abs((y-x)-(vv-u))<=2 and abs((x+y+u+vv)*.5)<=3:pairs.append([neg['b'],pos['b']])
 return {'sourceAuthor':sh(file),'authorNearPavement':int(ok.sum()),'calibration':cal,'components':clusters,'boxes':boxes,'pairs':pairs}
if __name__=='__main__':
 result={'scope':'Frozen training-only pair candidates; no reinterpretation of disqualified ends','algorithm':sh(Path(__file__)),'protocol':sh(d/'LOCK.md'),'ends':{}}
 for name,R in names.items():
  result['ends'][name]=fit_one(d,name,R);z=result['ends'][name];print(name,'admitted',z['authorNearPavement'],'cc',z['components'],'pairs',z['pairs'],flush=True)
 (d/'FIT.json').write_text(json.dumps(result,indent=1)+'\n');print('FROZEN',sh(d/'FIT.json'),flush=True)
