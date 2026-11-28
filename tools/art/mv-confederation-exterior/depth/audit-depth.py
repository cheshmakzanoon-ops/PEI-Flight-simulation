"""Real native EGL arbitration of the exact ferry subject with a common-log-depth occluder."""
import base64,ctypes as C,hashlib,json,sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from egl_support import gl,I,U,V,program,e0,driver

r=json.load(sys.stdin);w,h=r['frame'];f=C.c_float;byte=C.c_ubyte
F=lambda n,t,*a:gl('gl'+n,t,*a)
H=lambda q:hashlib.sha256(q).hexdigest()
def gen(k):
 a=U();F(k,None,I,V)(1,C.byref(a));assert a.value;return a.value
P={k:program(s) for k,s in r['program'].items()}
raster,resolve=gen('GenFramebuffers'),gen('GenFramebuffers')
B=F('BindFramebuffer',None,U,U);bindRB=F('BindRenderbuffer',None,U,U)
for buf,ms in [(raster,True),(resolve,False)]:
 B(0x8d40,buf)
 for slot,fmt in [(0x8ce0,0x8058)]+([(0x8d00,0x81a6)] if ms else []):
  b=gen('GenRenderbuffers');bindRB(0x8d41,b)
  if ms:F('RenderbufferStorageMultisample',None,U,I,U,I,I)(0x8d41,4,fmt,w,h)
  else:F('RenderbufferStorage',None,U,U,I,I)(0x8d41,fmt,w,h)
  F('FramebufferRenderbuffer',None,U,U,U,U)(0x8d40,slot,0x8d41,b)
 assert F('CheckFramebufferStatus',U,U)(0x8d40)==0x8cd5
B(0x8d40,raster);N=I();F('GetIntegerv',None,U,V)(0x80a9,C.byref(N));assert N.value==4
bindA=F('BindBuffer',None,U,U);bindVAO=F('BindVertexArray',None,U);attrs={}
for slot,geometry in [('ship',r['shipGeometry']),('raised',r['raisedGeometry']),('plane',{'position':r['plane']})]:
 attrs[slot]={}
 for k,v in geometry.items():
  raw=base64.b64decode(v['b'],validate=True)
  fmt={'Float32Array':(0x1406,4),'Uint8Array':(0x1401,1)}[v['constructor']]
  assert v['normalized'] is False and H(raw)==v['sha']
  assert len(raw)==v['count']*v['components']*fmt[1]
  assert v['constructor']==('Uint8Array' if k=='paintRole' else 'Float32Array')
  assert v['components']==(1 if k=='paintRole' else 3)
  if k=='paintRole':assert len(set(raw))>2
  if slot=='ship':assert r['candidateGeometryDigests'][k]==v['sha']
  b=gen('GenBuffers');bindA(0x8892,b)
  F('BufferData',None,U,C.c_ssize_t,V,U)(0x8892,len(raw),C.c_char_p(raw),0x88e4)
  attrs[slot][k]=(b,v['components'],v['count'],fmt[0])
at=F('GetAttribLocation',I,U,C.c_char_p); u=F('GetUniformLocation',I,U,C.c_char_p)
use=F('UseProgram',None,U)
words=lambda values:(f*len(values))(*values)
def draw(p,mesh,pose,mark=1):
 q=P[p];use(q)
 vi=gen('GenVertexArrays');bindVAO(vi)
 for k,(buf,size,count,fmt) in attrs[mesh].items():
  j=at(q,k.encode())
  if j<0:
   assert k!='paintRole'
   continue
  bindA(0x8892,buf);F('EnableVertexAttribArray',None,U)(j)
  F('VertexAttribPointer',None,U,I,U,byte,I,V)(j,size,fmt,0,0,None)
 for name,val in {**r['models'][pose],'projectionMatrix':r['projectionMatrix'],'viewMatrix':r['viewMatrix'],
                  'cameraPosition':r['cameraPosition'],'ferrySun':[-.53,.79,-.3]}.items():
  j=u(q,name.encode())
  if j<0:continue
  if len(val)==16:F('UniformMatrix4fv',None,I,I,byte,V)(j,1,0,words(val))
  if len(val)==9:F('UniformMatrix3fv',None,I,I,byte,V)(j,1,0,words(val))
  if len(val)==3:F('Uniform3f',None,I,f,f,f)(j,*val)
 for name,num in [('logDepthBufFC',r['logDepthBufFC']),('ferryProof',mark),('toneMappingExposure',1)]:
  j=u(q,name.encode())
  if j>=0:F('Uniform1f',None,I,f)(j,num)
 F('DrawArrays',None,U,I,I)(0x4,0,attrs[mesh]['position'][2])
 e0('linked original ship or stock-depth plane')
 F('DeleteVertexArrays',None,I,V)(1,C.byref(U(vi)))
