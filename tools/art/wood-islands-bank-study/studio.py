"""Mesa GLES real RGBA8/D24 4x, using r187-expanded original art, no browser/network.
Pixels 1:1. Diagnostic pure/mixed coverage is not an assertion about hardware sample locations.
"""
import base64,ctypes as C,hashlib,json,sys,time
from pathlib import Path
from egl_support import gl,I,U,V,e0,program,driver
import numpy as np
from PIL import Image

D=Path(sys.argv[1]);assert not D.exists() and not D.is_symlink()
J=json.load(sys.stdin);W,H=J['frame']
P=program(J['source'])
f=C.c_float;one=C.c_ubyte
F=lambda name,res,*args:gl('gl'+name,res,*args)
G=F('GetIntegerv',None,U,V)
sha=lambda b:hashlib.sha256(b).hexdigest()
def get(k):
 a=I();G(k,C.byref(a));return a.value
def gen(n):
 a=U();F(n,None,I,V)(1,C.byref(a));assert a.value>0;return a.value
u=F('GetUniformLocation',I,U,C.c_char_p);a=F('GetAttribLocation',I,U,C.c_char_p)
bind=F('BindFramebuffer',None,U,U);viewport=F('Viewport',None,I,I,I,I)
clear=F('Clear',None,U);background=F('ClearColor',None,f,f,f,f)
rb=F('BindRenderbuffer',None,U,U);att=F('FramebufferRenderbuffer',None,U,U,U,U)
render=gen('GenFramebuffers');resolve=gen('GenFramebuffers')
for k,ms in [(render,True),(resolve,False)]:
 bind(0x8d40,k)
 for slot,kind in [(0x8ce0,0x8058),(0x8d00,0x81a6)]:
  obj=gen('GenRenderbuffers');rb(0x8d41,obj)
  if ms:F('RenderbufferStorageMultisample',None,U,I,U,I,I)(0x8d41,4,kind,W,H)
  else:F('RenderbufferStorage',None,U,U,I,I)(0x8d41,kind,W,H)
  att(0x8d40,slot,0x8d41,obj)
 assert F('CheckFramebufferStatus',U,U)(0x8d40)==0x8cd5
bind(0x8d40,render)
assert [get(x) for x in [0x80a9,0x0d52,0x0d53,0x0d54,0x0d55,0x0d56]]==[4,8,8,8,8,24]
# This linked shader has no sampler at all, including auxiliary contexts.
num=I();F('GetProgramiv',None,U,U,V)(P,0x8b86,C.byref(num))
linked={}
for i in range(num.value):
 buf=C.create_string_buffer(100);typ=U();size=I()
 F('GetActiveUniform',None,U,U,I,V,V,V,V)(P,i,len(buf),None,C.byref(size),C.byref(typ),buf)
 linked[buf.value.decode()]=typ.value
assert set(linked)=={'modelMatrix','viewMatrix','projectionMatrix','cameraPosition','bankSun','bankGain','bankProof','toneMappingExposure'},linked

shaderUse=F('UseProgram',None,U)
blit=F('BlitFramebuffer',None,I,I,I,I,I,I,I,I,U,U)
read=F('ReadPixels',None,I,I,I,I,U,U,V)
attrib=F('VertexAttribPointer',None,U,I,U,one,I,V)
ena=F('EnableVertexAttribArray',None,U)
bindA=F('BindBuffer',None,U,U)
data=F('BufferData',None,U,C.c_ssize_t,V,U)
M4=F('UniformMatrix4fv',None,I,I,one,V)
v1=F('Uniform1f',None,I,f);v3=F('Uniform3f',None,I,f,f,f)
def words(v): return(f*len(v))(*v)
attribs={}
for name,x in J['packed']['attrs'].items():
 s=base64.b64decode(x['b64'],validate=True);assert len(s)==x['bytes'] and sha(s)==x['sha']
 isIndex=name=='triIndex';target=0x8893 if isIndex else 0x8892
 b=gen('GenBuffers');bindA(target,b);data(target,len(s),C.c_char_p(s),0x88e4)
 assert not x['normalized']
 if isIndex:
  assert x['kind']=='Uint16Array';eb=b
 else:
  loc=a(P,name.encode());assert loc>=0
  typ={'Float32Array':0x1406,'Uint8Array':0x1401}[x['kind']]
  attribs[name]=(loc,x['itemSize'],typ,b)
def un(name):
 l=u(P,name.encode());assert l>=0,name;return l
