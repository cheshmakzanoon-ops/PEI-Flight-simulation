from pathlib import Path
from scipy.spatial import cKDTree
import numpy as np,json,sys
d=Path(sys.argv[1]);f=np.load(d/'split.npz');o=f['origin'];mode=sys.argv[2]
def ordinary(q):
 return dict(n=len(q),single=int((q[:,4]==1).sum()),zSummary=np.percentile(q[:,2],[0,10,50,90,100]).round(4).tolist())
if mode=='fit':
 a=f['author'];p=a[:,:2]-o
 c=np.array([.48,4.84]);ins=np.linalg.norm(p-c,axis=1)<3.18
 deck=ins&(a[:,2]>11.1)&(a[:,2]<11.55);dc=p[deck]
 scores=[]
 for ang in np.linspace(0,90,1801):
  theta=ang*np.pi/180;D=np.array([[np.cos(theta),-np.sin(theta)],[np.sin(theta),np.cos(theta)]]);cp=dc@D;arr=np.sort(cp,axis=0)
  mn=arr[0];mx=arr[-1];side=mx-mn
  scores.append((max(side)+0.40*abs(side[0]-side[1]),ang,side.tolist(),((mx+mn)*.5@D.T).tolist(),D))
 _,th,side,cen,D=min(scores,key=lambda a:a[0]);roof=ins&(a[:,2]>13.38)&(a[:,2]<14.17)
 # Recover underlying ground/elev datum from nearest off-foot determined physically (never inside a structure).
 g=f['ground'];gd=g[:,:2]-(cen+o);local= (np.linalg.norm(gd,axis=1)>=3.35)&(np.linalg.norm(gd,axis=1)<=6.35)
 # classify the recorded apron actually supporting the base: both source bands are reported.
 p20,p50,p80=np.percentile(g[local,2],[20,50,80]);
 ans=dict(centerNative=(o+cen).tolist(),angle=th,square=side,measuredDeckZ=float(np.median(a[deck,2])),measuredCapZ=float(np.median(a[roof,2])),deck=ordinary(a[deck]),cap=ordinary(a[roof]),groundBand=[float(p20),float(p50),float(p80)],apronCount=int(local.sum()),halfwidth=(max(side)+.20)/2)
 print(ans);(d/'cap-seal.json').write_text(json.dumps(ans,indent=1)+'\n')
elif mode=='review':
 j=json.loads((d/'cap-seal.json').read_text());a=f['held'];p=a[:,:2]-j['centerNative'];th=j['angle']*np.pi/180;D=np.array([[np.cos(th),-np.sin(th)],[np.sin(th),np.cos(th)]]);uv=np.abs(p@D);side=uv.max(1);mid=np.linalg.norm(p,axis=1)
 # Fixed abs vertical tolerance for measured platform vs independent roof; no held fitting.
 deck=(side<j['halfwidth']+.30)&(side>1.40);cap=(mid<1.35);z=a[:,2];dH=(abs(z-j['measuredDeckZ'])<.17)&deck;cH=(abs(z-j['measuredCapZ'])<.54)&cap
 outside=(side>j['halfwidth']+.5)&(side<j['halfwidth']+1.5)
 # Enclosing-square exceedance diagnostic for held near-height hits, separately from inside-only adequacy.
 inclDeck=(mid<3.4)&(abs(z-j['measuredDeckZ'])<.17)
 print('held platform/roof positive',int(dH.sum()),int((dH&(a[:,4]==1)).sum()),int(cH.sum()),int((cH&(a[:,4]==1)).sum()),'outside',int((outside&inclDeck).sum()))
 print('held accepted Z',np.percentile(z[dH],[0,50,100]),np.percentile(z[cH],[0,50,100]),'radial aperture outside expected ±0.30',int((inclDeck&(side>j['halfwidth']+.30)).sum()),'of',int(inclDeck.sum()))
 accepted=dH.sum()>=12 and (dH&(a[:,4]==1)).sum()>=4 and cH.sum()>=8 and(cH&(a[:,4]==1)).sum()>=2 and(abs(np.median(z[dH])-j['measuredDeckZ'])<.12) and np.sum(inclDeck&(side>j['halfwidth']+.30))<=1
 if not accepted:raise ValueError('held native deck/cap geometry gate failed')
 print('held deck/cap: PASS')
