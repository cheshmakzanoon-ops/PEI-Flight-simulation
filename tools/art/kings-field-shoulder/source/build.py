"""Exact old parent vertices, constrained per-stock-triangle triangulation; AUTHOR heights only."""
from pathlib import Path
import json,sys,hashlib,collections
import numpy as np
from scipy.spatial import Delaunay
from scipy.interpolate import LinearNDInterpolator
from pyproj import Transformer
D=Path(sys.argv[1]);sha=lambda bb:hashlib.sha256(bb).hexdigest();J=lambda p:json.loads((D/p).read_text());A=J('stock.json');attr=J('stock-attrs.json');raw=J('author-dtm.json');cells=J('author-cells.json');assert sha((D/'author-dtm.json').read_bytes())=='ba1f8e5a87ee1719b5fbeb66591e2c5d1134fe95d46e089f81f5798b34dfaa02';auth=np.asarray(raw['rows']);assert len(auth)==1457 and np.array_equal(auth[:,:2],cells['points']);assert np.all(np.isfinite(auth))and np.all(auth[:,2]!=-32767)
origin=np.array(A['origin']);geo=A['geo'];src=Transformer.from_crs(3979,2961,always_xy=True);wt=Transformer.from_crs(4326,2961,always_xy=True)
r,c,y=auth.T;AE,AN=src.transform(2261621+c+.5,371370-r-.5);anchor=np.array([np.mean(AE),np.mean(AN)]);u=np.c_[AE,AN]-anchor;fit=LinearNDInterpolator(Delaunay(u,qhull_options='Qbb Qc Qz Q12'),y)
selected={tuple(ro['cell']):ro for ro in A['rows']};R=np.array([q['xyz']for q in A['rim']])[:,:,[0,2]]
P=[];P0=[];UV=[];blend=[];uvraw=[];meta=[];keyto={};I=[];parents=[];rimI={};oldIndex=[]
# A fixed pair of guard stations in each axis, independent of heights. All 18 original half-plane diagonals retain continuous subdivisions.
ALPHA=.040125 # at least 2.099m here, across the narrowest native old parent.
fractions=np.array([0.,ALPHA]+[i/16. for i in range(1,16)]+[1-ALPHA,1.])
K=len(fractions)-1
for (i,j),ro in selected.items():
 ids=ro['addresses'];xyz=np.array(ro['xyz']);L=np.array([attr['selectedAttributes'][str(k)]['local']for k in ids]);vuv=np.array([attr['selectedAttributes'][str(k)]['uv']for k in ids]);xx=xyz[:,0];zz=xyz[:,2];assert L[0,0]==L[3,0] and L[0,2]==L[1,2];maps=[]
 for iy in range(K+1):
  for ix in range(K+1):
   side=(iy==0 and(i,j-1)not in selected)or(iy==K and(i,j+1)not in selected)or(ix==0 and(i-1,j)not in selected)or(ix==K and(i+1,j)not in selected)
   corner=ix in (0,K)and iy in(0,K)
   if side and not corner:continue
   k=(K*i+ix,K*j+iy);px,pz=(np.float32(L[0,0]+fractions[ix]*(L[1,0]-L[0,0])),np.float32(L[0,2]+fractions[iy]*(L[3,2]-L[0,2])));x=float(px)+origin[0];z=float(pz)+origin[2]
   a=(x-xx[0])/(xx[1]-xx[0]);b=(z-zz[0])/(zz[3]-zz[0]);lamb=np.array([1-a-b,a,0,b])if a+b<=1 else np.array([0,1-b,a+b-1,1-a]);stock=float(lamb@xyz[:,1]);uv=np.float32(lamb@vuv)
   E,N=wt.transform(geo['origin']['lon']+x/geo['lonM'],geo['origin']['lat']-z/geo['latM']);rawH=float(fit(np.array([[E,N]])-anchor)[0]);assert np.isfinite(rawH)
   point=np.array([x,z]);edges=R[:,1]-R[:,0];tau=np.clip(np.sum((point-R[:,0])*edges,axis=1)/np.sum(edges*edges,axis=1),0.,1.);dist=np.linalg.norm(point-R[:,0]-tau[:,None]*edges,axis=1).min();t=np.clip((dist-2.)/10.,0.,1.);w=float(t*t*(3-2*t));target=np.float32(stock+w*(rawH+.12-stock));coord=[float(px),float(target),float(pz)];oldp=[float(px),stock,float(pz)]
   if k in keyto:
    q=keyto[k];assert P[q]==coord and abs(P0[q][1]-oldp[1])<1e-7 and np.array_equal(UV[q],uv)
   else:
    q=keyto[k]=len(P);P.append(coord);P0.append(oldp);UV.append(uv);blend.append(w);meta.append([i,j,ix,iy,dist,rawH]);oldIndex.append(-1)
   if dist<1e-7:
    assert corner
    old=ids[[0 if ix==0 else 1,3 if ix==0 else 2][int(iy==K)]];assert float(target)==xyz[ids.index(old),1]and np.array_equal(L[ids.index(old)],coord)
    if q in rimI:assert rimI[q]==old
    rimI[q]=old;oldIndex[q]=old
   maps.append([ix,iy,q])
 arr=np.array(maps)
 for upper in [False,True]:
  sub=arr[arr[:,0]+arr[:,1]>=K]if upper else arr[arr[:,0]+arr[:,1]<=K]
  tri=Delaunay(fractions[sub[:,:2]],qhull_options='Qbb Qc Qz Q12')
  selectedTris=[]
  for t in tri.simplices:
   p=fractions[sub[t,:2]];cross=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1]);assert cross!=0
   f=sub[t,2].tolist()
   if cross>0:f[1],f[2]=f[2],f[1]
   z0=f.index(min(f));f=f[z0:]+f[:z0];selectedTris.append(f)
  selectedTris.sort();I.extend(selectedTris);parents+= [[i,j,int(upper)]]*len(selectedTris)
