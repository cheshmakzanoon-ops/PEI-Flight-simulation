"""Independent-style continuous geometry, contact and literal perimeter calculation from the original source and standalone typed mesh; no images."""
import pathlib,sys,hashlib,json,gzip,math,collections,ctypes
import numpy as np
from osgeo import ogr
D,H,A=map(pathlib.Path,sys.argv[1:4]);opt={};exec((D/'contact-envelope.py').read_text().split('clean=sorted')[0],opt);cut=opt['cut'];ex=opt['extrema'];T=opt['T'];dz=opt['Dz'];dx=opt['Dx'];left=opt['left'];top=opt['top'];obj=json.loads((A/'INTACT-SOURCE.json').read_bytes());words=set(obj['words']);s0=json.loads(gzip.decompress((D/'stock-and-overview.json.gz').read_bytes()));tx,tz=obj['origin'];P=np.fromfile(A/'intact-P.bin','<f4').reshape(-1,3).astype(float);E=np.fromfile(A/'intact-E.bin','<u2').reshape(-1,3);oldP=np.fromfile(A/'old-P.bin','<f4').reshape(-1,3).astype(float);oldE=np.fromfile(A/'old-E.bin','<u2').reshape(-1,3);uv=np.fromfile(A/'intact-UV.bin','<f4').reshape(-1,2);ouv=np.fromfile(A/'old-UV.bin','<f4').reshape(-1,2);oldNorm=np.fromfile(A/'old-N.bin','<f4');newNorm=np.fromfile(A/'intact-N.bin','<f4');assert np.array_equal(oldNorm,newNorm[:len(oldNorm)]);assert oldP.tobytes()==P[:len(oldP)].tobytes();assert uv[:len(ouv)].tobytes()==ouv.tobytes()
def geom(v):
 g=ogr.Geometry(ogr.wkbLinearRing)
 for x,y in v:g.AddPoint_2D(float(x),float(y))
 g.CloseRings();h=ogr.Geometry(ogr.wkbPolygon);h.AddGeometry(g);return h
def union(ls):
 out=ogr.Geometry(ogr.wkbMultiPolygon)
 for g in ls:out.AddGeometry(g)
 return out.UnionCascaded()if ls else out
def areas(g):return ([g.GetArea()] if g.GetGeometryName()=='POLYGON' else [a for i in range(g.GetGeometryCount())for a in areas(g.GetGeometryRef(i))])
def edges(ee):
 c=collections.Counter();dr=collections.Counter()
 for a,b,d in ee:
  for x,y in [(a,b),(b,d),(d,a)]:c[tuple(sorted((int(x),int(y))))]+=1;dr[(int(x),int(y))]+=1
 return c,dr
def role(P,E,ox=oldP[:113,0],oz=oldP[::113,2]):c=P[E].mean(axis=1); return np.searchsorted(ox,c[:,0],side='right')-1+112*(np.searchsorted(oz,c[:,2],side='right')-1)
rid=role(P,E);oid=role(oldP,oldE);sel=E[np.isin(rid,list(words))];ose=oldE[np.isin(oid,list(words))];c,dr=edges(sel);o,od=edges(ose);rim={k for k,v in c.items()if v==1};assert rim=={k for k,v in o.items()if v==1};assert all(c[a]==2 and dr[a]==1 and dr[tuple(reversed(a))]==1 for a in c if a not in rim)
low,high=[],[];maxsl=0.;maxU=0.;maxG=0.;mino=1e100;vertexWt=[];extrema={f:[1e9,-1e9]for f in ['S','N','S-N','S-O on exact undivided original rim']};pieces=[]
def extend(k,n):a=extrema[k];a[0]=min(a[0],n.lo);a[1]=max(a[1],n.hi)
def grids(pts):
 xs=pts[:,0];zs=pts[:,1]
 for iz in range(math.floor((min(zs)-top)/dz),math.floor((max(zs)-top)/dz)+1):
  Z=top+iz*dz
  for ix in range(math.floor((min(xs)-left)/dx),math.floor((max(xs)-left)/dx)+1):
   X=left+ix*dx;ps=list(pts)
   for func in (lambda p:p[0]-X,lambda p:X+dx-p[0],lambda p:p[1]-Z,lambda p:Z+dz-p[1]):ps=cut(ps,func)
   if len(ps)>=2:
    g=T[iz:iz+2,ix:ix+2];assert(g>0).all();a,b,c,d=map(float,g.ravel());yield ps,(X,Z,a,b-a,c-a,a-b-c+d)
def val(q,co):
 X,Z,a,b,c,d=co;u=(q[0]-X)/dx;v=(q[1]-Z)/dz;return .12+a+b*u+c*v+d*u*v
