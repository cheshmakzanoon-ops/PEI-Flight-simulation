"""Refit on author only, verify frozen coefficients; separately score untouched spatial groups and fresh buffer cells."""
from pathlib import Path
import argparse,json,numpy as np
from scipy.optimize import least_squares
P=argparse.ArgumentParser();P.add_argument('out',type=Path);P.add_argument('stage',choices=['fit','score']);args=P.parse_args();d=args.out
def profile(r,C):
 y,k,L,s=C;x=r-k;return y-s*np.clip(x,0,L)**2/(2*L)-s*np.maximum(x-L,0)
F=[40.47653,-1573.789,474.699,.02140174]
if args.stage=='fit':
 a=np.array([q[:2]for q in json.loads((d/'author-road.json').read_text())['rows']]);r,z=a[a[:,0]<=-300].T
 p=least_squares(lambda c:profile(r,c)-z,[40.8,-1600,400,.021],bounds=([37,-2250,100,.015],[45,-1150,850,.031]),loss='soft_l1',f_scale=.06,x_scale=[1,300,300,.01],xtol=1e-12,ftol=1e-12,gtol=1e-12,max_nfev=2000).x
 v=[round(p[0],5),round(p[1],3),round(p[2],3),round(p[3],8)];assert np.allclose(v,F,rtol=0,atol=2e-7),v
 (d/'fitted-release-coefficients.json').write_text(json.dumps(v)+'\n');print('Only author cells used:',len(a),'(west/core used:',len(r),'); frozen coefficients:',v);raise SystemExit
assert np.allclose(json.loads((d/'fitted-release-coefficients.json').read_text()),F,rtol=0,atol=2e-7)
r,old,new=np.array(json.loads((d/'product-profile.json').read_text())).T
for fl in ['blind-road','seam-gap-road']:
 a=np.array([q[:2]for q in json.loads((d/(fl+'.json')).read_text())['rows']]);s,z=a.T;O=np.abs(np.interp(s,r,old)-z);N=np.abs(np.interp(s,r,new)-z)
 for name,lo,hi in [('core',-1700,-300),('new west',-1700,-920),('shore tie',-400,-80),('old land end',-80,0)]:
  e=(s>=lo)&(s<=hi);p=np.percentile(N[e],[50,90,95,100]);q=np.percentile(O[e],[50,90,95,100]);print(fl,name,'accepted cells',e.sum(),'| absolute metres p50 / p90 / p95 / max: old',np.round(q,4),'new',np.round(p,4))
  if name=='core':assert p[1]<.4 and q[1]>14
  if name=='shore tie':assert max(N[e]-O[e])<=.15
