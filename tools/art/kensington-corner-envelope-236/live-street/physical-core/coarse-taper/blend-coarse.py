"""Detached continuous profile trial for joining the new seat to the old virtual road."""
from pathlib import Path
import numpy as np,json,hashlib,math
h=lambda x:hashlib.sha256(x).hexdigest()
ctx=Path('DETACHED-CONTEXT.json').read_bytes();fit=Path('ROAD-SEAT.json').read_bytes()
assert h(ctx)=='d78f83a38babcf6c6f934fff695075b2221947faffd8ef5bbb3cb3b1a961c5c3'
assert h(fit)=='3efcca0c1f23b4551e0b0fef5f6e0be01dee718a7d89fd398a0e61f97fc9373d'
g=json.loads(ctx);p=json.loads(fit)
G=np.array(g['ground']['vertices']).reshape(-1,3,3);R=np.array(g['road']['vertices']).reshape(-1,3,6)
P=np.array(p['vertices']).reshape(-1,3,6)
lo,hi=-39.,35.;innerA,innerB=-15.,15.;off=.037
def smooth(x):
 t=min(1,max(0,x));return t*t*t*(10+t*(-15+6*t))
def weight(z):return smooth((z-lo)/(innerA-lo))*smooth((hi-z)/(hi-innerB))
def foot(A):return A[:,[0,2]]
def bary(A,x):
 v=np.linalg.solve(np.column_stack((A[1]-A[0],A[2]-A[0])),x-A[0]);return np.array([1-v.sum(),v[0],v[1]])
def seg(Y,a,up):
 out=[]
 for i,x in enumerate(Y):
  y=Y[(i+1)%len(Y)]
  xo=x[1]-a;yo=y[1]-a
  i0=(xo>=-1e-12)if up else(xo<=1e-12)
  i1=(yo>=-1e-12)if up else(yo<=1e-12)
  if i0:out.append(x)
  if i0!=i1 and xo*yo<0:
   t=xo/(xo-yo)
   if 1e-13<t<1-1e-13:
    q=x+t*(y-x);q[1]=a;out.append(q)
 return out