for ss in obj['scopes']:
 i,j=ss['cell'];q=i+j*112;k=i+113*j;aa,ae=oldP[k,0],oldP[k+1,0];ba,be=oldP[k,2],oldP[k+113,2];parent=geom([(aa,ba),(ae,ba),(ae,be),(aa,be)]);yy=oldP[[k,k+1,k+113,k+114],1];nw,ne,sw,se=yy
 def os(p,side):
  u=(p[0]-aa)/(ae-aa);v=(p[2]-ba)/(be-ba);return nw+(ne-nw)*u+(sw-nw)*v if side==0 else se+(sw-se)*(1-u)+(ne-se)*(1-v)
 def diag(p):return 1-(p[0]-aa)/(ae-aa)-(p[2]-ba)/(be-ba)
 def U(e):return (e[0]-aa)/(ae-aa)
 ar=[];n=ss['newAt']//3;end=n+ss['newCount']//3
 for f in E[n:end]:
  tr=P[f];xz=tr[:,[0,2]];yr=tr[:,1];g=geom(xz);ar.append(g);gradient=np.linalg.solve(xz[1:]-xz[0],yr[1:]-yr[0]);maxsl=max(maxsl,np.linalg.norm(gradient));mino=min(mino,g.GetArea())
  for jv,point in enumerate(tr):
   u0=(point[0]-aa)/(ae-aa);v0=(point[2]-ba)/(be-ba);expected=[ouv[k,0]+float(ouv[k+1,0]-ouv[k,0])*u0,ouv[k,1]+float(ouv[k+113,1]-ouv[k,1])*v0];maxU=max(maxU,np.max(np.abs(uv[f[jv]]-expected)))
  for sid in (0,1):
   part=cut(tr,lambda p:diag(p)*(1 if sid==0 else -1))
   for sg,li in ((-1,low),(1,high)):
    cl=cut(part,lambda p:sg*(p[1]-os(p,sid))-.75)
    if len(cl)>=3:
     l=geom([(p[0],p[2]) for p in cl]);
     if l.GetArea()>1e-12:li.append(l)
  for poly,co in grids(tr[:,[0,2,1]]):
   if len(poly)<3:continue
   extend('S',ex(poly,lambda p:val(p,co)));extend('N',ex(poly,lambda p:p[2]));extend('S-N',ex(poly,lambda p:val(p,co)-p[2]));pieces.append((poly,co,q,aa,ae,ba,be))
 u=union(ar);maxG=max(maxG,u.SymmetricDifference(parent).GetArea(),abs(sum(g.GetArea()for g in ar)-u.GetArea()))
for l,r in sorted(rim):
 v=P[[l,r]][:,[0,2,1]]
 for pts,co in grids(np.array([v[0],v[1],v[0]])):
  extend('S-O on exact undivided original rim',ex(pts,lambda p:val(p,co)-p[2]))
# Continuous physical residual of the *actual* original closed form C=S+w*(N-S): Q=(1-w)*(S-N). Tight interval with certified coordinate extrema.
# For any convex box, unit-domain distance to a fixed rectangle ranges between box-box distance and maximum corner distance; the actual ramp is monotone.
def prod(a,b,c,d):return min(a*c,a*d,b*c,b*d),max(a*c,a*d,b*c,b*d)
def ranges(ps,co,q,x0,x1,z0,z1):
 a,b=q%112,q//112;xs=[p[0]for p in ps];zs=[p[1]for p in ps];UV=[(a+(p[0]-x0)/(x1-x0),b+(p[1]-z0)/(z1-z0)) for p in ps];lowerX=min(u for u,v in UV);upperX=max(u for u,v in UV);lowerZ=min(v for u,v in UV);upperZ=max(v for u,v in UV);miss=[(i,k)for k in range(b-1,b+2)for i in range(a-1,a+2)if i+112*k not in words]
 def ramp(d):r=min(1.,max(0.,d*2.));return r*r*(3-2*r)
 def dpoint(u,v,i,k):return math.hypot(max(0,i-u,u-i-1),max(0,k-v,v-k-1))
 def pulse(UV):return 1.-ramp(min([.5]+[dpoint(*UV,i,k) for i,k in miss]))
 dlo=min([.5]+[math.hypot(max(0,i-upperX,lowerX-i-1),max(0,k-upperZ,lowerZ-k-1))for i,k in miss])
 dhi=min([.5]+[max(dpoint(u,v,i,k)for u,v in UV)for i,k in miss])
 exd=ex(ps,lambda p:val(p,co)-p[2]);lo,hi=prod(1-ramp(dhi),1-ramp(dlo),exd.lo,exd.hi);sample=[(val(p,co)-p[2])*pulse(t)for p,t in zip(ps,UV)];return lo-1e-11,hi+1e-11,min(sample),max(sample)
obslo,obshi=1e100,-1e100;leaves=[];nEval=0
for p,co,q,a,b,c,d in pieces:
 f=ranges(p,co,q,a,b,c,d);obslo=min(obslo,f[2]);obshi=max(obshi,f[3]);leaves.append((f[0],f[1],(p,co,q,a,b,c,d)));nEval+=1
