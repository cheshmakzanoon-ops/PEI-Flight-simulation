from pathlib import Path
from PIL import Image
import numpy as np,json,gzip,sys,hashlib
from collections import Counter,defaultdict
D=Path(sys.argv[1]);H=Path(sys.argv[2]);R=D/'ray';source=json.load(open(R/'pins.json'));j=json.load(open(D/'raw/receipt.json'));C=json.load(open(H/'public/world/cover.json'));cover=np.frombuffer(gzip.decompress((H/'public/world'/C['file']).read_bytes()),dtype='u1').reshape(C['height'],C['width'],2)[:,:,1]
P=np.fromfile(R/'ground-P.bin','<f4').reshape(-1,3).astype(float)+source['terrain']['origin'];UV=np.fromfile(R/'ground-UV.bin','<f4').reshape(-1,2).astype(float);E=np.fromfile(R/'ground-E.bin','<u2').reshape(-1,3);G=P[E];GU=UV[E];B=np.fromfile(R/'bank-P.bin','<f4').reshape(-1,6,3).astype(float)
bounds=np.array(source['source']['bounds']);w,h=1080,640;lower,upper=bounds[[0,1]],bounds[[2,3]];extent=upper-lower
def cov(uv):
 ar=np.clip(uv*np.array([C['width'],C['height']])-.5,0,np.array([C['width']-2,C['height']-2]));k,l=np.floor(ar).astype('i');f,g=ar-[k,l]
 return 2*((1-f)*(1-g)*float(cover[l,k])+f*(1-g)*float(cover[l,k+1])+g*(1-f)*float(cover[l+1,k])+f*g*float(cover[l+1,k+1])-128)
def box_select(xyz,vp,x0,y0,x1,y1):
 a=np.concatenate((xyz,np.ones(xyz.shape[:2]+(1,))),axis=2)@vp.T
 # Include any triangle crossing the eye plane; far-near rows checked by actual elevation and positive depth below.
 front=a[:,:,3]>0;px=a[:,:,:2]/np.where(np.abs(a[:,:,3,None])>1.e-13,a[:,:,3,None],np.inf)*np.array([w/2,-h/2])+[w/2,h/2]
 return front.any(1)&((~front.all(1))|((px[:,:,0].min(1)<x1+1)&(px[:,:,0].max(1)>x0-1)&(px[:,:,1].min(1)<y1+1)&(px[:,:,1].max(1)>y0-1)))
def table(tris,eye):
 t0=tris[:,0];u=tris[:,1]-t0;v=tris[:,2]-t0;n=np.cross(u,v);uu=(u*u).sum(1);uv=(u*v).sum(1);vv=(v*v).sum(1);g=uu*vv-uv*uv
 return t0,u,v,n,((t0-eye)*n).sum(1),uu,uv,vv,g
def cast(tab,eye,ray):
 t0,u,v,n,numer,uu,uv,vv,gh=tab
 with np.errstate(divide='ignore',invalid='ignore'):
  ds=numer/np.einsum('ij,j->i',n,ray);hits=eye[None,:]+ds[:,None]*ray;off=hits-t0
  a=(off*u).sum(1);b=(off*v).sum(1);s=(vv*a-uv*b)/gh;t=(uu*b-uv*a)/gh
 mask=(ds>0)&(s>=-1.e-10)&(t>=-1.e-10)&(s+t<=1+1.e-10)
 ks=np.flatnonzero(mask);return [(float(ds[k]),int(k),np.array([1-s[k]-t[k],s[k],t[k]]),hits[k]) for k in ks[np.argsort(ds[ks])]]
def stat(arr):
 A=np.array(arr);return [float(np.min(A)),float(np.median(A)),float(np.max(A))] if len(A)else []
def coverage_stock_height(x,z):
 # Local entire N112 grid triangles are monotonic X for each row, Z for each col.
 X=P.reshape(113,113,3);ix=max(0,min(111,np.searchsorted(X[0,:,0],x)-1));iz=max(0,min(111,np.searchsorted(X[:,0,2],z)-1));item=G[(iz*112+ix)*2:(iz*112+ix)*2+2]
 for tri in item:
  p0,p1,p2=tri;A=np.array([[p1[0]-p0[0],p2[0]-p0[0]],[p1[2]-p0[2],p2[2]-p0[2]]]);ww=np.linalg.solve(A,np.array([x-p0[0],z-p0[2]]))
  if min(ww)>=-1.e-6 and sum(ww)<=1.000001:return p0[1]+ww[0]*(p1[1]-p0[1])+ww[1]*(p2[1]-p0[1])
 raise ValueError(('not in ground',x,z,ix,iz))
def source_sky():
 S=np.array([[.59719,.35458,.04823],[.076,.90834,.01566],[.02840,.13383,.83777]]);O=np.array([[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]]);c=S@(np.array([.52,.65,.77])/.6);c=O@((c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081));return np.round(255*(1.055*np.maximum(c,0)**(1/2.4)-.055)).astype(int)
