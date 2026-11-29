"""4x surfaceless Mesa, exact opaque Three r187 source/mesh ABI; NO Chromium."""
import json, math, os, runpy, sys
from pathlib import Path
import numpy as np
from PIL import Image
assert os.environ.get('LIBGL_ALWAYS_SOFTWARE')=='1'
assert os.environ.get('GALLIUM_DRIVER')=='llvmpipe'
D,OUT=map(Path,sys.argv[1:3]);OUT.mkdir()
globals().update(runpy.run_path(str(Path(__file__).with_name('egl_support.py'))))
software=gl('glGetString',S,U)(0x1f01).decode()
assert 'llvmpipe' in software.lower(),(driver,software)
M=json.loads((D/'manifest.json').read_text());w,h=M['extent'];n1=C.c_ubyte
FBO,RB,TEX,BUF=0x8d40,0x8d41,0x0de1,0x8892
bind=gl('glBindFramebuffer',None,U,U);use=gl('glUseProgram',None,U)
vao=gl('glBindVertexArray',None,U);active=gl('glActiveTexture',None,U);texture=gl('glBindTexture',None,U,U)
loc=gl('glGetUniformLocation',I,U,S);att=gl('glGetAttribLocation',I,U,S)
seti=gl('glUniform1i',None,I,I);setf=gl('glUniform1f',None,I,F);setv=gl('glUniform3f',None,I,F,F,F)
setm3=gl('glUniformMatrix3fv',None,I,I,n1,C.POINTER(F));setm4=gl('glUniformMatrix4fv',None,I,I,n1,C.POINTER(F))
enable=gl('glEnable',None,U);disable=gl('glDisable',None,U);arrays=gl('glDrawArrays',None,U,I,I)
def read(q):
 b=(D/q['blob']).read_bytes();assert len(b)==q['bytes'] and sha(b)==q['sha'];return b
def new(f):
 q=U();gl(f,None,I,C.POINTER(U))(1,C.byref(q));return q
def fl(p,k,a):setf(loc(p,k.encode()),a)
def integer(p,k,a):seti(loc(p,k.encode()),a)
def vec(p,k,a):setv(loc(p,k.encode()),*a)
def matrix(p,k,a):
 q=loc(p,k.encode())
 (setm3 if len(a)==9 else setm4)(q,1,0,(F*len(a))(*a))
query=gl('glGetIntegerv',None,U,P)
MUL,DEST=new('glGenFramebuffers'),new('glGenFramebuffers')
bind(FBO,MUL)
for fmt,attachment in [(0x8058,0x8ce0),(0x81a6,0x8d00)]:
 x=new('glGenRenderbuffers');gl('glBindRenderbuffer',None,U,U)(RB,x)
 gl('glRenderbufferStorageMultisample',None,U,I,U,I,I)(RB,4,fmt,w,h)
 real=I();gl('glGetRenderbufferParameteriv',None,U,U,P)(RB,0x8cab,C.byref(real));assert real.value==4
 gl('glFramebufferRenderbuffer',None,U,U,U,U)(FBO,attachment,RB,x)
assert gl('glCheckFramebufferStatus',U,U)(FBO)==0x8cd5
bind(FBO,DEST)
dst=new('glGenTextures');texture(TEX,dst);gl('glTexStorage2D',None,U,I,U,I,I)(TEX,1,0x8058,w,h)
gl('glFramebufferTexture2D',None,U,U,U,U,I)(FBO,0x8ce0,TEX,dst,0)
assert gl('glCheckFramebufferStatus',U,U)(FBO)==0x8cd5
gl('glPixelStorei',None,U,I)(0x0cf5,1)
tp=gl('glTexParameteri',None,U,U,I)
upload=gl('glTexImage2D',None,U,I,I,I,I,I,U,U,V)
active(0x84c5);dfg=new('glGenTextures');texture(TEX,dfg);db=read(M['dfg'])
assert len(db)==1024 and sha(db)=='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79'
upload(TEX,0,0x822f,16,16,0,0x8227,0x140b,C.create_string_buffer(db))
for k,v in [(0x2800,0x2601),(0x2801,0x2601),(0x2802,0x812f),(0x2803,0x812f)]:tp(TEX,k,v)
e0('real framebuffer & exact r187 DFG')
pictures={};programs={};gpuBuffers={};glPass={}
def picture(m):
 if not m:return U(0)
 k=m['sha'],m['space']
 if k not in pictures:
  x=new('glGenTextures');active(0x84c0);texture(TEX,x)
  pixels=read(m);a,b=m['extent'];assert len(pixels)==4*a*b and m['mip']
  upload(TEX,0,0x8c43 if m['space']=='srgb' else 0x8058,a,b,0,0x1908,0x1401,C.create_string_buffer(pixels))
  for q,v in [(0x2802,0x2901),(0x2803,0x2901),(0x2800,0x2601),(0x2801,0x2703)]:tp(TEX,q,v)
  gl('glTexParameterf',None,U,U,F)(TEX,0x84fe,m['anisotropy'])
  gl('glGenerateMipmap',None,U)(TEX);pictures[k]=x
  e0('authentic paint/bump uploader')
 return pictures[k]