def capture(t,gain,proof=0,phase=False):
 bind(0x8d40,render);viewport(0,0,W,H)
 background(0.,0.,0.,1.);clear(0x4100)
 for s in [0xB71,0xB44]:F('Enable',None,U)(s)
 for s in [0xBE2,0xBD0,0x809E,0x80A0,0xC11]:F('Disable',None,U)(s)
 F('DepthFunc',None,U)(0x0203);F('FrontFace',None,U)(0x0901);F('CullFace',None,U)(0x0405)
 shaderUse(P)
 dataM=[np.eye(4).ravel().tolist(),t['matrix'][0],t['phaseProjection'] if phase else t['matrix'][1]]
 for name,m in zip(['modelMatrix','viewMatrix','projectionMatrix'],dataM):
  M4(un(name),1,0,words(m))
 v1(un('toneMappingExposure'),1.);v1(un('bankGain'),float(gain));v1(un('bankProof'),float(proof))
 v3(un('cameraPosition'),*t['eye']);v3(un('bankSun'),*J['lights'])
 for l,n,ty,b in attribs.values():
  bindA(0x8892,b);ena(l);attrib(l,n,ty,0,0,None)
 bindA(0x8893,eb);start=time.monotonic()
 F('DrawElements',None,U,I,U,V)(4,J['packed']['indices'],0x1403,None)
 e0('literal original art')
 bind(0x8ca8,render);bind(0x8ca9,resolve)
 blit(0,0,W,H,0,0,W,H,0x4000,0x2600);bind(0x8ca8,resolve)
 x=np.empty((H,W,4),np.uint8);read(0,0,W,H,0x1908,0x1401,x.ctypes.data);e0('actual framebuffer extraction')
 return x[::-1].copy(),time.monotonic()-start
def save(a,name):
 p=D/name
 img=Image.fromarray(a)
 if p.suffix=='.webp':img.save(p,lossless=True,method=4)
 else:img.save(p,optimize=True)
 return {'name':name,'sha256':sha(p.read_bytes())}
def luma(x):
 u=x[:,:,:3]/255
 l=np.where(u>.04045,((u+.055)/1.055)**2.4,u/12.92)
 return l@[.2126,.7152,.0722]
