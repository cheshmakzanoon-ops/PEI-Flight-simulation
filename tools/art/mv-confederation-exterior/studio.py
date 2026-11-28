"""Actual r187-expanded source in a private Mesa GLES four-sample detached display.
The ship has one opaque draw. A separate studio mirror view is not a live ship/water effect.
"""
import ctypes as C
import sys, json, hashlib, base64
from pathlib import Path
from egl_support import gl,I,U,V,e0,program,driver
import numpy as np
from PIL import Image
D=Path(sys.argv[1]);assert not D.exists()
J=json.load(sys.stdin);W,H=J['frame']
P={a:program(b) for a,b in J['source'].items()}
f=C.c_float;one=C.c_ubyte
F=lambda name,res,*args:gl('gl'+name,res,*args)
def gen(n):
 a=U();F(n,None,I,V)(1,C.byref(a));assert a.value>0;return a.value
u=F('GetUniformLocation',I,U,C.c_char_p);a=F('GetAttribLocation',I,U,C.c_char_p)
G=F('GetIntegerv',None,U,V)
bind=F('BindFramebuffer',None,U,U);v=F('Viewport',None,I,I,I,I)
clear=F('Clear',None,U);background=F('ClearColor',None,f,f,f,f)
rb=F('BindRenderbuffer',None,U,U);att=F('FramebufferRenderbuffer',None,U,U,U,U)
render=gen('GenFramebuffers');resolve=gen('GenFramebuffers');mirror=gen('GenFramebuffers')
for k,ms in [(render,True),(resolve,False)]:
 bind(0x8d40,k)
 for slot,kind in [(0x8ce0,0x8058)]+([(0x8d00,0x81a6)]if ms else []):
  obj=gen('GenRenderbuffers');rb(0x8d41,obj)
  if ms:F('RenderbufferStorageMultisample',None,U,I,U,I,I)(0x8d41,4,kind,W,H)
  else:F('RenderbufferStorage',None,U,U,I,I)(0x8d41,kind,W,H)
  att(0x8d40,slot,0x8d41,obj)
 assert F('CheckFramebufferStatus',U,U)(0x8d40)==0x8cd5
mirrorTexture=gen('GenTextures')
GLT=0x0de1
tex=F('BindTexture',None,U,U);tex(GLT,mirrorTexture)
for name,value in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812f),(0x2803,0x812f)]:
 F('TexParameteri',None,U,U,I)(GLT,name,value)
F('TexImage2D',None,U,I,I,I,I,I,U,U,V)(GLT,0,0x8058,W,H,0,0x1908,0x1401,None)
bind(0x8d40,mirror)
F('FramebufferTexture2D',None,U,U,U,U,I)(0x8d40,0x8ce0,GLT,mirrorTexture,0)
assert F('CheckFramebufferStatus',U,U)(0x8d40)==0x8cd5
tex(GLT,0);bind(0x8d40,render)
AA=I();G(0x80a9,C.byref(AA));assert AA.value==4
shaderUse=F('UseProgram',None,U)
blit=F('BlitFramebuffer',None,I,I,I,I,I,I,I,I,U,U)
read=F('ReadPixels',None,I,I,I,I,U,U,V)
attrib=F('VertexAttribPointer',None,U,I,U,one,I,V)
ena=F('EnableVertexAttribArray',None,U);dis=F('DisableVertexAttribArray',None,U)
bindA=F('BindBuffer',None,U,U)
data=F('BufferData',None,U,C.c_ssize_t,V,U)
M4=F('UniformMatrix4fv',None,I,I,one,V);M3=F('UniformMatrix3fv',None,I,I,one,V)
v1=F('Uniform1f',None,I,f);v2=F('Uniform2f',None,I,f,f);v3=F('Uniform3f',None,I,f,f,f)
i1=F('Uniform1i',None,I,I)
def words(v): return(f*len(v))(*v)
sha=lambda b:hashlib.sha256(b).hexdigest()
attr={}
for k,q in J['packed'].items():
 attr[k]={}
 for name,x in q['attrs'].items():
  s=base64.b64decode(x['b64'],validate=True);assert len(s)==x['bytes'] and sha(s)==x['sha']
  b=gen('GenBuffers');bindA(0x8892,b);data(0x8892,len(s),C.c_char_p(s),0x88e4)
  assert not x['normalized']
  t={'Float32Array':0x1406,'Uint8Array':0x1401}[x['kind']]
  attr[k][name]=(x['itemSize'],t,b)