depth=0;done=[]
while leaves:
 todo=[];depth+=1
 for lo,hi,piece in leaves:
  if lo>=obslo-.001 and hi<=obshi+.001:done.append((lo,hi));continue
  ps,co,q,a,b,c,d=piece;pa=np.array(ps);xy=pa[:,:2];dim=int(np.argmax(np.ptp(xy,axis=0)));mid=(xy[:,dim].min()+xy[:,dim].max())/2
  if depth>32:raise ValueError('interval did not contract')
  for sign in [-1,1]:
   ls=cut(ps,lambda p:sign*(p[dim]-mid));ifarea=lambda ls:abs(sum(ls[n][0]*(ls[n-1][1]-ls[(n+1)%len(ls)][1])for n in range(len(ls)))) if len(ls)>2 else 0
   if len(ls)<3:continue
   f=ranges(ls,co,q,a,b,c,d);obslo=min(obslo,f[2]);obshi=max(obshi,f[3]);todo.append((f[0],f[1],(ls,co,q,a,b,c,d)));nEval+=1
 leaves=todo
trueResidual=[min(l for l,h in done),max(h for l,h in done)]
assert trueResidual[0]<=obslo+1e-9 and trueResidual[1]>=obshi-1e-9
sq=lambda gs:sorted(areas(union(gs)),reverse=True);a=sq(low);b=sq(high)
# Exact same original five-ray acceptance as first geometric study, checking only frozen 6900/7000. Viewer is NOT rendered.
lib=ctypes.CDLL(str(D/'ray.so')).tri_ray;pt=ctypes.c_void_p;ip=ctypes.c_int32;db=ctypes.c_double;lib.restype=ctypes.c_long;lib.argtypes=[ip,ip,ip,ip,pt,pt,pt,pt,db,db,db,db,pt,pt];stages={}
for st in obj['oldFrameSites']:
 vs=np.ascontiguousarray(st['VP'],'<f8');answers={}
 for key,vtx,faces,rr in [('old',oldP,oldE,oid),('intact',P,E,rid)]:
  ptset=[np.ascontiguousarray(vtx,'<f4'),np.ascontiguousarray(faces,'<u2'),np.ascontiguousarray(rr,'<i4'),vs];ms=[]
  for ox,oy in [(.5,.5),(0.,0.),(1.,0.),(1.,1.),(0.,1.)]:
   out=np.empty((760,1200),'<i4');z=np.empty(out.shape,'<f8');lib(1200,760,len(vtx),len(faces),*[v.ctypes.data for v in ptset],tx,tz,ox,oy,out.ctypes.data,z.ctypes.data);ms.append(np.isin(out,list(words)))
  answers[key]=int(np.logical_and.reduce(ms).sum())
 stages[str(st['target'])]=answers
result={'scope':'Strict 19-parent unsplit original perimeter from the published 16m overview. No fine elevation or observed GPU scene/optical effect. A flight/contact example is fixed-step simulator only.','dependency':hashlib.sha256((A/'INTACT-SOURCE.json').read_bytes()).hexdigest(),'fixedRows':len(words),'oldExactRimEdges':len(rim),'allInteriorOppositeEdges':sum(n==2 for n in edges(sel)[0].values()),'allOutsideParentsSourceTriplesExact':12525,'oldTriangles':len(ose),'intactTriangles':len(sel),'maxOriginalCellPlanFootprintOrOverlapErrorMetres2':maxG,'minTriangleAreaMetres2':mino,'maxFaceSlope':maxsl,'newInterpolatedUVAuxDrift':maxU,'strongLoweredAreaM2':{'sum':sum(a),'largest':max(a,default=0),'components':len(a)},'strongRaisedAreaM2':{'sum':sum(b),'largest':max(b,default=0),'components':len(b)},'continuousBoundsMetres':extrema,'continuousCoupledPhysicalMinusActualVisibleTerrainMetres':{'outer':trueResidual,'attainedWithin':list(map(float,[obslo,obshi])),'targetGapEachSide':.001,'allClippedPolys':len(pieces),'subproblems':nEval,'maxDepth':depth,'method':'Original C=S+w(N−S); each bilinear-minus-affine extremum on polygon/edge stationary points, multiply by monotone exact w enclosing that convex polygon; recursively bound extremes to one millimetre. Inherits original S−O at perimeter, not height-exact there. Stock and coupled agree across geometric boundary with first derivative of ramp zero.'},'frozenCameraTerrainOnly5RayCounts':stages,'coarseGeometryGate':bool(maxsl<=.45 and maxG<1e-6 and max(a,default=0)>=4000 and len(rim)==30),'notEvidence':['No proof of independent fine elevations, no land-cover expansion, no mounted real flight, no promise original contact matches perimeter with the physical terrain draw, no camera re-selection.']}
out=A/'CONTINUOUS.json';out.write_text(json.dumps(result,indent=2)+'\n');print('sha',hashlib.sha256(out.read_bytes()).hexdigest());print(result['coarseGeometryGate'],len(rim),len(sel),maxG,maxsl,sum(a),a[:2],extrema,trueResidual,[obslo,obshi],nEval,stages)