def quant(x):return np.percentile(x,[10,50,90,99]).round(6).tolist()
D.mkdir()
result=[]
for t in J['views']:
 name=t['id']
 base,ba=capture(t,0)
 made,ca=capture(t,1)
 mark0=capture(t,0,4)[0];mark1=capture(t,1,4)[0]
 back=capture(t,0)[0];again=capture(t,1)[0]
 assert np.array_equal(mark0,mark1)
 assert np.array_equal(base,back) and np.array_equal(made,again),'neutral or candidate repeat failed'
 assert np.all(base[:,:,3]==255) and np.array_equal(base[:,:,3],made[:,:,3])
 role=mark0[:,:,0];active=role>0;pure=role==255
 assert np.array_equal(mark0[:,:,0],mark0[:,:,1]) and np.array_equal(mark0[:,:,2],role)
 # Independently replay each protected role through exactly the same prior depth/culling.
 # RGB marker is black outside this role but those fragments still write unchanged depth.
 protections={}
 tot=role.astype(np.int16)
 sky=None
 labels={1:'sky',2:'sea',3:'beach',5:'turf'}
 delta=np.abs(made[:,:,:3].astype(np.int16)-base[:,:,:3].astype(np.int16)).max(axis=2)
 for k,label in labels.items():
  a0=capture(t,0,k)[0];a1=capture(t,1,k)[0]
  assert np.array_equal(a0,a1),(name,label,'role motion')
  a=a0[:,:,0];tot+=a
  assert np.all(delta[a==255]==0),(name,label,'protected pure sample changed')
  assert np.all(~(a==255)|~active),(name,label,'pure cross-marker contradiction')
  protections[label]={'pure':int((a==255).sum()),'any':int((a>0).sum())}
  if label=='sky':sky=a
 assert np.all(np.abs(tot-255)<=2),(name,'ownership resolve does not partition image')
 # Synthetic frontal profile closure: no clear sky inside any occupied bank column.
 # This catches facing/coverage holes directly and is not a game water/coast seam proof.
 assert sky is not None
 enclosedSky=0
 for x in range(W):
  rows=np.flatnonzero(pure[:,x])
  if rows.size>1:enclosedSky+=int((sky[rows[0]:rows[-1]+1,x]>0).sum())
 assert enclosedSky==0,(name,'possible studio bank support gap',enclosedSky)
 # Intersection pixels legitimately mix antialiased bank and unchanged neighbouring roles.
 assert int(delta[~active].max(initial=0))==0,(name,'changed non-bank sample coverage')
 ys,xs=np.where(active);bounds=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)]
 strong=int((pure&(delta>3)).sum());anyBank=int(active.sum())
 assert anyBank>=J['gate']['minBankContributingPixelsEach'] and strong>=J['gate']['minPureStrongRGBOver3Each'],(name,anyBank,strong)
 y0,y1=luma(base),luma(made)
 toe=capture(t,1,6)[0][:,:,0]; dry=capture(t,1,7)[0][:,:,0]
 assert np.array_equal(toe,capture(t,0,6)[0][:,:,0]) and np.array_equal(dry,capture(t,0,7)[0][:,:,0])
 wetP,dryP=toe==255,dry==255
 assert np.all(~(wetP|dryP)|pure) and np.all(~(wetP&dryP))
 assert min(int(wetP.sum()),int(dryP.sum()))>=300
 wetMed,dryMed=round(float(np.median(y1[wetP])),6),round(float(np.median(y1[dryP])),6)
 assert wetMed<dryMed
 emission={'toe':{'purePixels':int(wetP.sum()),'candidateMedianLinearY':wetMed},
  'dryInterior':{'purePixels':int(dryP.sum()),'candidateMedianLinearY':dryMed},
  'scope':'fixed synthetic height below/above dry measurement masks, not real tide observations'}
 yg=(y1-y0)[pure]
 shift0=capture(t,0,0,True)[0];shift1=capture(t,1,0,True)[0];shiftMark=capture(t,1,4,True)[0][:,:,0]
 interior=pure&(shiftMark==255);rasterShift=(luma(shift1)-luma(shift0))-(y1-y0)
 patch=t['roi'];x0,yT,x1,yB=patch
 crop=Image.new('RGB',((x1-x0)*2+11,yB-yT),(27,31,33))
 crop.paste(Image.fromarray(base[yT:yB,x0:x1,:3]),(0,0));crop.paste(Image.fromarray(made[yT:yB,x0:x1,:3]),(x1-x0+11,0))
 files=[save(base[:,:,:3],name+'-before.webp'),save(made[:,:,:3],name+'-after.webp'),save(role,name+'-bank-role.png'),
   save(np.array(crop),name+'-1x.webp'),
   save(toe,name+'-toe-role.png'),save(dry,name+'-dry-role.png')]
 result.append({'view':t,'renderSecPlainReadEnd':round(ba,4),'renderSecGain1ReadEnd':round(ca,4),
    'bankAny':anyBank,'bankPure':int(pure.sum()),'bankPureStrongRGBOver3':strong,'bankBounds':bounds,'pureExteriorRGBMax':0,
    'skyContributorsBetweenFirstAndLastPureBankPerColumn':enclosedSky,'alphaOpaqueExact':True,'neutralRestoreExact':True,'activeRepeatExact':True,'allDepthRoleRastersExact':True,
    'protectedRoles':protections,'relativeToeDryContrast':emission,'bankPureLumaBeforeP10_50_90_99':quant(y0[pure]),'bankPureLumaAfterP10_50_90_99':quant(y1[pure]),
    'bankPureSignedLinearLumaChangeP10_50_90_99':quant(yg),'quarterPixel':{'bothPure':int(interior.sum()),
     'RMSLinearDifferenceOfDeltas':round(float(np.sqrt(np.mean(rasterShift[interior]**2))),7),
     'scope':'camera jitter only; still not moving-flight or real timing'},'files':files})
record={'scope':J['scope'],'driver':driver,'nativeFramebuffer':{'size':[W,H],'RGBA':8,'depthBits':24,'samples':4},
 'three':J['three'],'sceneIndexedDraws':1,'sceneTriangles':J['packed']['indices']//3,'vertices':J['packed']['vertices'],
 'boundAttributeBytes':sum(q['bytes'] for q in J['packed']['attrs'].values()),'samplers':0,'shaderSHA':J['sourceSHA'],
 'planSHA':J['planSHA'],'views':result,'actualSubmissionDigests':{a:b['sha'] for a,b in J['packed']['attrs'].items()}}
(D/'receipt.json').write_text(json.dumps(record,indent=2)+'\n')
print(json.dumps({'triangles':record['sceneTriangles'],'views':[[v['view']['id'],v['bankAny'],v['bankPureStrongRGBOver3'],v['bankBounds']] for v in result]}))
