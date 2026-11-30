"""Offline half-resolution derivative of one exact original Three.js GLB, not native."""
from hashlib import sha256
from pathlib import Path
from PIL import Image
import io,json,math,struct,sys
import numpy as np
SOURCE='464af9f68b2cdce5e14c3839acd0a287954d1281446f1767f3f3c9e3bc44eca3'
TYPES=('srgb','linear-packed','unit-normal','srgb','linear-packed','unit-normal')
H=lambda v:sha256(v).hexdigest()
srgb_in=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
srgb_out=lambda x:np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def bytesRGB(v):
 return np.floor(np.clip(v,0,1)*255.+.5).astype('u1')
def parse(b):
 assert b[:4]==b'glTF'
 _,version,total=struct.unpack_from('<4sII',b);assert version==2 and total==len(b)
 n,c=struct.unpack_from('<II',b,12);assert c==0x4e4f534a and n%4==0
 a=20+n;k,i=struct.unpack_from('<II',b,a);assert i==0x004e4942 and a+8+k==total and k%4==0
 j=json.loads(b[20:a]);d=b[a+8:]
 assert len(j['buffers'])==1 and 'uri' not in j['buffers'][0] and 0<=len(d)-j['buffers'][0]['byteLength']<=3
 prior=0
 for v in j['bufferViews']:
  assert v['buffer']==0 and v['byteOffset']%4==0 and v['byteOffset']>=prior and v['byteLength']>0
  prior=v['byteOffset']+v['byteLength'];assert prior<=len(d)
 return j,d
def buffer(j,b,n):
 v=j['bufferViews'][n];return b[v['byteOffset']:v['byteOffset']+v['byteLength']]
def image(raw):
 assert raw[:8]==bytes([137,80,78,71,13,10,26,10])
 w,h,depth,kind,method,filt,interlace=struct.unpack_from('>IIBBBBB',raw,16)
 assert (depth,kind,method,filt,interlace)==(8,2,0,0,0)
 with Image.open(io.BytesIO(raw))as f:
  assert f.mode=='RGB' and f.size==(w,h) and not f.info
  o=np.asarray(f).copy()
 return o
def png(a):
 q=io.BytesIO();Image.fromarray(a,mode='RGB').save(q,format='PNG',compress_level=9,optimize=False)
 r=q.getvalue();assert np.array_equal(image(r),a);return r
