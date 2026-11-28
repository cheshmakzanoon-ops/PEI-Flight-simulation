"""Actual ES3.2 RGBA8/D24 log-depth material experiment. No scene/browser hooks."""
import base64,ctypes as C,hashlib,json,sys
from pathlib import Path
import numpy as np
from PIL import Image
from egl_support import gl,I,U,V,S,e0,program,driver

O=Path(sys.argv[1]);assert not O.exists() and not O.is_symlink()
J=json.load(sys.stdin);W,H=J['frame'];sha=lambda b:hashlib.sha256(b).hexdigest()
F=lambda n,r,*a:gl('gl'+n,r,*a)
f=C.c_float;c=C.c_ubyte
F('GetString',S,U)(0x1f03).decode().split().index('GL_NV_read_depth')
def gi(n):
 a=I();F('GetIntegerv',None,U,V)(n,C.byref(a));return a.value
def gen(k):
 a=U();F(k,None,I,V)(1,C.byref(a));assert a.value>0;return a.value
use=F('UseProgram',None,U);bind=F('BindFramebuffer',None,U,U);buf=F('BindBuffer',None,U,U)
rb=F('BindRenderbuffer',None,U,U);att=F('FramebufferRenderbuffer',None,U,U,U,U)
ms,res=gen('GenFramebuffers'),gen('GenFramebuffers')
for k,n in [(ms,4),(res,0)]:
 bind(0x8d40,k)
 for slot,fmt in [(0x8ce0,0x8058),(0x8d00,0x81a6)]:
  a=gen('GenRenderbuffers');rb(0x8d41,a)
  if n:F('RenderbufferStorageMultisample',None,U,I,U,I,I)(0x8d41,n,fmt,W,H)
  else:F('RenderbufferStorage',None,U,U,I,I)(0x8d41,fmt,W,H)
  att(0x8d40,slot,0x8d41,a)
 assert F('CheckFramebufferStatus',U,U)(0x8d40)==0x8cd5
 assert [gi(q) for q in (0x80a9,0x0d52,0x0d53,0x0d54,0x0d55,0x0d56)]==[n,8,8,8,8,24]
e0('Framebuffer')
prog={n:program(v) for n,v in J['programs'].items()}
Uloc=F('GetUniformLocation',I,U,S);Aloc=F('GetAttribLocation',I,U,S)
Uf=F('Uniform1f',None,I,f);Ui=F('Uniform1i',None,I,I);U3=F('Uniform3f',None,I,f,f,f);U4=F('Uniform4f',None,I,f,f,f,f)
M=F('UniformMatrix4fv',None,I,I,c,V);A=F('VertexAttribPointer',None,U,I,U,c,I,V)
enable=F('Enable',None,U);disable=F('Disable',None,U)
rpx=F('ReadPixels',None,I,I,I,I,U,U,V)
data={}
for name,v in J['geometries'].items():
 data[name]=(v['vertices'],{})
 for an,r in v['attributes'].items():
  b=base64.b64decode(r['wire'],validate=True)
  assert sha(b)==r['sha'] and len(b)==4*v['vertices']*r['itemSize']
  o=gen('GenBuffers');buf(0x8892,o);F('BufferData',None,U,C.c_ssize_t,V,U)(0x8892,len(b),C.c_char_p(b),0x88e4)
  data[name][1][an]=(o,r['itemSize'])
def draw(key,mesh,v,gain=0,mark=0,air=1):
 p=prog[key];use(p)
 def u(s):return Uloc(p,s.encode())
 for name,m in zip(('modelMatrix','viewMatrix','projectionMatrix'),(np.eye(4).ravel().tolist(),*v['matrices'])):
  loc=u(name);assert loc>=0;M(loc,1,0,(f*len(m))(*m))
 depth=u('logDepthBufFC');assert depth>=0;Uf(depth,J['depthFC'])
 Uf(u('toneMappingExposure'),1.);U3(u('cameraPosition'),*v['eye']);U3(u('sun'),*J['bind']['light'])
 U4(u('peiwcAxis'),*J['bind']['axis']);Ui(u('peiwcFirst'),J['bind']['first']);Ui(u('peiwcEnd'),J['bind']['end'])
 Uf(u('peiwcGain'),float(gain));Ui(u('peiwcProbeMode'),mark);Ui(u('peiwcDiagnostic'),mark)
 Uf(u('atmosphericLabGain'),air)
 for name,(h,n) in data[mesh][1].items():
  a=Aloc(p,name.encode())
  if a<0:continue
  buf(0x8892,h);F('EnableVertexAttribArray',None,U)(a);A(a,n,0x1406,0,0,None)
 F('DrawArrays',None,U,I,I)(4,0,data[mesh][0])
 e0('actual draws '+key)
def view(v,key,gain=0,marker=0,peer=0,exposure=False):
 bind(0x8d40,ms);F('Viewport',None,I,I,I,I)(0,0,W,H)
 F('ClearColor',None,f,f,f,f)(*((.713,.790,.835,1.) if not (marker or peer) else (0.,0.,0.,1.)))
 F('ClearDepthf',None,f)(1.);F('Clear',None,U)(0x4100)
 for i in (0xB44,0xBE2,0xBD0,0x809E,0x80A0,0xC11):disable(i)
 enable(0xB71);F('DepthMask',None,c)(1);F('DepthFunc',None,U)(0x0203)
 F('FrontFace',None,U)(0x0901)
 draw('context','below' if exposure else 'context',v,mark=peer or (7 if marker else 0))
 draw('mark' if marker or peer else key,'curtain',v,gain,marker or (7 if peer else 0))
 bind(0x8ca8,ms);bind(0x8ca9,res)
 F('BlitFramebuffer',None,I,I,I,I,I,I,I,I,U,U)(0,0,W,H,0,0,W,H,0x4100,0x2600)
 bind(0x8ca8,res)
 a=np.empty((H,W,4),np.uint8);d=np.empty((H,W),np.uint32)
 rpx(0,0,W,H,0x1908,0x1401,a.ctypes.data);rpx(0,0,W,H,0x1902,0x1405,d.ctypes.data)
 e0('exact native D24 resolve and RGB')
 return a[::-1].copy(),d[::-1].copy()