def setup(p,method):
 raw=p[method];codes=(raw['vs']['sha'],raw['fs']['sha'])
 if codes not in programs:
  programs[codes]=program({'vertex':read(raw['vs']).decode(),'fragment':read(raw['fs']).decode()})
 sh=programs[codes]
 k=(codes,tuple(a['sha'] for a in p['attributes'].values()))
 if k not in glPass:
  v=new('glGenVertexArrays');vao(v)
  for name,a in p['attributes'].items():
   i=att(sh,name.encode());data=read(a);assert len(data)==p['n']*a['size']*4
   if i<0:continue
   if a['sha'] not in gpuBuffers:
    b=new('glGenBuffers');gl('glBindBuffer',None,U,U)(BUF,b)
    gl('glBufferData',None,U,C.c_size_t,V,U)(BUF,len(data),C.create_string_buffer(data),0x88e4)
    gpuBuffers[a['sha']]=b
   gl('glBindBuffer',None,U,U)(BUF,gpuBuffers[a['sha']]);gl('glEnableVertexAttribArray',None,U)(i)
   gl('glVertexAttribPointer',None,U,I,U,n1,I,V)(i,a['size'],0x1406,0,0,None)
  glPass[k]=v
 return sh,glPass[k],picture(p['map']),picture(p['bumpMap'])
for p in [M['constant'],*M['old'],*M['coat']]:
 for k in ('program','palette'):setup(p,k)
e0('all linked and bound')
model=np.eye(4).reshape(-1,order='F').tolist()
def draw_part(p,cv,arm,start,end,role):
 P,G,map,bump=setup(p,'palette' if arm else 'program')
 use(P);vao(G)
 matrix(P,'modelMatrix',model);matrix(P,'viewMatrix',cv['view']);matrix(P,'modelViewMatrix',cv['view'])
 matrix(P,'projectionMatrix',cv['projection']);matrix(P,'normalMatrix',cv['normal'])
 vec(P,'cameraPosition',cv['eye']);integer(P,'isOrthographic',0)
 vec(P,'diffuse',p['diffuse']);vec(P,'emissive',p['emissive'])
 fl(P,'roughness',p['roughness']);fl(P,'metalness',p['metalness']);fl(P,'toneMappingExposure',1.);fl(P,'opacity',1.)
 vec(P,'ambientLightColor',[0,0,0])
 for k,v in cv['sun'].items():vec(P,'directionalLights[0].'+k,v)
 for k,v in cv['hemisphere'].items():vec(P,'hemisphereLights[0].'+k,v)
 for i,key,tex in [(0,'map',map),(1,'bumpMap',bump)]:
  active(0x84c0+i);texture(TEX,tex)
  if tex.value:
   integer(P,key,i);matrix(P,key+'Transform',p[key]['matrix'])
 if bump.value:fl(P,'bumpScale',p['bumpScale'])
 active(0x84c5);texture(TEX,dfg);integer(P,'dfgLUT',5)
 if not arm:assert loc(P,b'dfgLUT')>=0
 if arm:fl(P,'roleCode',1. if role and arm=='high' else 0. if role else .3333333333)
 arrays(4,start,end-start)
