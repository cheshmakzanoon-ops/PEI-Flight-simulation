"""Exact, data-only surface-vs-current bare-ground bounds; solve each affine/bilinear clipped edge's extrema."""
from pathlib import Path
import numpy as np, gzip,json,sys,hashlib,struct,math,collections
D,H=map(Path,sys.argv[1:3]);raw=json.loads(gzip.decompress((D/'stock-and-overview.json.gz').read_bytes())); t=raw['tiles'][0];X0,Z0=t['origin'];roots=json.loads(gzip.decompress((D/'roots-qualification-input.json.gz').read_bytes()));mlx,mlz=roots['scale'];w=H/'public/world';spec=json.loads((w/'terrain.json').read_text());a,b,c,e=spec['bounds']
T=np.frombuffer(gzip.decompress((w/spec['file']).read_bytes()),'<i2').reshape(spec['height'],spec['width']);assert hashlib.sha256(T.tobytes()).hexdigest()==raw['pins']['terrain']
left=(a+63.2)*mlx-X0;right=(c+63.2)*mlx-X0;top=(46.5-e)*mlz-Z0;bottom=(46.5-b)*mlz-Z0;Dx=(right-left)/spec['width'];Dz=(bottom-top)/spec['height'];left+=Dx*.5;top+=Dz*.5
def polygons(mesh):
 P=np.fromfile(D/(mesh+'-P.bin'),'<f4').reshape(-1,3).astype(float);E=np.fromfile(D/(mesh+'-E.bin'),'<u2').reshape(-1,3);C=P[E].mean(axis=1)
 orig=np.fromfile(D/'old-P.bin','<f4').reshape(-1,3);x=orig[:113,0];z=orig[::113,2];ids=(np.searchsorted(x,C[:,0],side='right')-1)+112*(np.searchsorted(z,C[:,2],side='right')-1)
 return P,E,ids
def cut(ps,f):
 if not len(ps):return []
 out=[];a=ps[-1];da=f(a)
 for b in ps:
  db=f(b)
  if (da>=0)!=(db>=0):out.append(a+(b-a)*(da/(da-db)))
  if db>=0:out.append(b)
  a,da=b,db
 return out
class Ext:
 def __init__(self):self.lo=1e20;self.hi=-1e20;self.n=0
 def accept(self,n):self.lo=min(n,self.lo);self.hi=max(n,self.hi);self.n+=1
 def merge(self,o):self.accept(o.lo);self.accept(o.hi)
 def get(self):return [self.lo,self.hi]
def extrema(poly,fun):
 ex=Ext()
 for i,pt in enumerate(poly):
  q=poly[i-1];a=fun(q);b=fun(pt);mid=fun((q+pt)*.5);ex.accept(a);ex.accept(b)
  # quadratic coefficients on a closed edge of this clipped piece. Bilinear Hessian is indefinite or zero.
  A=2*(a+b-2*mid);B=b-a-A
  if A and 0<-B/(2*A)<1:ex.accept(a+B*(-B/(2*A))+A*(-B/(2*A))**2)
 return ex
def bytriangle(tri):
 xyz=tri[:,[0,2,1]];est={k:Ext() for k in ['gamePhysical','newOrOldDraw','stockContactMinusDraw']};count=0
 xs=xyz[:,0];zs=xyz[:,1]
 for iz in range(math.floor((zs.min()-top)/Dz),math.floor((zs.max()-top)/Dz)+1):
  sy=top+iz*Dz
  for ix in range(math.floor((xs.min()-left)/Dx),math.floor((xs.max()-left)/Dx)+1):
   sx=left+ix*Dx;r=xyz
   for f in [lambda p:p[0]-sx,lambda p:sx+Dx-p[0],lambda p:p[1]-sy,lambda p:sy+Dz-p[1]]:r=cut(r,f)
   if len(r)<3:continue
   g=T[iz:iz+2,ix:ix+2].astype('float64');assert (g>0).all()
   def base(p):
    u=(p[0]-sx)/Dx;v=(p[1]-sy)/Dz;return .12+g[0,0]*(1-u)*(1-v)+g[0,1]*u*(1-v)+g[1,0]*(1-u)*v+g[1,1]*u*v
   for key,fn in [('gamePhysical',base),('newOrOldDraw',lambda p:p[2]),('stockContactMinusDraw',lambda p:base(p)-p[2])]:est[key].merge(extrema(r,fn))
   count+=1
 return est,count