def same(a,b):return np.array_equal(a,b)
def SFile(data,name):
 p=O/name;im=Image.fromarray(data)
 if p.suffix=='.webp':im.save(p,lossless=True,method=4)
 else:im.save(p,optimize=True)
 return {'file':name,'sha256':sha(p.read_bytes())}
def delta(a,b):return np.max(np.abs(a[:,:,:3].astype(np.int16)-b[:,:,:3].astype(np.int16)),axis=2)
def luminance(a):
 c=a[:,:,:3]/255
 return np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92)@np.array([.2126,.7152,.0722])

O.mkdir()
windows=[]
for v in J['views']:
 id=v['id'];results={}
 above,ad=view(v,'plain',marker=1)
 protected={l:view(v,'plain',marker=3)[0][:,:,0] if l=='other-curtains' else
  view(v,'plain',peer=j)[0][:,:,0] for j,l in [(1,'water'),(2,'turf'),(3,'foreground'),(4,'other-curtains')]}
 mark=above[:,:,0]
 assert int((mark==255).sum())>=v['min']
 assert all(int((k==255).sum())>10 for k in protected.values())
 for variant in ('plain','aerial'):
  old,d0=view(v,variant)
  neutral,dn=view(v,variant+'Active',0)
  now,d1=view(v,variant+'Active',1)
  restore,dr=view(v,variant)
  repeat,d2=view(v,variant+'Active',1)
  assert same(old,neutral) and same(old,restore) and same(now,repeat),(id,variant,'controls')
  assert all(same(d0,k) for k in (dn,d1,dr,d2,ad)),(id,variant,'depth')
  assert (d0.min()<d0.max()) and same(old[:,:,3],now[:,:,3]) and np.all(old[:,:,3]==255)
  dx=delta(old,now)
  assert int(dx[mark==0].max(initial=0))==0
  assert all(np.all(dx[k==255]==0) for k in protected.values())
  count=int(((dx>1)&(mark==255)).sum());assert count>20,(id,variant,count)
  assert int((d0!=4294967295).sum())>1000
  if variant=='plain':
   baseline,art=old,now
   pub=[SFile(old[:,:,:3],id+'-before.webp'),SFile(now[:,:,:3],id+'-after.webp'),SFile(mark,id+'-selected.png')]
  pure=mark==255
  Y=(luminance(now)-luminance(old))[pure]
  results[variant]={'pureSelectedRGBOver1':count,'maxPureRGBDelta':int(dx[pure].max()),
   'pureLinearLumaDeltaP10_50_90':np.percentile(Y,[10,50,90]).round(7).tolist(),
   'opaqueAlphaExact':True,'unselectedRGBExact':True,'stockGain0AndRollbackExact':True,
   'sameActualResolvedDepth':True,'depthR32SHA256':sha(d0.astype('<u4').tobytes()),
   'repeatActiveExact':True}
 # Explicit non-vacuous below-ocean negative: the water context is lowered in a separate diagnostic pass.
 below,belowDepth=view(v,'plain',marker=2,exposure=True)
 plain,bd0=view(v,'plain',exposure=True);hint,bd1=view(v,'plainActive',1,exposure=True)
 underwater=below[:,:,0]
 assert int((underwater==255).sum())>20
 assert np.all(delta(plain,hint)[underwater==255]==0) and same(bd0,bd1) and same(bd0,belowDepth)
 ys,xs=np.where(mark>0)
 rect=(max(0,int(xs.min())-12),max(0,int(ys.min())-18),min(W,int(xs.max())+13),min(H,int(ys.max())+22))
 x0,y0,x1,y1=rect
 crop=Image.new('RGB',((x1-x0)*2+10,y1-y0),(24,29,31))
 crop.paste(Image.fromarray(baseline[y0:y1,x0:x1,:3]),(0,0))
 crop.paste(Image.fromarray(art[y0:y1,x0:x1,:3]),(x1-x0+10,0))
 pub += [SFile(np.array(crop),id+'-compare-1x.webp')]
 windows.append({'view':v,'anySelectedBankAtPositiveY':int((mark>0).sum()),
  'pureSelected':int((mark==255).sum()),'pureBelowSeaInExposedNegative':int((underwater==255).sum()),
  'protectedPure':{k:int((a==255).sum())for k,a in protected.items()},'profiles':results,'files':pub})
out={'scope':J['scope'],'driver':driver,'three':'r187','frame':[W,H],
  'color':'RGBA8, 4x MSAA, no dither','depth':'D24 multisample; exact resolved array via NV_read_depth, not individual sample readback',
  'logarithmicDepthBuffer':True,'logDepthBufFC':J['depthFC'],'ownerDrawsBeforeAndAfter':1,'ownerTriangles':J['pin']['vertices']//3,
  'selectedSpan':{k:J['pin'][k] for k in ('first','end')},'shaderSHA':J['sourceSHA'],'oldShaderPins':J['pins'],
  'assetless':True,'planSHA':J['planSHA'],'windows':windows}
(O/'receipt.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps([[a['view']['id'],a['pureSelected'],a['profiles']['plain']['pureSelectedRGBOver1'],a['pureBelowSeaInExposedNegative']]for a in windows]))