identity=np.eye(4).ravel().tolist()
def draw(t,lane,k,proof=False):
 program=P[lane];shaderUse(program)
 def un(name,optional=False):
  l=u(program,name.encode())
  if not optional: assert l>=0,(lane,name)
  return l
 reflected=lane=='mirror'
 for name,m in zip(['modelMatrix','viewMatrix','projectionMatrix'],
                   [t['mirrorMatrix'] if reflected else identity,*t['matrix']]):
  M4(un(name),1,0,words(m))
 M3(un('normalMatrix'),1,0,words(t['mirrorNormal'] if reflected else t['normalMatrix']))
 # Drivers can remove unused display encoding in the mirror-only branch.
 v1(un('toneMappingExposure',True),1.)
 v1(un('ferryProof'),float(proof))
 v3(un('cameraPosition'),*t['eye']);v3(un('ferrySun'),*J['lights'])
 if lane=='water':
  F('ActiveTexture',None,U)(0x84c0);tex(GLT,mirrorTexture)
  i1(un('ferryDisplayReflection'),0);v2(un('ferryDisplayFrame'),W,H)
 L=[]
 for name,(n,ty,b) in attr[k].items():
  l=a(program,name.encode());assert l>=0,(lane,name)
  bindA(0x8892,b);ena(l);attrib(l,n,ty,0,0,None);L.append(l)
 F('DrawArrays',None,U,I,I)(4,0,J['packed'][k]['vertices'])
 for l in L:dis(l)
 if lane=='water':tex(GLT,0)
def start(shade,reflection=False):
 bind(0x8d40,render);v(0,0,W,H);background(*shade);clear(0x4100)
 for s in [0xB71,0xB44]:F('Enable',None,U)(s)
 for s in [0xBE2,0xBD0,0x809E,0xC11]:F('Disable',None,U)(s)
 F('DepthFunc',None,U)(0x0203);F('FrontFace',None,U)(0x0900 if reflection else 0x0901);F('CullFace',None,U)(0x0405)
def to(k):
 bind(0x8ca8,render);bind(0x8ca9,k)
 blit(0,0,W,H,0,0,W,H,0x4000,0x2600);bind(0x8ca8,k)
def photo():
 x=np.empty((H,W,4),np.uint8);read(0,0,W,H,0x1908,0x1401,x.ctypes.data)
 e0('literal 1x framebuffer')
 return x[::-1].copy()
def capture(t,proof=False,enableMirror=True):
 if not proof and enableMirror:
  start((0.,0.,0.,0.),True);draw(t,'mirror',t.get('model','subject'));to(mirror)
  mirrorRole=photo()[:,:,3]
 else:mirrorRole=None
 shade=(.617,.714,.782,1.) if not proof else (0.,0.,0.,1.)
 start(shade)
 draw(t,'water' if not proof and enableMirror else 'original','floor',proof)
 draw(t,'original',t.get('model','subject'),proof)
 to(resolve)
 return photo(),mirrorRole