clean=sorted(r['q'] for r in t['cells']);cache={}
for K in ['old','local']:
 P,E,I=polygons(K);G={q:{k:Ext() for k in ['gamePhysical','newOrOldDraw','stockContactMinusDraw']} for q in clean};n=0;faces=0
 for q in clean:
  for face in E[I==q]:
   r,c=bytriangle(P[face]);n+=c;faces+=1
   for key in r:G[q][key].merge(r[key])
 cache[K]={'faces':faces,'clippedAtlasTriangles':n,'all':{key:[min(g[key].lo for g in G.values()),max(g[key].hi for g in G.values())] for key in r},'parents':{q:{k:ex.get() for k,ex in g.items()} for q,g in G.items()}}
bounds={}
for q in clean:
 O=cache['old']['parents'][q]['stockContactMinusDraw'];N=cache['local']['parents'][q]['newOrOldDraw'];bounds[q]=[N[0]+min(0,O[0]),N[1]+max(0,O[1])]
# Changed outside topology, not ever claiming pre-existing 2m photometric collar. Affine exact old half comparison for every actual changed outside face.
Po,Eo,Io=polygons('old');Pn,En,In=polygons('local');chg=[];num=0;worst=0.
for q in set(In)-set(clean):
 old=Eo[Io==q];new=En[In==q]
 if np.array_equal(old,new):continue
 chg.append(int(q));cn=q%112;rn=q//112;xx=Po[cn,0];XX=Po[cn+1,0];zz=Po[113*rn,2];ZZ=Po[113*(rn+1),2];ys=Po[[q+rn,q+rn+1,q+rn+113,q+rn+114],1]; nw,ne,sw,se=ys
 for f in new:
  tri=Pn[f];uv=lambda p:((p[0]-xx)/(XX-xx),(p[2]-zz)/(ZZ-zz))
  for sgn in (-1,1):
   pts=cut(tri,lambda p:sgn*(sum(uv(p))-1))
   for p in pts:
    u,v=uv(p);stock=nw+(ne-nw)*u+(sw-nw)*v if sgn==-1 else se+(sw-se)*(1-u)+(ne-se)*(1-v);worst=max(worst,abs(p[1]-stock));num+=1
obj={'scope':'Continuous mathematical 19-parent bounds in this renderer only (m+game .12 lift). S=current positive bilinear base atlas contact; O=old submitted facets; N=new isolated 19-parent detached draw. Positive S-N means aircraft gear could stop above new visible surface. No proposed contact is mounted or verified. Future arbitrary residual retention h=N+r*(S−O) for 0<=r<=1 bounded per parent, not an implemented lease, no trajectory or safety claim.',
'old':cache['old'],'local':cache['local'],'hypotheticalTaperedContactVerticalBounds':[min(r[0] for r in bounds.values()),max(r[1] for r in bounds.values())],'parentTaperBounds':bounds,'exteriorChangedTopologyParentWords':sorted(chg),'exteriorContinuousHeightErrorM':worst,'exteriorPiecewiseAffineExtremaChecked':num,'outsideNote':'Pre-existing 4x adaptive stitch retriangulates adjacent original faces. No exact outside-index or 2m internal collar claim. Phase is detached.'}
(D/'CONTACT-ENVELOPE.json').write_text(json.dumps(obj,indent=2)+'\n');print({k:cache[k]['all'] for k in cache},obj['hypotheticalTaperedContactVerticalBounds'],len(chg),worst)
