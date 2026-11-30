"""Numeric candidate forecast from locked original-only raw inputs. No raster rendering."""
import argparse,hashlib,importlib.util,io,json
from pathlib import Path
import numpy as np
from PIL import Image
DIR=Path(__file__).resolve().parent
H=lambda a:hashlib.sha256(a).hexdigest()
LUMA=np.array([.2126,.7152,.0722])
mixin=np.array([[.59719,.35458,.04823],[.07600,.90834,.01566],[.02840,.13383,.83777]])
mixout=np.array([[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]])
def smooth(a,b,p):
 f=np.clip((p-a)/(b-a),0.,1.); return f*f*(3.-2.*f)
def mix(a,b,x):
 a,b=np.asarray(a),np.asarray(b)
 if np.asarray(x).ndim:x=x[:,None]
 return a*(1-x)+b*x
def band(p,w,a,b):
 def area(x):return np.floor(x)*(b-a)+np.clip(x-np.floor(x)-a,0.,b-a)
 return np.clip((area(p+.5*w)-area(p-.5*w))/w,0.,1.)
def bounds(p,x,y,rect):
 return band(p[:,0],x,rect[0],rect[2])*band(p[:,1],y,rect[1],rect[3])
def output(c,n,e):
 k=np.clip(n@np.array([-.60,.74,-.31])/np.linalg.norm([-.60,.74,-.31]),0.,1.)
 fog=1.-np.exp(-.000022*e);c=mix(c*(.61+.51*k[:,None]),[.56,.68,.72],fog)
 a=(c/.6)@mixin.T
 b=np.clip(((a*(a+.0245786)-.000090537)/(a*(.983729*a+.4329510)+.238081))@mixout.T,0,1)
 return np.rint(np.where(b<=.0031308,12.92*b,1.055*b**.41666-.055)*255.).astype(np.int16)
def simulate(samples,D,rt,old,eye):
 uv=samples[:,:2];wp=samples[:,2:5];tint=samples[:,5:8];n=samples[:,8:11]
 n=n/np.linalg.norm(n,axis=1)[:,None]
 e=np.linalg.norm(wp-eye,axis=1);k=np.clip(n@np.array([-.60,.74,-.31])/np.linalg.norm([-.60,.74,-.31]),0.,1.)
 grid=uv/rt['gridMetres'];x,y=grid.T;dx,dy=np.maximum(.001,D[:,:2]/rt['gridMetres']).T
 Y=uv[:,1];fine=1.-smooth(220,1250,e)
 bx=lambda a,b:band(x,dx,a,b)
 by=lambda a,b:band(y,dy,a,b)
 g=bx(.17,.79)*by(.23,.82)
 pane=mix([.03,.054,.062],[.12,.17,.18],.35+.5*k)
 src=mix(tint,pane,.88*g)
 src*=1.-.24*(bx(.145,.815)*by(.19,.24))[:,None]
 src+=.028*(by(.81,.86)*bx(.135,.84)+bx(.465,.495)*by(.25,.80))[:,None]
 src*=((1.-.11*fine*band(Y*4.5,np.maximum(.001,D[:,1]*4.5),0.,.18))*(.81+.19*smooth(0.,3.8,Y)))[:,None]
 w=D[:,:2]/rt['gridMetres'];wideX,wideY=np.maximum(.004,w).T
 twCloud=.5+.5*np.sin((wp[:,[0,2]]-[-63974.98046875,-52595.58984375])@np.array([.162,.224])+old['phase']+wp[:,1]*.191)
 station=(wp[:,[0,2]]-[-63974.98046875,-52595.58984375])@np.array([.162,.224])
 weather=.976+.047*(twCloud-.5)+.018*np.sin(station*.33-old['phase'])
 toe=1.-(.052+.062*twCloud)*(1.-smooth(.21,1.49,Y))
 lap=old['lapM'];phase=(wp[:,1]-old['eaveY'])/lap;lanes=np.maximum(.004,D[:,2]/lap)
 fade=1.-smooth(.26,.95,lanes)
 lapShade=1.+fade*(.040*band(phase,lanes,.046,.184)-.113*band(phase,lanes,.768,.938))
 body=tint*np.asarray(old['pigment'])*(weather*toe*(.824+.176*smooth(0,3.8,Y))*lapShade)[:,None]
 cast,pocket,sash,split,sill=[bounds(grid,wideX,wideY,rt[q])for q in ('casing','reveal','sash','divider','sill')]
 upper=smooth(2.80,4.60,Y)
 trim=body*(old['casement']*(1.18+.09*k)+.059*twCloud)[:,None]+[.010,.010,.008]
 newPane=mix([.038,.051,.055],[.073,.101,.108],.28+.51*k+.10*twCloud)
 newPane*=(.94+.065*upper+.085*twCloud)[:,None]
 look=mix(body,trim,cast*(.88-.11*upper));look=mix(look,trim*.48,pocket*.78)
 look=mix(look,newPane,sash*.88);look=mix(look,trim*.82,split*.90)
 look=mix(look,trim*(1.01+.06*k[:,None]),sill*.69)
 strength=.91*(1.-smooth(.77,2.15,D[:,:2].max(1)))
 delta=np.clip(look-src,*rt['maxLinearDelta'])
 return output(src,n,e),output(src+delta*strength[:,None],n,e),fade,(split+sill)