P=np.asarray(P,dtype='<f4');P0=np.asarray(P0);UV=np.array(UV,dtype='<f4');I=np.array(I,dtype='<u2');par=np.array(parents);B=np.array(blend);# Vertex-only application is insufficient: a wide boundary facet may interpolate a distant nonzero correction into a metre-wide near region.
# Closed native triangles vs all 16 finite native edges. Contains, endpoint/vertex, and crossing tests handle convex/reentrant corners equally.
allQ=P[I].astype(float)[:,:,[0,2]]+origin[[0,2]];distT=np.full(len(I),np.inf)
def cross2(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
def dpoint(p,a,b):
 d=b-a;t=np.clip(np.sum((p-a)*d,axis=-1)/np.sum(d*d,axis=-1),0.,1.)
 return np.linalg.norm((p-a)-t[...,None]*d,axis=-1)
for a,b in R:
 edge=b-a;q1=np.roll(allQ,-1,axis=1);v=q1-allQ
 di=dpoint(allQ,a,b).min(axis=1)
 for pt in [a,b]:
  di=np.minimum(di,dpoint(pt,allQ,q1).min(axis=1));sg=cross2(v,pt-allQ);di[(sg>=-1.e-9).all(axis=1)|(sg<=1.e-9).all(axis=1)]=0.
 den=cross2(edge,v);ok=np.abs(den)>1e-14;den=np.where(ok,den,1.);ta=cross2(allQ-a,v)/den;tb=cross2(allQ-a,edge)/den;di[(ok&(ta>=0)&(ta<=1)&(tb>=0)&(tb<=1)).any(axis=1)]=0.
 distT=np.minimum(distT,di)
touch=distT<=2.012;lockV=np.unique(I[touch]);beforeY=P[:,1].copy();beforeB=B.copy();P[lockV,1]=P0[lockV,1].astype('<f4');B[lockV]=0.
guardInfo={'guardClearanceWorldM':2.012,'fixedExtraNormalizedStations':[ALPHA,1-ALPHA],'facesInLiteralGuard':int(touch.sum()),'vertsPinnedToOriginalPlane':len(lockV),'previouslyMovingNowStockVertices':int((beforeY[lockV]!=P[lockV,1]).sum()),'farthestSuchKnotFromFiniteRimM':float(np.max([meta[i][4] for i in lockV[beforeY[lockV]!=P[lockV,1]]])),'maximumAdjustedYMetres':float(np.abs(beforeY[lockV]-P[lockV,1]).max()),'trueBoundOnAllGuardFaceAbsoluteYErrorM':float(np.max(np.abs(P[lockV,1]-P0[lockV,1])))}
assert guardInfo['trueBoundOnAllGuardFaceAbsoluteYErrorM']<2.e-6 and np.max(meta,axis=0)[4]>12.
nV=np.zeros(P.shape,float);vv=P[I].astype(float);cross=np.cross(vv[:,1]-vv[:,0],vv[:,2]-vv[:,0]);assert np.all(cross[:,1]>.0002);ed=collections.defaultdict(list)
for k,t in enumerate(I):
 for v in t:nV[v]+=cross[k]
 for u,v in zip(t,np.roll(t,-1)):
  ed[tuple(sorted([int(u),int(v)]))].append(1 if u>v else -1)
solo=[k for k,v in ed.items()if len(v)==1];assert len(solo)==len(A['rim'])==16 and all(v in rimI for edge in solo for v in edge);assert all(len(v)==1 or(len(v)==2 and sum(v)==0)for v in ed.values());assert set(tuple(sorted((rimI[u],rimI[v])))for u,v in solo)==set(tuple(sorted(q['addresses']))for q in A['rim'])
nV/=np.linalg.norm(nV,axis=1)[:,None];stockNormal=np.array(attr['selectedAttributes'][str(next(iter(rimI.values())))]['normal']);assert all(np.array_equal(q['normal'],stockNormal)for q in attr['selectedAttributes'].values());nV=nV*B[:,None]+stockNormal*(1-B[:,None]);nV/=np.linalg.norm(nV,axis=1)[:,None];normal=nV.astype('<f4')
for q,old in rimI.items():assert np.array_equal(normal[q],attr['selectedAttributes'][str(old)]['normal'])and np.array_equal(UV[q],attr['selectedAttributes'][str(old)]['uv'])
# A small unambiguous transport for reviewer: full emitted local F32 triples, local vertex refs and exact per-parent face interval.
for key,data in [('position',P),('normal',normal),('uv',UV),('faces',I),('parents',par.astype('u1')),('rim-addresses',np.array(oldIndex,dtype='<i4')),('weight',B.astype('<f4'))]:
 (D/(key+'.bin')).write_bytes(data.tobytes())
verts=len(P);tri=len(I);bounds=np.array(A['rows'][0]['xyz']);yDelta=P[:,1]-P0[:,1];sa={'scope':'Author-only exact standalone 9-cell correction before blind point read. World=tile.origin+little-endian Float32 XYZ. Index uint16 triples relative to these local vertices; row in parents.bin = logical [ix,iz,oldTriangle] for corresponding face. Actual analytic .12m game lift included in both old/new.','origin':origin.tolist(),'continuousClosedOriginalRimGuard':guardInfo,'sourceSampleCount':len(auth),'sourceDTMHeightM':[float(np.min(y)),float(np.max(y))],'sourceHeightsClampedOrRefit':False,'rimEdges':len(solo),'localVertices':verts,'localTriangles':tri,'oldVerticesSharedAtRim':len(rimI),'stockTargetTriangles':18,'triangleDelta':tri-18,'stockRimSigned':A['pins']['rimPNUV'],'sourceDigest':sha((D/'author-dtm.json').read_bytes()),'sourceRanging':sha((D/'author-custody.json').read_bytes()),'sourceFitSHA':sha((D/'build.py').read_bytes()),'authorDisplacementQuantilesMetres':np.quantile(yDelta,[0,.25,.5,.75,1]).tolist(),'worstNativeFaceSlopeDegrees':float(np.rad2deg(np.arctan2(np.linalg.norm(cross[:,[0,2]],axis=1),cross[:,1])).max()),'nominalAreaWorldSquareMetres':float(cross[:,1].sum()/2.),'sha256':{f:sha((D/(f+'.bin')).read_bytes())for f in ['position','normal','uv','faces','parents','rim-addresses','weight']},'boundsAfter':[P.min(axis=0).tolist(),P.max(axis=0).tolist()]}
(D/'mesh.json').write_text(json.dumps(sa,indent=2)+'\n');print(json.dumps(sa,indent=1))