def blocks(a):
 h,w,c=a.shape;assert h%2==0 and w%2==0 and c==3
 return a.reshape(h//2,2,w//2,2,c)
def down(x,role):
 Q=blocks(x.astype('f8')/255);valid=np.any(Q!=0,axis=-1);n=valid.sum(axis=(1,3))
 edge=int(((n>0)&(n<4)).sum());zero=int((n==0).sum())
 add={}
 if role=='srgb':
  v=srgb_in(Q).mean(axis=(1,3));y=bytesRGB(srgb_out(v))
  add={'requantizeLinearMaxError':float(np.max(np.abs(srgb_in(y.astype('f8')/255)-v)))}
 elif role=='linear-packed':
  v=Q.mean(axis=(1,3));y=bytesRGB(v)
  add={'requantizeNativeLinear8MaxErrorCodes':float(np.max(np.abs(y.astype('f8')-255*v))),
   'metallicChannelAllZero':bool((x[:,:,2]==0).all() and (y[:,:,2]==0).all())}
 else:
  V=2*Q-1;length=np.linalg.norm(V,axis=-1)
  assert (np.abs(length[valid]-1)<.008).all(),np.max(np.abs(length[valid]-1))
  # First-level true vector average, normalized once. Never synthesize a
  # normal for deliberate blank padding; the only mixed blocks are certified
  # disjoint from every rendered atlas linear-support neighbourhood.
  mean=(V*valid[...,None]).sum(axis=(1,3));norms=np.linalg.norm(mean,axis=-1)
  live=n>0;assert (norms[live]>.94*n[live]).all()
  ideal=np.zeros_like(mean);ideal[live]=mean[live]/norms[live,None];y=bytesRGB((ideal+1)*.5);y[~live]=0
  U=y[live].astype('f8')*(2/255)-1
  N=np.linalg.norm(U,axis=-1)
  angle=np.degrees(np.arccos(np.clip(np.sum(U/N[...,None]*ideal[live],axis=-1),-1,1)))
  add={'newUnitNormalMagnitudeMaxError':float(np.max(abs(N-1))),
   'normalQuantizationAngularMaxDegrees':float(angle.max()),'normalQuantizationAngularP99Degrees':float(np.percentile(angle,99))}
 return y,{**add,'allPadding2x2Blocks':zero,'mixedPadding2x2Blocks':edge},n
def mip(w,h):
 n=0;s=[]
 while True:
  s.append([w,h]);n+=4*w*h
  if (w,h)==(1,1):return n,s
  w,h=max(w//2,1),max(h//2,1)
def pack(j,body):
 def chunk(b,kind,p):
  a=(-len(b))%4;b=b+bytes([p])*a
  return struct.pack('<II',len(b),kind)+b
 a=chunk(json.dumps(j,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode(),0x4e4f534a,32)
 d=chunk(body,0x004e4942,0)
 return struct.pack('<4sII',b'glTF',2,12+len(a)+len(d))+a+d
def UV(j,b,k):
 a=j['accessors'][k];assert a['type']=='VEC2' and a['componentType']==5126 and a['count']%3==0 and not a.get('byteOffset') and not a.get('normalized')
 v=buffer(j,b,a['bufferView']);u=np.frombuffer(v,'<f4')
 assert len(u)==a['count']*2 and np.isfinite(u).all()
 return u.astype('f8').reshape(-1,3,2)
def reserve(uv,good):
 h,w=good.shape
 # A whole triangle lies inside its UV box. Include all bilinear neighbours
 # (centres at .5) and another integer radius beyond it. Width NPOT clamp
 # replicates source borders without introducing new samples.
 k0=np.floor(uv.min(1)*[w,h]-.5).astype(int)
 k1=np.floor(uv.max(1)*[w,h]-.5).astype(int)+1
 c=np.pad((~good).astype('i8'),[(1,0),(1,0)]).cumsum(0).cumsum(1)
 def count(radius):
  lo=np.clip(k0-radius,[0,0],[w-1,h-1]);hi=np.clip(k1+radius,[0,0],[w-1,h-1])+1
  if np.any(np.any(lo>=hi,axis=1)):raise RuntimeError('wrong active chart bounds')
  x,y=lo.T;u,v=hi.T
  return c[v,u]-c[y,u]-c[v,x]+c[y,x]
 n=0
 for i in range(17):
  if np.any(count(i)>0):break
  n=i
 assert (count(0)==0).all()
 return n
def run(p,out,receipt):
 A=p.read_bytes();assert H(A)==SOURCE, 'not the exact frozen whole-studio asset'
 j,b=parse(A);t=j['textures'];tex=j['images'];m=j['materials'];assert len(tex)==len(t)==6 and len(m)==13
 assert j['samplers']==[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]
 assert t==[{'sampler':0,'source':i}for i in range(6)]
 assert 'extensions'not in j and 'extensionsUsed'not in j
 expected=[]
 for i in range(2):
  n=i*3;v=m[i];P=v['pbrMetallicRoughness']
  assert P['baseColorTexture']=={'index':n} and P['metallicRoughnessTexture']=={'index':n+1}
  assert v['normalTexture']=={'index':n+2,'scale':.85} and v['occlusionTexture']=={'index':n+1,'strength':.53}
  expected.extend([n,n+1,n+2])
 assert expected==list(range(6))
 assert len(j['meshes'])==1 and len(j['meshes'][0]['primitives'])==13
 prim=j['meshes'][0]['primitives'];assert [p['material']for p in prim]==list(range(13))
 assert sum(j['accessors'][p['attributes']['POSITION']]['count']//3 for p in prim)==5236
 assert all(p['mode']==4 and 'indices'not in p and set(p['attributes'])=={'POSITION','NORMAL','TEXCOORD_0','COLOR_0'}for p in prim)
 I=[a['bufferView']for a in tex];assert I==[0,1,2,7,8,9]
 stages=[];sub={};originAlloc=0;newAlloc=0
 for i,x in enumerate(tex):
  assert x['mimeType']=='image/png' and 'uri'not in x
  k=x['bufferView'];im=buffer(j,b,k);v=image(im)
  assert v.shape==((1188,1536,3)if i<3 else (498,770,3))
  outV,state,n=down(v,TYPES[i]);outPNG=png(outV);sub[k]=outPNG
  assert outV.shape==(v.shape[0]//2,v.shape[1]//2,3)
  refW,refH=v.shape[1],v.shape[0];nextW,nextH=outV.shape[1],outV.shape[0]
  a,levels=mip(refW,refH);l,otherLevels=mip(nextW,nextH)
  assert levels[1:]==otherLevels
  originAlloc+=a;newAlloc+=l
  stage={'role':TYPES[i],'texture':i,'bufferView':k,'source':[refW,refH],'lod1':[nextW,nextH],
   'sourcePNG':H(im),'sourceDecodedRGB':H(v.tobytes()),'lodPNG':H(outPNG),'lodDecodedRGB':H(outV.tobytes()),
   'mipCountOriginal':len(levels),'mipCountNew':len(otherLevels),'oldMipRGBA8Bytes':a,'newMipRGBA8Bytes':l,**state}
  if TYPES[i]=='unit-normal':
   uv=UV(j,b,prim[i//3]['attributes']['TEXCOORD_0']);R=reserve(uv,n==4)
   assert R>=4 if i==2 else R>=16
   stage['wholeActiveUVBoxSafeExtraTexelsPastBilinearFootprintLOD1AtLeast']=R
   stage['activeUVFaceCount']=len(uv)
  stages.append(stage)
 assert newAlloc<9_000_000 and (originAlloc-newAlloc)/originAlloc>.749
 JJ=json.loads(json.dumps(j));body=bytearray()
 for i,a in enumerate(JJ['bufferViews']):
  v=sub.get(i) if i in sub else buffer(j,b,i)
  assert v is not None;body.extend(b'\0'*((-len(body))%4))
  a['byteOffset']=len(body);a['byteLength']=len(v);body.extend(v)
 JJ['buffers'][0]['byteLength']=len(body)
 B=pack(JJ,body);nj,nb=parse(B);assert nj==JJ
 nonTexture=[i for i in range(len(j['bufferViews']))if i not in I];assert len(nonTexture)==52
 assert all(buffer(j,b,i)==buffer(nj,nb,i)for i in nonTexture)
 assert all(j[x]==nj[x] for x in j if x not in ('buffers','bufferViews'))
 assert all(set(a)==set(nj['bufferViews'][i])and all(v==nj['bufferViews'][i][k]for k,v in a.items()if k not in ('byteOffset','byteLength'))for i,a in enumerate(j['bufferViews']))
 assert len(B)<len(A)
 with out.open('xb')as f:f.write(B)
 stamp={'scope':'Texture-only derivative of the signed detached whole /236 studio GLB. No projection fit/placement, hardware/mip measurement, scene or appearance claim.',
  'originalSHA256':H(A),'flightLOD1SHA256':H(B),'originalBytes':len(A),'flightLOD1Bytes':len(B),
  'nonImageBufferViewsExact':len(nonTexture),'nonImageOrderedBytesSHA256':H(b''.join(buffer(j,b,i)for i in nonTexture)),
  'same13OpaqueMaterialsNodesPrimitiveAndAccessors':True,'triangles':5236,'primitiveCount':len(prim),
  'memoryEstimate':{'assumption':'Six unique complete uncompressed RGBA8 sRGB-or-linear texture mip chains (one upload per unique entry, shared ORM); no driver alignment/caches.',
   'oldBytes':originAlloc,'newBytes':newAlloc,'reductionPercent':(1-newAlloc/originAlloc)*100,'nativeMeasured':False},
  'pngCases':stages,'Pillow':Image.__version__,'NumPy':np.__version__}
 with receipt.open('x')as q:json.dump(stamp,q,indent=2);q.write('\n')
 print(json.dumps({k:stamp[k]for k in ('originalSHA256','flightLOD1SHA256','originalBytes','flightLOD1Bytes','memoryEstimate')}))
if __name__=='__main__':run(*map(Path,sys.argv[1:]))