sky=source_sky();out=[]
for fi,f in enumerate(j['frames']):
 pdir=D/'raw';rgb=np.asarray(Image.open(pdir/f'{fi}-real.png'))[:,:,:3];images={s:np.asarray(Image.open(pdir/f'{fi}-{s}.png')) for s in ['A','B','NA','NB']};signed=(images['A']!=images['B']).any(2);control=(images['NA']!=images['NB']).any(2);ys,xs=np.nonzero((rgb==sky).all(2));vp=np.reshape(f['projection'],[4,4],order='F')@np.reshape(f['view'],[4,4],order='F');iv=np.linalg.inv(vp);eye=np.array(f['eye']);rBounds=min(xs),min(ys),max(xs),max(ys)
 gs=box_select(G,vp,*rBounds);gb=G[gs];ug=GU[gs];gix=np.flatnonzero(gs)
 bt=B.reshape(-1,3,3);bs=box_select(bt,vp,*rBounds);bix=np.flatnonzero(bs);tab=table(gb,eye);bank=table(bt[bs],eye)
 xxb= B[:,0][:,[0,2]];xxf=B[:,1][:,[0,2]]-xxb;ns=np.stack([-xxf[:,1],xxf[:,0]],axis=1);d2=(xxf*xxf).sum(1)
 def receive(x,y):
  rd=iv@np.array([2*x/w-1,1-2*y/h,0.,1.]);v=rd[:3]/rd[3]-eye;v/=np.linalg.norm(v);to=(-.055-eye[1])/v[1];wetxyz=eye+to*v
  sea=cov((wetxyz[[0,2]]-lower)/extent)
  g=cast(tab,eye,v);bh=cast(bank,eye,v);land=[]
  for dd,k,ww,xyz in g:
   if dd>to+100:break
   dst=cov(ww@ug[k]);land.append((dd,dst,gix[k],xyz))
  # First geometric curtain-plane crossing, with Y bounds explicitly ignored to pin the top deficit (not the top-only support).
  with np.errstate(divide='ignore',invalid='ignore'):
   dist=(ns*(xxb-eye[[0,2]])).sum(1)/(ns@v[[0,2]]);hit=eye[[0,2]]+dist[:,None]*v[[0,2]];ff=((hit-xxb)*xxf).sum(1)/d2
  valid=(ff>=0)&(ff<=1)&(dist>0)&(dist<to);reg=None
  if valid.any():
   li=np.flatnonzero(valid);k=li[np.argmin(dist[li])];u=ff[k];top=B[k,2,1]*(1-u)+B[k,5,1]*u;full=eye+dist[k]*v;oldground=coverage_stock_height(*full[[0,2]])
   reg=(int(k),float(u),float(full[1]-top),float(oldground-top),cov((full[[0,2]]-lower)/extent))
  return {'dy':float(v[1]),'sea':float(sea),'terrainMaxCoast':max((x[1]for x in land),default=None),'terrainFirst':float(land[0][1])if land else None,'terrainHits':len(land),'bankSolid':sum(h[0]<=to+2 for h in bh),'atRim':reg,'eligibleSurfaceHits':int(sea<0)+len([q for q in land if q[1]>=0])+sum(h[0]<=to+2 for h in bh)}
 marks=defaultdict(list);classify=Counter();comps=Counter()
 for x,y in zip(xs,ys):
  runs=[receive(x+u,y+v)for u,v in [(0.5,.5),(.375,.125),(.875,.375),(.125,.625),(.625,.875),(.375,.875),(.875,.625),(.125,.375),(.625,.125)]]
  c=runs[0];stable=all(q['eligibleSurfaceHits']==0 for q in runs);cp='negative' if stable else'edge';
  classify[cp]+=1;classify['centreClear'if c['eligibleSurfaceHits']==0 else'centreHits']+=1;marks['raw'].append((x.item(),y.item(),cp,c))
  if c['atRim'] is not None:
   k,u,over,gdiff,cvr=c['atRim'];comps[str(k)]+=1;marks['over'].append(over);marks['groundRimDelta'].append(gdiff);marks['rimCover'].append(cvr)
  for q in runs:
   if q['terrainMaxCoast']is not None:marks['landcover'].append(q['terrainMaxCoast'])
   marks['waterCover'].append(q['sea']);marks['skyRay'].append(q['dy']);marks['bankSolid'].append(q['bankSolid'])
  if stable:marks['stable'].append((x.item(),y.item(),c))
 score={'t':f['pose']['t'],'pixelCount':len(xs),'observedRGB':sky.tolist(),'wholeMaskOverlap':int(signed[ys,xs].sum()),'neighborMaskOverlap':int(control[ys,xs].sum()),'outcomes':dict(classify),'triangleCounts':{'g':int(gs.sum()),'b':int(bs.sum())},'centreRimByOriginalQuad':dict(comps),'minMedianMax':{k:stat(marks[k])for k in ['over','groundRimDelta','rimCover','landcover','waterCover','skyRay','bankSolid']},'representativeAll9Clear':marks['stable'][::max(1,len(marks['stable'])//5)]}
 print(fi,score['outcomes'],score['minMedianMax'],score['centreRimByOriginalQuad'],flush=True);out.append(score)
 (R/f'samples-{fi}.json').write_text(json.dumps(marks['raw'],default=lambda a:float(a),separators=(',',':')))
(R/'sky-rim-score.json').write_text(json.dumps({'source':source,'scope':'All exact sky-candidate RGB pixels in the entire two original full images. Centre + 2 common reflected four-sample lattices per pixel. R187 stock N112 P/UV/E, 1395 actual old regular curtain quads, 8-14 authentic four-way rim and original signed texture base. Values are mathematical ray maxima (no native owner recolor, no assertion of exact unknown hardware sample allocation).','poses':out},default=lambda a:float(a),indent=2)+'\n')
