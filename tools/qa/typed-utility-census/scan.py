"""Known-candidate stock projection only; cannot classify native opacity or draw roles."""
from pathlib import Path
import sys,json,itertools
import numpy as np
from scipy.ndimage import label
F,OUT=map(Path,sys.argv[1:])
assert not OUT.exists()
G=json.loads(F.read_bytes())
W,H=1080,700
M=lambda x:np.array(x,dtype=np.float64).reshape(4,4,order='F')
X,Y=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5)
HUD=np.zeros((H,W),bool)
# Prior actual ordinary Chase 1080×700 HUD plus deliberately oversized hull.
for x0,y0,x1,y1 in [(34,17,1046,55),(34,592,391,657),(961,620,1046,657),(0,677,1080,700),(340,346,748,464)]:
 HUD|=(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)
def clip(Q):
 v=[]
 for a,b in zip(Q,np.roll(Q,-1,axis=0)):
    aa,bb=a[3]-.08,b[3]-.08
    if aa>=0:v.append(a)
    if (aa>=0)!=(bb>=0):v.append(a+(b-a)*(aa/(aa-bb)))
 return [np.stack([v[0],v[i],v[i+1]])for i in range(1,len(v)-1)]
def stamp(world,m,d,owner,id):
 p=np.column_stack((world,np.ones(len(world))))@m.T
 for T in clip(p):
    ndc=T[:,:3]/T[:,3,None]
    q=(ndc[:,:2]*[1,-1]+1)*[W/2,H/2]
    x0,y0=np.maximum(np.floor(q.min(0)),[0,0]).astype(int)
    x1,y1=np.minimum(np.ceil(q.max(0)),[W,H]).astype(int)
    if x1<=x0 or y1<=y0:continue
    a,b,c=q;div=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(div)<1e-12:continue
    i,j=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
    u=((b[1]-c[1])*(i-c[0])+(c[0]-b[0])*(j-c[1]))/div
    v=((c[1]-a[1])*(i-c[0])+(a[0]-c[0])*(j-c[1]))/div
    w=1-u-v
    z=u*ndc[0,2]+v*ndc[1,2]+w*ndc[2,2]
    a=d[y0:y1,x0:x1];b=owner[y0:y1,x0:x1]
    q=(u>=0)&(v>=0)&(w>=0)&(z>=-1)&(z<=1)&(z<a)
    b[q]=id;a[q]=z[q]
rows=[]
for i,row in enumerate(G['targetRows'],1):
 rows.append((i,row['type'],row['tile']+'/'+str(row['ordinal']),row['centre'],np.array(row['wall']),np.array(row['roof'])))
results=[]
for f in G['frames']:
 observer=np.asarray(f['eye'])[[0,2]]
 d=np.full((H,W),np.inf);o=np.zeros((H,W),dtype=np.int32);m=M(f['P'])@M(f['V'])
 for i,kind,uid,C,Walls,Roof in rows:
    if np.linalg.norm(observer-C)>1100:continue
    for T in Roof:stamp(T,m,d,o,-i)
    for T in Walls:stamp(T,m,d,o,i)
 cps=np.bincount(o[(o>0)&~HUD].ravel(),minlength=len(rows)+1)
 for kind in ('garage','shed'):
    seen=[(p,n)for i,k,p,*_ in rows if k==kind and (n:=int(cps[i]))>=24]
    total=sum(n for _,n in seen); sizable=sum(n>=120 for _,n in seen)
    m0=np.isin(o,[i for i,k,p,*_ in rows if k==kind and cps[i]>=24])&~HUD
    kv,n=label(m0,structure=np.ones((3,3),bool));big=int(np.bincount(kv.ravel())[1:].max()) if n else 0
    results.append(dict(route=f['route'],threshold=f['threshold'],moved=f['moved'],agl=f['agl'],family=kind,largeOwners=sizable,centresWhileUnobstructed=total,largest=big,owners=sorted(seen,key=lambda q:-q[1])[:12]))
passing=[]
for a,b in itertools.combinations(results,2):
 if a['route']!=b['route'] or a['family']!=b['family'] or not 25<=b['threshold']-a['threshold']<=125:continue
 if min(a['largeOwners'],b['largeOwners'])<3 or min(a['centresWhileUnobstructed'],b['centresWhileUnobstructed'])<1200:continue
 passing.append(dict(minCapacity=min(a['centresWhileUnobstructed'],b['centresWhileUnobstructed']),cuts=[a,b]))
passing.sort(key=lambda r:-r['minCapacity'])
OUT.write_text(json.dumps({'scope':'CPU field report. Exact typed-source stock candidate shells projected prospectively. Self/candidate-peer roofs occlude; unknown other buildings, trees, and actual native roles not certified. Prior HUD/hull conservative proxy. No routing or game changes.',
 'counts':len(results), 'promisingIfActuallyVisible':passing[:10], 'peak':sorted(results,key=lambda r:-r['centresWhileUnobstructed'])[:30]},indent=2)+'\n')
print(json.dumps(passing[:3],indent=2))