def capture(*items):
 B(0x8d40,raster);F('Viewport',None,I,I,I,I)(0,0,w,h)
 F('ClearColor',None,f,f,f,f)(0.,0.,0.,1.);F('Clear',None,U)(0x4100)
 for k in (0x0be2,0x0bd0,0x809e,0x0c11):F('Disable',None,U)(k)
 for k in (0x0b71,0x0b44):F('Enable',None,U)(k)
 F('DepthFunc',None,U)(0x0203);F('FrontFace',None,U)(0x0901);F('CullFace',None,U)(0x0405)
 for item in items:draw(*item)
 B(0x8ca8,raster);B(0x8ca9,resolve)
 F('BlitFramebuffer',None,I,I,I,I,I,I,I,I,U,U)(0,0,w,h,0,0,w,h,0x4000,0x2600)
 B(0x8ca8,resolve)
 x=np.empty((h,w,4),np.uint8);F('ReadPixels',None,I,I,I,I,U,U,V)(0,0,w,h,0x1908,0x1401,x.ctypes.data)
 assert np.all(x[:,:,3]==255)
 return x[::-1].copy()
ship=('sharedLog','ship',0);wrong=('conventional','ship',0)
near=('stockDepthOccluder','plane',1);far=('stockDepthOccluder','plane',2)
a=capture(ship);old=capture(wrong);a0=capture(near);a1=capture(far)
n0=capture(ship,near);n1=capture(near,ship);f0=capture(ship,far);f1=capture(far,ship)
err=capture(far,wrong)
support=a[:,:,0]>0;full=a[:,:,0]==255
assert np.array_equal(a,old) and np.array_equal(a0,a1)
assert np.array_equal(a0,n0) and np.array_equal(n0,n1)
assert np.array_equal(f0,f1) and np.array_equal(f0[full],a[full])
assert np.array_equal(f0[~support],a0[~support]) and not np.array_equal(f0,err)
aperture=capture(('sharedLog','raised',3,2))
assert np.all(aperture[:,:,0]==aperture[:,:,1]) and np.all(aperture[:,:,0]==aperture[:,:,2])
paintEvidence=int((aperture[:,:,0]>0).sum())
assert paintEvidence>300
output=Path(sys.argv[1]);output.mkdir()
for k,data in zip(['subject','foreground','background','wrong-depth','paint-role'],[a,n1,f1,err,aperture]):
 Image.fromarray(data).save(output/(k+'.png'),optimize=True)
print(json.dumps({'scope':'Detached real EGL opaque arbitration, no shore, actual route or mount approval.',
                  'samples':N.value,'driver':driver,'sharedCoverage':int(support.sum()),'exactFullSharedPixels':int(full.sum()),
                  'foregroundAndBackgroundSubmissionOrdersExact':True,
                  'originalSubmittedLaneFormat':{'paintRole':'unnormalized Uint8 GL_UNSIGNED_BYTE','positionNormalPigment':'Float32 GL_FLOAT'},
                  'paintRoleOnlyApertureControlPixels':paintEvidence,
                  'paintRoleOnlyRGBA':H(aperture.tobytes()),
                  'wrongConventionalPixelsThatDiffer':int(np.any(err!=f1,axis=2).sum()),
                  'shaders':r['shaders'],'imagesRGBA':[H(z.tobytes())for z in [a,n1,f1,err]]},indent=2))