D.mkdir()
result=[]
for t in J['views']:
 name=t['id']
 p,mr=capture(t);m,_=capture(t,True)
 neutral,_=capture(t,False,False)
 restored,m2=capture(t)
 assert np.array_equal(restored,p) and np.array_equal(mr,m2)
 assert np.all(p[:,:,3]==255) and np.array_equal(p[:,:,3],neutral[:,:,3])
 eyes=m[:,:,0]>0
 Y,X=np.where(eyes);assert len(X)>5500
 b=[int(X.min()),int(Y.min()),int(X.max()+1),int(Y.max()+1)]
 assert b[0]>14 and b[1]>14 and b[2]<W-14 and b[3]<H-14
 mirrorChanged=(p[:,:,:3]!=neutral[:,:,:3]).any(axis=2)
 # A closed pure opaque hull sample must still be exact; fractionally owned edge pixels can share water radiance.
 assert not mirrorChanged[m[:,:,0]==255].any()
 assert (mr>0).sum()>2000
 init=Image.fromarray(p[:,:,:3]);q=D/(name+'.webp');init.save(q,lossless=True,method=4)
 crop=(max(0,b[0]-19),max(0,b[1]-17),min(W,b[2]+19),min(H,b[3]+32))
 q1=D/(name+'-crop.webp');init.crop(crop).save(q1,lossless=True,method=4)
 mask=D/(name+'-role.png');Image.fromarray(m[:,:,0]).save(mask,optimize=True)
 diagnostics={}
 if t.get('gateComparison',False):
  aperture,_=capture(t,2,False)
  n=int((aperture[:,:,0]>0).sum())
  assert n>=250 if t.get('model')=='raised' else n==0
  aPath=D/(name+'-aperture-role.png')
  Image.fromarray(aperture[:,:,0]).save(aPath,optimize=True)
  diagnostics={'authoredAperturePixels':n,'authoredApertureRoleSHA256':sha(aPath.read_bytes())}
 result.append({'view':t,**diagnostics,'actualModelSilhouettePixels':int(eyes.sum()),'actualBoundsFromRole':b,
  'image':q.name,'imageSHA256':sha(q.read_bytes()),'oneToOneCrop':q1.name,'oneToOneCropSHA256':sha(q1.read_bytes()),
  'markerSHA256':sha(mask.read_bytes()),'exactColorRepeat':True,'pureShipUnchangedByMirror':True,
  'privateMirrorHits':int((mr>0).sum()),'studioWaterPixelsChangedByMirror':int(mirrorChanged.sum())})
record={'scope':J['scope'],'driver':driver,'r187':J['three'],'frame':[W,H],'sampleCount':AA.value,
 'presentScale':'literal 1:1 native pixel crops','modelTriangles':J['packed']['subject']['vertices']//3,
 'sceneDraws':3,'modelDraws':1,'artTextureCount':0,'extraStudioMirrorDraws':1,'studioResolutionMirrorTargetBytes':W*H*4,
 'shaderSHA':J['sourceSHA'],'planSHA':J['planSHA'],'views':result,'modelBounds':J['bounds'],
 'dimensions':J['dimensions'],'spans':J['spans'],'raisedSpans':J['raisedSpans'],
 'raisedModelTriangles':J['packed']['raised']['vertices']//3,'endStudyPlanSHA':J['endStudyPlanSHA'],
 'actualSubmissionDigests':{k:{a:b['sha']for a,b in t['attrs'].items()}for k,t in J['packed'].items()}}
(D/'receipt.json').write_text(json.dumps(record,indent=2)+'\n')
left=Image.open(D/'oblique-end-a-crop.webp').convert('RGB')
right=Image.open(D/'oblique-end-b-crop.webp').convert('RGB')
height=max(left.height,right.height)
pair=Image.new('RGB',(left.width+12+right.width,height),(25,29,33))
pair.paste(left,(0,(height-left.height)//2));pair.paste(right,(left.width+12,(height-right.height)//2))
pair.save(D/'reciprocal-apparent-size.webp',lossless=True,method=4)
left=Image.open(D/'end-closed-crop.webp').convert('RGB')
right=Image.open(D/'end-static-raised-crop.webp').convert('RGB')
height=max(left.height,right.height)
ep=Image.new('RGB',(left.width+12+right.width,height),(25,29,33))
ep.paste(left,(0,(height-left.height)//2));ep.paste(right,(left.width+12,(height-right.height)//2))
ep.save(D/'single-visor-closed-and-raised.webp',lossless=True,method=4)

print(json.dumps({'triangles':record['modelTriangles'],'views':[[p['image'],p['actualBoundsFromRole'],p['actualModelSilhouettePixels'],
 p['privateMirrorHits'],p['studioWaterPixelsChangedByMirror']]for p in result]}))
