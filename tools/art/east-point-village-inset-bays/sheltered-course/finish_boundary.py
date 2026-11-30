"""Detached studio source gate: exact geometry, untouched original roof/peers."""
import argparse,hashlib,json,math,struct
from pathlib import Path

B='13482211c9d56637b438b6f37e3323ccc261fddb2acd6f65fbd9f23e39f6cfcd'
C={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}
E={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def need(x,s):
 if not x:raise ValueError(s)
def sha(b):return hashlib.sha256(b).hexdigest()

class GLB:
 def __init__(self,path):
  self.body=path.read_bytes()
  magic,v,total,n,kind=struct.unpack_from('<5I',self.body);end=20+n
  need((magic,v,total,kind)==(0x46546c67,2,len(self.body),0x4e4f534a),'expected exact version-2 binary glTF')
  self.js=json.loads(self.body[20:end]);d,q=struct.unpack_from('<II',self.body,end)
  self.bin=self.body[end+8:]
  need(len(self.bin)==d and q==0x004e4942,'binary length/chunk mismatch')
  need(len(self.js.get('buffers',[]))==1 and 'uri'not in self.js['buffers'][0]and
       not(self.js.keys()&{'animations','skins','cameras','extensionsRequired'}),'unsupported added art payload')
  need(all('uri'not in x and x.get('mimeType')in ('image/png','image/jpeg','image/webp') and
           'bufferView'in x for x in self.js.get('images',[])),'only local embedded texture data')
  need(len(self.js.get('meshes',[]))==2 and all(len(x.get('primitives',[]))==1 for x in self.js['meshes']),'expected two exact opaque primitive roles')
  self.p=[x['primitives'][0]for x in self.js['meshes']]
 def view(self,i):
  b=self.js['bufferViews'][i];co=b.get('byteOffset',0);end=co+b['byteLength']
  need(b.get('buffer',0)==0 and 0<=co<=end<=len(self.bin),'unsafe glTF buffer view bounds')
  return self.bin[co:end],b
 def array(self,i):
  a=self.js['accessors'][i]
  need('sparse'not in a and a['componentType']in C and a['type']in E,'unsupported typed GLB arrays')
  raw,v=self.view(a['bufferView']);n=a['count'];step=C[a['componentType']]*E[a['type']]
  ptr=a.get('byteOffset',0);stride=v.get('byteStride',step)
  need(type(n)is int and 0<n<=100000 and 0<=ptr and stride>=step and ptr+(n-1)*stride+step<=len(raw),'out-of-bounds atlas lane')
  lit=b''.join(raw[j:j+step]for j in range(ptr,ptr+n*stride,stride))
  if a['componentType']==5126:
   need(all(math.isfinite(v[0])for v in struct.iter_unpack('<f',lit)),'nonphysical floating-point lane')
  return (a['componentType'],a['type'],n,bool(a.get('normalized',False)),lit)
 def mat(self,i):return self.js['materials'][self.p[i]['material']]
 def topology(self,i):
  p=self.p[i]
  need(p.get('mode',4)==4 and 'indices'not in p and 'targets'not in p,'new indexed, morph or non-triangle role')
  return p['attributes']
 def lane(self,role,key):
  p=self.topology(role)
  return self.array(p[key])if key in p else None

def compare(old:GLB,new:GLB):
 need(sha(old.body)==B,'wrong exact Q801 baseline')
 for layout in ('nodes','scene','scenes'):
  need(new.js.get(layout)==old.js.get(layout),'model node/transform/scene changed')
 for role,n in ((0,30),(1,660)):
  a,b=old.topology(role),new.topology(role)
  needed={'POSITION','NORMAL'}
  need(needed<=a.keys() and needed<=b.keys(),'missing original geometric lane')
  for axis in sorted(needed):
   q=old.lane(role,axis);r=new.lane(role,axis)
   need(q==r and q[:4]==(5126,'VEC3',n,False),'nonidentical signed typed geometry '+str(role)+' '+axis)
  mat=new.mat(role)
  need(mat.get('alphaMode','OPAQUE')=='OPAQUE'and mat.get('doubleSided',False) is False and
   mat.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[3]==1 and
   not(mat.get('extensions',{}).keys()&{'KHR_materials_transmission','KHR_materials_volume'}),
   'unexpected transparency, two-sided overlay or physical volume')
 untouched=old.topology(0)
 need(new.topology(0).keys()==untouched.keys() and old.mat(0)==new.mat(0) and
      all(old.lane(0,k)==new.lane(0,k)for k in untouched),'altered protected roof/stock material or packed UV lanes')
 return dict(scope='Exact detached East Point geometry/roof only. No native repeat, texture right or current facade approval.',
        oldSHA=sha(old.body),candidateSHA=sha(new.body),
        preservedOldTriangles=10,unchangedAuthoredTriangles=220,
        bothPrimitiveWorldNodesExact=True,TypedPositionNormalExact=True,
        protectedOriginalPrimitiveAllLanesAndMaterialExact=True,
        opaqueClosedRoles=True,embeddedImageCount=len(new.js.get('images',[])),
        artistRoleMaterialChanged=(old.mat(1)!=new.mat(1)),runtimeMade=False)

def main():
 p=argparse.ArgumentParser();p.add_argument('baseline',type=Path);p.add_argument('candidate',type=Path);a=p.parse_args()
 print(json.dumps(compare(GLB(a.baseline),GLB(a.candidate)),indent=2))
if __name__=='__main__':main()
