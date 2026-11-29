"""CPU source class provenance and registered camera-only parallax. No actual game or alternative renderer."""
from pathlib import Path
import math,struct,hashlib,json,sys,importlib.util,types
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import maximum_filter
D=Path(__file__).resolve().parent;repo=Path(sys.argv[1]).resolve();phase=Path(sys.argv[2]).resolve();hash_bytes=lambda v:hashlib.sha256(v).hexdigest();inputs=json.loads((D/'ORIGINAL-STOCK-INPUTS.json').read_bytes());source=json.loads((D/'CANONICAL-SOURCE-RESULT.json').read_bytes());assert source['exactAllRGBA']and hash_bytes((D/'CANONICAL-SOURCE-RESULT.json').read_bytes())=='fcb6e7f7cf28c8fbb5acd4e33a64a3ba2480309f28b94fa6a3650908f113ad54'
pg=repo/'tools/art/build_canopy.py';assert hash_bytes(pg.read_bytes())==inputs['originalSource']['tools/art/build_canopy.py'];spec=importlib.util.spec_from_file_location('original_model',pg);M=importlib.util.module_from_spec(spec);spec.loader.exec_module(M)
models=[];masks=[];family=[];deployed=np.asarray(Image.open(repo/'public/art/canopy.webp').convert('RGBA'))
def rep(q):return hash_bytes(np.ascontiguousarray(q).tobytes())
def classify(raw,alpha):
 # For output cell j centre (j+.5)*1.5, input source centres i+.5 within closed +/- 4.5, even when the mathematical endpoint kernel zero.
 centers=(np.arange(256)+.5)*1.5-.5;lo=np.maximum(0,np.ceil(centers-4.5).astype(int));hi=np.minimum(383,np.floor(centers+4.5).astype(int))+1
 flags=np.zeros((256,256),np.uint8)
 for typ in (0,1,2):
  plane=np.pad((raw==typ).astype(np.int32).cumsum(0).cumsum(1),((1,0),(1,0)));a=plane[hi[:,None],hi]-plane[hi[:,None],lo]-plane[lo[:,None],hi]+plane[lo[:,None],lo]
  flags|=np.uint8(1<<typ)*(a>0)
 # Refuse edge/gutter by maximum-filter cval all bits, including projected-mip foreign pickup. We do not infer transition code from look.
 broad=np.zeros_like(flags)
 for typ in(0,1,2):broad|=np.uint8(1<<typ)*maximum_filter(np.uint8((flags&(1<<typ))!=0),size=(17,17),mode='constant',cval=1)
 alphamax=maximum_filter(alpha,size=(17,17),mode='constant',cval=255)
 return flags,broad,alphamax
for i,(seed,needle) in enumerate(inputs['originalDeterministicFamilies']):
 wood,fol=M.tree(seed,needle);models.append(wood);both=[];fr=[]
 for j in(0,1):
  raw=Image.new('L',(384,384),0);rd=ImageDraw.Draw(raw);ops=[0,0]
  class Tap:
   def __init__(self,image):self.stock=ImageDraw.Draw(image)
   def line(self,coords,fill,width):ops[0]+=1;self.stock.line(coords,fill=fill,width=width);rd.line(coords,fill=1,width=width)
   def ellipse(self,coords,fill):ops[1]+=1;self.stock.ellipse(coords,fill=fill);rd.ellipse(coords,fill=2)
  g=dict(M.view.__globals__);g['ImageDraw']=types.SimpleNamespace(Draw=Tap);actual=types.FunctionType(M.view.__code__,g)(wood,fol,i*.61,j);expected=M.view(wood,fol,i*.61,j);assert actual.tobytes()==expected.tobytes()and ops==[len(wood),len(fol)]
  alpha=deployed[j*256:(j+1)*256,i*256:(i+1)*256,3];ff,bb,aa=classify(np.asarray(raw),alpha);both.append((bb,aa));masks.append(bb)
  fr.append(dict(side='side'if j==0 else'top',literalOriginalWoodAndLeafDraws=ops,preencodeReferenceRGBA=hash_bytes(actual.tobytes()),sourceOwner384=hash_bytes(raw.tobytes()),sourceOwnerNativePossible=rep(ff),sourceSafe8=rep(bb),stockDecodedAlpha=rep(alpha),visiblePureRoleCellsBeforeReserve={'wood':int((((ff&6)==2)&(alpha>0)).sum()),'foliage':int((((ff&6)==4)&(alpha>0)).sum())}))
 # Combine ANY structurally possible nonempty color contributor, not dominant old stock hue. Only a certified entirely zero alpha warp can ignore another half.
 c=(((both[0][0]&6)*np.uint8(both[0][1]>0)) | ((both[1][0]&6)*np.uint8(both[1][1]>0)));neutral=(deployed[:256,i*256:(i+1)*256,3]>0)|(deployed[256:,i*256:(i+1)*256,3]>0)
 family.append(dict(family=i,views=fr,jointEightNativeTexels={'wood':int(((c==2)&neutral).sum()),'foliage':int(((c==4)&neutral).sum()),'mixed':int(((c==6)&neutral).sum())},jointSHA256=rep(c)))
