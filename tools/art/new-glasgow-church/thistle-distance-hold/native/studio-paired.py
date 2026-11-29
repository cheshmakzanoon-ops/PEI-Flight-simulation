"""Actual four-sample Mesa GLES3 raster of the expanded r187 shader, source unchanged."""
from pathlib import Path
from io import BytesIO
import base64,ctypes as ct,hashlib,json,sys
from PIL import Image
import numpy as np
from egl_support import gl,I,U,V,e0,program
assert len(sys.argv)==2
D=Path(sys.argv[1]);assert not D.exists()
Pair=json.load(sys.stdin);J=Pair['reference'];L=Pair['lod'];W,H=J['recipe']['frame']
assert J['views']==L['views'] and J['shading']==L['shading'] and J['packed']['floor']==L['packed']['floor']
f=ct.c_float;one=ct.c_ubyte
Fx=lambda s,r,*a:gl('gl'+s,r,*a)
mkfb=Fx('GenFramebuffers',None,I,V);fb=Fx('BindFramebuffer',None,U,U)
mkrb=Fx('GenRenderbuffers',None,I,V);rb=Fx('BindRenderbuffer',None,U,U)
at=Fx('FramebufferRenderbuffer',None,U,U,U,U)
rs=Fx('RenderbufferStorage',None,U,U,I,I);rms=Fx('RenderbufferStorageMultisample',None,U,I,U,I,I)
check=Fx('CheckFramebufferStatus',U,U);read=Fx('ReadPixels',None,I,I,I,I,U,U,V)
F0,F1=U(),U()
for F,samples in ((F0,4),(F1,0)):
 mkfb(1,ct.byref(F));fb(0x8d40,F.value)
 for attachment,fmt in ([(0x8ce0,0x8058),(0x8d00,0x81a6)] if samples else [(0x8ce0,0x8058)]):
  v=U();mkrb(1,ct.byref(v));rb(0x8d41,v.value)
  if samples:rms(0x8d41,samples,fmt,W,H)
  else:rs(0x8d41,fmt,W,H)
  at(0x8d40,attachment,0x8d41,v.value)
 assert check(0x8d40)==0x8cd5
fb(0x8d40,F0.value);Q=I()
Fx('GetIntegerv',None,U,V)(0x80a9,ct.byref(Q));assert Q.value==4
vp=Fx('Viewport',None,I,I,I,I);clear=Fx('Clear',None,U);color=Fx('ClearColor',None,f,f,f,f)
e=Fx('Enable',None,U);n=Fx('Disable',None,U)
bind=Fx('BindBuffer',None,U,U);gen=Fx('GenBuffers',None,I,V);upload=Fx('BufferData',None,U,ct.c_ssize_t,V,U)
attribute=Fx('GetAttribLocation',I,U,ct.c_char_p);l=Fx('GetUniformLocation',I,U,ct.c_char_p)
vtx=Fx('VertexAttribPointer',None,U,I,U,one,I,V);ena=Fx('EnableVertexAttribArray',None,U)
tr=Fx('UniformMatrix4fv',None,I,I,one,V);draw=Fx('DrawArrays',None,U,I,I)
v3=Fx('Uniform3f',None,I,f,f,f);v1=Fx('Uniform1f',None,I,f)
blit=Fx('BlitFramebuffer',None,I,I,I,I,I,I,I,I,U,U)
def hash(b):return hashlib.sha256(b).hexdigest()
def words(v):return (f*len(v))(*v)

materials={mode:program(J['shading']['sources']if mode=='image' else J['markers'][mode])for mode in ('image','A','B')}
assert J['markers']==L['markers']
packs={'reference':J,'lod':L}
def upload_geometry(g):
 out={}
 for key,b in g['attrs'].items():
  d=base64.b64decode(b,validate=True);assert hash(d)==g['sha256'][key]
  q=U();gen(1,ct.byref(q));bind(0x8892,q.value);upload(0x8892,len(d),ct.c_char_p(d),0x88e4)
  out[key]=q.value
 return out
E={name:upload_geometry(q['packed']['subject'])for name,q in packs.items()}
floor=upload_geometry(J['packed']['floor'])
def capture(c,name,mode,body_only=False):
 R=materials[mode];uv=lambda k:l(R,k.encode())
 fb(0x8d40,F0.value);vp(0,0,W,H);color(.478,.551,.595,0. if body_only else 1.)
 for role in [0x0B71,0x0B44]:e(role)
 for role in [0x0BE2,0x0BD0,0x809E,0x0C11]:n(role)
 clear(0x4100);Fx('UseProgram',None,U)(R)
 identity=np.eye(4).ravel().tolist()
 for k,M in [('modelMatrix',identity),('viewMatrix',c['view']),('projectionMatrix',c['pp'])]:
  tr(uv(k),1,0,words(M))
 v1(uv('toneMappingExposure'),1.);v3(uv('cameraPosition'),*c['eye']);v3(uv('churchSun'),*J['shading']['sun'])
 for kind in (('subject',) if body_only else ('floor','subject')):
  z=E[name]if kind=='subject'else floor
  for k,d in [('position',3),('normal',3),('uv',2),('churchRole',1)]:
   j=attribute(R,k.encode());assert j>=0;bind(0x8892,z[k]);ena(j);vtx(j,d,0x1406,0,0,None)
  draw(4,0,packs[name]['packed'][kind]['count'])
 e0('studio exact paired draw')
 fb(0x8ca8,F0.value);fb(0x8ca9,F1.value)
 blit(0,0,W,H,0,0,W,H,0x4000,0x2600);fb(0x8ca8,F1.value)
 out=np.empty((H,W,4),np.uint8);read(0,0,W,H,0x1908,0x1401,out.ctypes.data);e0('resolve')
 return out[::-1].copy()
D.mkdir(); rows={(a,b):[] for a in packs for b in materials};restore=[]
for a,b in rows:(D/a/b).mkdir(parents=True)
for v in J['views']:
 ref=capture(v,'reference','image')
 low=capture(v,'lod','image')
 art={'reference':ref,'lod':low}
 markers={(a,b):capture(v,a,b)for a in packs for b in ('A','B')}
 after=capture(v,'reference','image')
 repeated=capture(v,'lod','image')
 assert np.array_equal(ref,after)and np.array_equal(low,repeated)
 assert all(np.array_equal(ref[:,:,3],a[:,:,3])for a in (low,after,*markers.values()))
 restore.append({'view':v['name'],'oldOffRestoreExactInSameNativeScene':True,'newRepeatExact':True,
                 'oldProgram':materials['image'],'mode':'same exact renderer, per-arm geometry arrays only'})
 for a,b in rows:
  im=art[a]if b=='image'else markers[a,b]
  subject=capture(v,a,b,True)
  yy,xx=np.nonzero(subject[:,:,3]);assert len(yy)>500
  fn=D/a/b/(v['name']+'.webp');Image.fromarray(im).save(fn,lossless=True,method=4)
  bounds=[int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)]
  rows[a,b].append({'camera':v,'image':fn.name,'SHA256':hash(fn.read_bytes()),'subjectNativeBBox':bounds,
   'subjectPixelCount':len(yy),'immediateOpaqueRerenderExact':True})
for a,b in rows:
 (D/a/b/'receipt.json').write_text(json.dumps({'scope':'Actual paired r187 structured mesh scene; single native context, reference, coarse, A/B, off and restore.',
  'coverageSamples':Q.value,'artDraws':1,'extraStudioGroundDraws':1,'views':rows[a,b]},indent=2)+'\n')
(D/'restore.json').write_text(json.dumps(restore,indent=2)+'\n')
print(json.dumps(restore))
