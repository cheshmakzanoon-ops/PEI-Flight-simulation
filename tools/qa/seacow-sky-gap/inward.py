"""No fitted curves, sample or proposed geometry. Check the only potential shared point of the two closed source cells against the exact signed texture."""
import numpy as np,json,gzip,hashlib,sys
from pathlib import Path
R,H=map(Path,sys.argv[1:3]);D=Path(__file__).parent;h=lambda b:hashlib.sha256(b).hexdigest();bank=np.fromfile(R/'bank-P.bin','<f4').reshape(-1,6,3);src=json.load(open(R/'pins.json'))['source'];cmeta=json.load(open(H/'public/world/cover.json'));c=gzip.decompress((H/'public/world'/cmeta['file']).read_bytes());assert h(c)==src['cover'];HH,WW=src['coverShape'];z=np.frombuffer(c,'u1').reshape(HH,WW,2)[:,:,1];L,T,RR,B=src['bounds'];origin=np.array([L,T]);size=np.array([(RR-L)/WW,(B-T)/HH]);cells=[]
for n in [1236,1221]:
 p=bank[n].astype(np.float64);a,bb=p[0,[0,2]],p[1,[0,2]]
 ij=np.floor(((a+bb)*.5-origin)/size-.5).astype(int);cells.append(tuple(ij))
(i,j),(k,l)=cells;assert (i,j,k,l)==(1070,1839,1071,1838)
candidates=sorted(set((x,y)for x in [i,i+1]for y in [j,j+1])&set((x,y)for x in[k,k+1]for y in[l,l+1]));assert candidates==[(1071,1839)]
x,y=map(int,candidates[0]);actual=int(z[y,x]);assert actual!=129,'Only this branch would be permitted to proceed to the other frozen tests.'
out={'gate':'before any curve construction','locked':h((D/'ONE-POSITIVE-PRELOCK.json').read_bytes()),'stockCover':h(c),'stockCurtainP':h((R/'bank-P.bin').read_bytes()),'cells':{str(id):[int(v)for v in q] for id,q in zip([1236,1221],cells)},'domainIntersection':{'type':'single original grid point; cells corner-adjacent, not edge-adjacent','grid':[x,y],'sourceXZ':(origin+size*(np.array([x,y])+.5)).tolist(),'originalStoredG':actual,'gameDistanceM':2*(actual-128)},'onlyPermittedPositiveG':129,'connectedWithinTwoCells':False,'result':'HOLD: no one continuous strictly-positive contour can exist between these two source cells. Their single common point is zero, not positive. This obstruction applies to any strictly-positive variable-height curve in the union, not just a fixed positive isoline. No native attempt, no grade, no neighboring source cell, no relocation or new authority.'}
(D/'SEALED-TOPOLOGY.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