def main(owner):
 raw=owner/'authorized-finite-uv'
 old=(raw/'receipt.json').read_bytes()
 assert H(old)=='398a51a373c7bdd21bc687880b8b182fe0211c9eefc79cfa6558c959b11ad243'
 meta=json.loads(old)
 basecode=owner/'score.py';assert H(basecode.read_bytes())=='bb7464939952acf2fd7b3ff9c2c9c18ed47d1ce6224e6b5d679d134e324818a1'
 spec=importlib.util.spec_from_file_location('old_exact_certification',basecode)
 oldmath=importlib.util.module_from_spec(spec);spec.loader.exec_module(oldmath)
 box=oldmath.LOCK;pin=box['target']
 words=(owner/'original-P.f32').read_bytes()
 assert H(words)==pin['attributeSHA']['position']
 points=np.column_stack((np.frombuffer(words,dtype='<f4').reshape(-1,3),np.ones(pin['vertexCount'])))
 design=json.loads((DIR/'compiled/DESIGN.json').read_bytes())
 roles=json.loads((DIR/'inputs/OLD-WALL-WORDS.json').read_bytes())['roles']
 cuts=[]
 for low in (280,308):
  q=meta['cuts'][str(low)];orig=q['phases']['original'];proof=oldmath.byrole(orig,'held-wall')['proof']
  P,V,M=(oldmath.col(proof[k])for k in ['P','V','M']);cam=np.linalg.inv(V)[:3,3]
  _,whole,far=oldmath.target_plan(P,V,M,points,box['faces'])
  def pixels(k):return np.asarray(Image.open(io.BytesIO(oldmath.f(raw,q['phases'][k]))).convert('RGBA'))
  px,A,B=(pixels(k)for k in ['original','roleA','roleB'])
  role=oldmath.endpoint(A,B);physical=np.logical_or.reduce([(role==i)&whole[i-1]for i in range(1,len(box['roles'])+1)])
  hud=np.zeros(physical.shape,dtype=bool)
  for l,t,r,b in [*q['hud'],[0,737,1200,760]]:
   il,it,ir,ib=max(0,int(np.floor(l))),max(0,int(np.floor(t))),min(1200,int(np.ceil(r))),min(760,int(np.ceil(b)))
   hud[it:ib,il:ir]=True
  exclude=hud|oldmath.shadow_bound(P,V,orig,q['forest'],physical,far,raw)|oldmath.air_bound(P,V,orig['calls'])
  results=[];overall=0
  for ownerRow in roles:
   i=ownerRow['ordinal'];slot=ownerRow['originalSlot'];Y,X=np.where(physical&~exclude&(role==slot))
   assert len(X)==json.loads((raw/'eligibility.json').read_bytes())['cuts'][0 if low==280 else 1]['pureOldWallsAfterHUDShadowAir'][f'q22301/{i}']
   loc=np.column_stack([X+.5,Y+.5,np.ones(len(X))])
   us=np.full((len(X),11),np.nan);ds=np.full((len(X),3),np.nan);depth=np.full(len(X),np.inf)
   for leaf in ownerRow['faces']:
    for j in [0,3]:
     tri=leaf['localVertices'][j:j+3]
     W=np.column_stack([np.asarray([r[0]for r in tri]),np.ones(3)])@M.T;C=W@(P@V).T
     if C[:,3].min()<=0:continue # old signed screen role already clipped
     plane=oldmath.viewport(C);inv=np.linalg.inv(np.column_stack([plane,np.ones(3)]))
     w=loc@inv
     z=1./(w@(1./C[:,3]))
     take=(w.min(1)>.0)&(z<depth)
     if not take.any():continue
     att=np.column_stack([[r[1]for r in tri],W[:,:3],[r[2]for r in tri],[r[3]for r in tri]])
     side=np.linalg.det(np.column_stack([plane,np.ones(3)]))
     if side>0:att[:,-3:]*=-1 # top-origin; old GLSL reverses back-facing normals
     def interp(a):
      ww=(a@inv)/C[:,3]
      return ((ww@att)/ww.sum(1)[:,None])
     l=loc[take,:];ix=X[take];iy=Y[take]
     ax=l.copy();ax[:,0]=ix//2*2+.5;bx=ax.copy();bx[:,0]+=1
     ay=l.copy();ay[:,1]=iy//2*2+.5;by=ay.copy();by[:,1]+=1
     lane=np.abs(interp(bx)-interp(ax))+np.abs(interp(by)-interp(ay))
     us[take]=interp(l);ds[take]=lane[:,[0,1,4]];depth[take]=z[take]
   use=np.isfinite(depth)
   assert use.sum()>0
   before,after,lap,trim=simulate(us[use],ds[use],design['rule'],
      dict(design['finish'][str(i)],eaveY=ownerRow['eaveY']),cam)
   oldActual=px[Y[use],X[use],:3].astype(np.int16)
   calibration=np.abs(before-oldActual).max(1)
   change=after-before;d=np.abs(change).max(1);strong=int((d>=4).sum());overall+=strong
   present=d>0
   report={'signedRole':f'q22301/{i}','exactPureOldEligible':len(X),'withPerspectiveSampleOnNearestNominatedPlane':int(use.sum()),
    'oldCPUvsNativeMaxRGBAbsoluteP50P90':[float(k)for k in np.quantile(calibration,[.5,.9])],
    'modeledStrongRGBGe4':strong,'modeledStrongAtRecessedSashOrSill':int(((d>=4)&(trim>.08)).sum()),
    'modeledMaxRGBP99AmongChanged':int(np.quantile(d[present],.99,method="inverted_cdf"))if present.any()else 0,
    'modeledPeakRGB':int(d.max()),'modeledMeanAbsolute709LumaChanged':float(np.abs(change[present]@LUMA).mean())if present.any()else 0.,
    'modeledMedianSigned709Luma':float(np.median(change@LUMA)), 'modeledLapFadeAbove0p3':int((lap>.3).sum()),
    'originalInferredUVFootprintMedianM':list(map(float,np.median(ds[use,:2],axis=0)))}
   results.append(report)
  cuts.append({'window':low,'oldNativeTrueDistance':q['flight']['distance'],'sumModeledStrong':overall,'perRole':results})
 return {'scope':'diagnostics only, prior genuine membership and reference color; candidate arithmetic sampled by CPU in already existing exact camera',
 'screenshotOrCandidateNative':False,'noCandidateLookDecision':True,
 'notANativeScore':'CPU interpolation, derivative and sun approximation need not match native value even on valid full old masks.',
 'cuts':cuts}
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('old_stage',type=Path)
 print(json.dumps(main(p.parse_args().old_stage.resolve()),indent=2,allow_nan=False))