def signed(A):return ((A[1]-A[0])[0]*(A[2]-A[0])[1]-(A[1]-A[0])[1]*(A[2]-A[0])[0])*.5
simplex=[[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[.5,0,.5],[0,.5,.5],[1/3]*3,[.1,.3,.6],[.6,.3,.1],[.1,.6,.3]]
# Shared station refinement: choose the same z cells for all source road ×
# floor triangles, including ones far along the width, so no new T-junctions.
bands=np.r_[np.arange(lo,innerA,2.),innerA,innerB,np.arange(innerB+2.,hi,2.),hi]
def scalar(P0,r,g,xy):
 a=float(bary(foot(r),xy)@r[:,1]);b=float(bary(foot(g),xy)@g[:,1]);return a+weight(xy[1])*(b+off-a)
def error_at_slab(a,b):
 worst=0.
 for i,part in enumerate(p['parts']):
  x=foot(P[i])
  if x[:,1].max()<=a+1e-12 or x[:,1].min()>=b-1e-12:continue
  r=seg(x,a,True)
  if len(r)<3:continue
  r=seg(r,b,False)
  if len(r)<3:continue
  rg,gd=R[part['sourceRoadTriangle']],G[part['localFloorTriangle']]
  for j in range(1,len(r)-1):
   tri=np.array([r[0],r[j],r[j+1]])
   if abs(signed(tri))<1e-10:continue
   y=np.array([scalar(P[i],rg,gd,xy)for xy in tri])
   for w in simplex:
    z=np.array(w);want=scalar(P[i],rg,gd,z@tri)
    worst=max(worst,abs(want-z@y))
 return worst
pieces=[]
def fit_slab(a,b,depth=0):
 if a==innerA and b==innerB:
  pieces.append((a,b));return
 if error_at_slab(a,b)<=.0048:
  pieces.append((a,b));return
 assert depth<8
 mid=(a+b)*.5;fit_slab(a,mid,depth+1);fit_slab(mid,b,depth+1)
for a,b in zip(bands[:-1],bands[1:]):fit_slab(a,b)
knots=np.array([pieces[0][0]]+[b for _,b in pieces])
assert np.diff(knots).min()>0 and knots[0]==lo and knots[-1]==hi
V=[];T=[];total=0;maxArt=0;max32=0;boundaries=[];outside=[];seam=[];gap=[]
for i,part in enumerate(p['parts']):
 ir,ig=part['sourceRoadTriangle'],part['localFloorTriangle'];rg=R[ir];gd=G[ig]
 old,new=foot(rg),foot(gd)
 def values(x):
  v=bary(old,x);u=bary(new,x)
  a=float(v@rg[:,1]);b=float(u@gd[:,1]);w=weight(x[1]);return a+w*(b+off-a),a,b,v@rg[:,3:]
 f=foot(P[i]);whole=abs(signed(f));sumA=0
 for a,b in zip(knots[:-1],knots[1:]):
  if f[:,1].max()<=a+1e-12 or f[:,1].min()>=b-1e-12:continue
  r=seg(f,a,True)
  if len(r)<3:continue
  r=seg(r,b,False)
  if len(r)<3:continue
  for j in range(1,len(r)-1):
   tri=np.array([r[0],r[j],r[j+1]])
   A=signed(tri)
   if abs(A)<1e-10:continue
   if A>0:tri=tri[[0,2,1]]
   sumA+=abs(A)
   start=len(V);y=[]
   for xy in tri:
    now,oldY,floor,c=values(xy);y.append(now)
    if abs(xy[1]-lo)<1e-11 or abs(xy[1]-hi)<1e-11:
     assert now==oldY
     boundaries.append((xy[1],float(now-oldY)))
    elif innerA<=xy[1]<=innerB:assert abs(now-floor-off)<1e-10
    else:assert floor+.03699999<=now<=oldY+1e-9
    q=[xy[0],now,xy[1],*c];V.append(q)
   f32=np.array(V[start:start+3],dtype=np.float32).astype(np.float64)
   for w in simplex:
    xy=np.array(w)@tri
    yy,_,floor,_=values(xy)
    maxArt=max(maxArt,abs(np.array(w)@np.array(y)-yy))
    yy32,base32,floor32,_=values(np.array(w)@f32[:,[0,2]])
    actual=np.array(w)@f32[:,1];max32=max(max32,abs(actual-yy32));gap.append(actual-floor32)
   T.append({'commonRoadFace':ir,'commonFloorFace':ig,'parentSeatedTriangle':i,'firstVertex':start})
 assert abs(sumA-whole)<1e-8,(i,sumA,whole)
 total+=sumA
assert abs(total-p['sourceAreaM2'])<1e-6
assert len(T)>200 and max32<.005 and maxArt<.005 and min(gap)>.03699,(len(T),max32,maxArt,min(gap))
assert set(t[0]for t in boundaries)=={lo,hi}
out={'scope':'Detached reduced-density virtual NRN authored road with a smooth center-to-stock grade blend. No actual field grade, pavement thickness, installation or flight update.',
 'roadSeatSHA256':h(fit),'contextSHA256':h(ctx),'xzSupportM2':total,'innerFullSeatZ':[innerA,innerB],'outerOriginalZ':[lo,hi],
 'triangleCount':len(T),'stationKnotsM':knots.tolist(),'sharedTransitionSlabs':len(pieces)-1,'minModelGapM':min(gap),'maxVerifiedAnalyticToF64FacetErrorM':maxArt,
 'maxVerifiedAnalyticToF32FacetErrorM':max32,'actualBoundaryVertexCasesExactIdentity':len(boundaries),'parts':T,'vertices':V}
f=Path('ADAPTIVE-COARSE-ROAD.json');f.write_text(json.dumps(out,separators=(',',':'))+'\n')
print(json.dumps({k:out[k]for k in ('triangleCount','xzSupportM2','actualBoundaryVertexCasesExactIdentity','maxVerifiedAnalyticToF32FacetErrorM','minModelGapM')}))
print(h(f.read_bytes()))