def u(v):return v/np.linalg.norm(v)
def card(a,s):
 h,w=a[3:5];p=r(a);eye=np.array(s['pose']);n=u(eye-p-[0,.5*h,0]);rt=u(np.array([n[2]+.00001,0,-n[0]]));up=u(np.cross(n,rt));t=np.clip((n[1]-.19)/(.80-.19),0,1);t=t*t*(3.-2.*t);height=(1-t)*h*1.04+t*w
 return (p+np.array([0,h*(.47+.18*t),0]),n,rt,up,w,height,eye,t)
def r(a):return np.array(a[:3],dtype=float)
def xy(hit,s):
 m=np.array(s['matrixP']).reshape((4,4),order='F')@np.array(s['matrixV']).reshape((4,4),order='F');q=m@np.r_[hit,1.];return np.array([600*(1+q[0]/q[3]),380*(1-q[1]/q[3])])if q[3]>0 and abs(q[2])<q[3]else None
def old_at(point,c):
 center,n,rt,up,w,h,eye,_=c;ray=u(point-eye);t=np.dot(center-eye,n)/np.dot(ray,n);dest=eye+t*ray;depth=np.linalg.norm(point-eye);return np.array([np.dot(dest-center,rt)/w+.5,np.dot(dest-center,up)/h+.5]),t-depth
def world_from(c,uv):return c[0]+(uv[0]-.5)*c[4]*c[2]+(uv[1]-.5)*c[5]*c[3]
reg=[];qs=[]
for i in (0,1):
 names=['primary-120','companion-120'] if i==0 else ['primary-240','companion-240'];f=[json.loads((phase/(n+'.json')).read_bytes())for n in names];info=[]
 for row,j in zip(inputs['roots'][i],source['registeredApertures'][i]['members']):
  a=struct.unpack('<7f',struct.pack('<7I',*row['words']));h,w=a[3:5];c0,c1=card(a,f[0]),card(a,f[1]);co,si=struct.unpack('<2f',struct.pack('<2I',*j['spinWords']));fm=int(a[5]);qual=[]
  # The mathematical reference uses exact typed source coordinates and Float32 spin; separate emitted-world rounding is measured elsewhere, not claimed exact native.
  def world(v):
   qx,qy,qz=np.float32(v).astype(float)*[w,h,w];return r(a)+np.array([co*qx-si*qz,qy,si*qx+co*qz])
  for num,(p,q,width) in enumerate(models[fm]):
   P=(world(p)+world(q))*.5
   v0,d0=old_at(P,c0);v1,d1=old_at(P,c1);s0=xy(P,f[0]);s1=xy(P,f[1]);p1=xy(world_from(c1,v0),f[1])
   if min(d0,d1)<.15 or min(v0.min(),v1.min())<=0 or max(v0.max(),v1.max())>=1 or any(x is None or min(x)<0 or x[0]>=1200 or x[1]>=760 for x in(s0,s1,p1)):continue
   ds=float(np.linalg.norm(s1-p1));qual.append((num,ds,min(d0,d1)));qs.append(ds)
  info.append(dict(id=row['id'],family=fm,topMix=[float(c0[-1]),float(c1[-1])],totalSegments=len(models[fm]),frontInsideBoth=len(qual),relativeShiftAtLeast075=sum(v[1]>=.75 for v in qual),relativeShiftAtLeast1=sum(v[1]>=1. for v in qual),largestEligiblePx=max((v[1]for v in qual),default=0.),medianEligiblePx=float(np.median([v[1]for v in qual]))if qual else None,largestFrontReserveM=max((v[2]for v in qual),default=0.)))
 reg.append(info)
out=dict(purpose='Model-only categorical source and geometry feasibility, no new image, observed current art or GPU. Geometric projected branch midpoints are not known visible.',source=hash_bytes((D/'CANONICAL-SOURCE-RESULT.json').read_bytes()),fixedPhysicalScreening={'oldSourceSideTop':'all nonzero original component support, conservative categorical premix','sourceLANCZOSRadiusAt384':4.5,'extraSourceTexelChebyshevRadiusAt256':8,'geometryPlaneDepthBothAtLeastM':.15,'relativeShiftBinsPixels':[.75,1.],'anchors':'all source centerline midpoints; fixed global spin and old shader plane UV, no selection from RGBA'},families=family,realPoseGeometry=reg)
(D/'SOURCE-SEMANTICS-AND-PLACEMENT.json').write_text(json.dumps(out,indent=2,allow_nan=False)+'\n')
print('source dual-map (wood,foliage,mixed)',[(x['family'],x['jointEightNativeTexels'])for x in family]);print('front / .75px / 1px at actual poses',[[[z['id'],z['frontInsideBoth'],z['relativeShiftAtLeast075'],z['relativeShiftAtLeast1'],round(z['largestEligiblePx'],2)]for z in a]for a in reg])