def resolve():
 bind(0x8ca8,MUL);bind(0x8ca9,DEST);gl('glReadBuffer',None,U)(0x8ce0)
 gl('glDrawBuffers',None,I,C.POINTER(U))(1,(U*1)(0x8ce0))
 gl('glBlitFramebuffer',None,I,I,I,I,I,I,I,I,U,U)(0,0,w,h,0,0,w,h,0x4000,0x2600)
 bind(FBO,DEST);a=C.create_string_buffer(w*h*4)
 gl('glReadPixels',None,I,I,I,I,U,U,V)(0,0,w,h,0x1908,0x1401,a);e0('exact completed RGBA')
 return np.flip(np.frombuffer(a.raw,'u1').reshape(h,w,4),axis=0).copy()
def render(cv,skin='old',arm=None,split=False):
 bind(FBO,MUL)
 q=I();query(0x80a9,C.byref(q));assert q.value==4
 gl('glViewport',None,I,I,I,I)(0,0,w,h);enable(0x0b71);enable(0x0b44);disable(0x0be2);disable(0x0c11)
 disable(0x809e);gl('glDepthFunc',None,U)(0x0203);gl('glDepthMask',None,n1)(1)
 gl('glClearDepthf',None,F)(1.);gl('glDepthRangef',None,F,F)(0.,1.)
 gl('glClearColor',None,F,F,F,F)(*[.3333333333]*3,1.) if arm else gl('glClearColor',None,F,F,F,F)(203/255,220/255,224/255,1.)
 gl('glClear',None,U)(0x4100)
 draw_part(M['constant'],cv,arm,0,M['constant']['n'],False)
 for p in M[skin]:
  if skin=='old' and p['role']=='white' and (arm or split):
   s,t=M['retiredOldWhite'];draw_part(p,cv,arm,0,s,False);draw_part(p,cv,arm,s,t,True)
  else:draw_part(p,cv,arm,0,p['n'],p['role']=='cove')
 return resolve()
def positions(o):
 d=o['attributes']['position'];return np.frombuffer(read(d),'<f4').reshape(-1,3)
def clip(P):
 for axis in range(3):
  for sign in [-1,1]:
   result=[]
   for a,b in zip(P,P[1:]+P[:1]):
    oa=a[3]+sign*a[axis];ob=b[3]+sign*b[axis]
    if oa>=0:result.append(a)
    if (oa>=0)!=(ob>=0):result.append(a+(b-a)*(oa/(oa-ob)))
   P=result
   if not P:return []
 return P
def tri_mask(xx,yy,P):
 ok=np.ones(xx.shape,bool)
 for a,b in zip(P,P[1:]+P[:1]):
  u,v=b-a
  # Convex SAT: closed pixel-square corners against every polygon edge.
  hit=u*(yy-a[1])-v*(xx-a[0])+max(0.,u)+max(0.,-v)
  ok&=(hit>=0.)
 return ok
def geometry_support(points,cv):
 # Literal same physical posed geometry, exact square support, no pixel halo.
 p=np.array(cv['projection'],dtype=np.float32).astype('f8').reshape(4,4,order='F')
 v=np.array(cv['view'],dtype=np.float32).astype('f8').reshape(4,4,order='F')
 clipcoord=np.c_[points,np.ones(len(points))]@(p@v).T
 mask=np.zeros((h,w),bool)
 for a in clipcoord.reshape(-1,3,4):
  poly=clip([q for q in a])
  if len(poly)<3:continue
  q=np.array(poly);y=q[:,:2]/q[:,3,None]
  P=(y*np.array([1,-1])+1)*np.array([w,h])*.5
  a=np.clip(np.ceil(P.min(0)-1).astype(int),[0,0],[w,h]);b=np.clip(np.floor(P.max(0)).astype(int)+1,[0,0],[w,h])
  if np.any(b<=a):continue
  if np.sum(P[:,0]*np.roll(P[:,1],-1)-P[:,1]*np.roll(P[:,0],-1))<0:P=P[::-1]
  yy,xx=np.mgrid[a[1]:b[1],a[0]:b[0]]
  mask[a[1]:b[1],a[0]:b[0]]|=tri_mask(xx,yy,list(P))
 return mask
before=next(p for p in M['old'] if p['role']=='white')
after=next(p for p in M['coat'] if p['role']=='cove')
oldP=positions(before)[87:159];newP=positions(after)
glassP=np.concatenate([positions(o) for o in M['omittedGlassProjectedForCrop']])
def image(n,a):
 path=OUT/(n+'.png');Image.fromarray(a).save(path)
 return {'png':sha(path.read_bytes()),'decoded':sha(a.tobytes())}
res={}
for name,cv in M['views'].items():
 oldG=geometry_support(oldP,cv);newG=geometry_support(newP,cv);glassG=geometry_support(glassP,cv)
 old=render(cv);split=render(cv,split=True);new=render(cv,'coat');again=render(cv,'coat');restore=render(cv)
 a,b,c,d=render(cv,'old','high'),render(cv,'old','low'),render(cv,'coat','high'),render(cv,'coat','low')
 arms={'old':old,'split':split,'coat':new,'repeat':again,'restore':restore,
  'old-high':a,'old-low':b,'coat-high':c,'coat-low':d}
 oldMark=a[:,:,0].astype('i2')-b[:,:,0];newMark=c[:,:,0].astype('i2')-d[:,:,0]
 assert np.min(oldMark)>=0 and np.min(newMark)>=0
 mask=(oldMark>0)|(newMark>0)
 diff=np.max(np.abs(old[:,:,:3].astype('i2')-new[:,:,:3]),axis=2)
 y,x=np.nonzero(oldG|newG)
 # A 1:1 material rectangle derived only from registered P/V. No visual
 # rescaling or cropping out failed pixels. The raw full-scene score is first.
 crop=[max(0,x.min()-12),max(0,y.min()-12),min(w,x.max()+13),min(h,y.max()+13)]
 l,t,r,f=map(int,crop)
 result={'affected':int((diff>0).sum()),'strongRGBGT2':int((diff>2).sum()),
   'oldVisibleMSAAPixels':int((oldMark>0).sum()),'newVisibleMSAAPixels':int((newMark>0).sum()),
   'oldPure':int((oldMark==255).sum()),'newPure':int((newMark==255).sum()),
   'oldMarkerOutsideProjected':int(np.count_nonzero((oldMark>0)&~oldG)),
   'newMarkerOutsideProjected':int(np.count_nonzero((newMark>0)&~newG)),
   'rgbOutsideVisibleRole':int(np.count_nonzero((diff>0)&~mask)),
   'rgbOutsideProjection':int(np.count_nonzero((diff>0)&~(oldG|newG))),
   'alphaChanged':int(np.count_nonzero(old[:,:,3]!=new[:,:,3])),
   'oldFullVersusSplitExact':bool(np.array_equal(old,split)),
   'oldRestoreExact':bool(np.array_equal(old,restore)),'newRepeatExact':bool(np.array_equal(new,again)),
   'crop1to1':list(map(int,crop)),'omittedGlassProjectedPixelsInCrop':int(glassG[t:f,l:r].sum()),
   'raw':{nm:image(name+'-'+nm,a) for nm,a in arms.items()}}
 res[name]=result
 print(name,{k:v for k,v in result.items() if k!='raw'},flush=True)
R={'scope':M['scope'],'size':[w,h],'three':M['three'],'driver':driver,'renderer':software,'samples':4,'depthBits':24,
 'sourceManifestSHA':sha((D/'manifest.json').read_bytes()),'views':res}
(OUT/'receipt.json').write_text(json.dumps(R,indent=2)+'\n')
for k,p in res.items():
 assert p['oldFullVersusSplitExact'] and p['oldRestoreExact'] and p['newRepeatExact'],k
 assert all(p[m]==0 for m in ['alphaChanged','oldMarkerOutsideProjected','newMarkerOutsideProjected',
                              'rgbOutsideVisibleRole','rgbOutsideProjection']),k
 assert p['strongRGBGT2']>=({'exterior':80,'deck':100,'joinery':300}[k]),k
assert res['joinery']['omittedGlassProjectedPixelsInCrop']==0
