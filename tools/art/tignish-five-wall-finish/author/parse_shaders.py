"""Offline whole old/authored source grammar, not a WebGL render or GL link."""
import ctypes as c
from ctypes.util import find_library
import hashlib,json,re,sys
from pathlib import Path
DIR=Path(__file__).resolve().parent
H=lambda p:hashlib.sha256(p).hexdigest()
l=c.CDLL(find_library('shaderc') or 'libshaderc.so.1')
V=c.c_void_p
I=c.c_int
P=c.c_char_p
Z=c.c_size_t
for n,out,ins in (
 ('compiler_initialize',V,[]),('compiler_release',None,[V]),
 ('compile_options_initialize',V,[]),('compile_options_release',None,[V]),
 ('compile_options_set_target_env',None,[V,I,c.c_uint]),
 ('compile_options_set_auto_bind_uniforms',None,[V,c.c_bool]),
 ('compile_options_set_auto_map_locations',None,[V,c.c_bool]),
 ('compile_into_spv',V,[V,P,Z,I,P,P,V]),('result_release',None,[V]),
 ('result_get_compilation_status',I,[V]),('result_get_error_message',P,[V]),
 ('result_get_length',Z,[V])):
 fn=getattr(l,'shaderc_'+n);fn.restype=out;fn.argtypes=ins
C=l.shaderc_compiler_initialize();O=l.shaderc_compile_options_initialize()
l.shaderc_compile_options_set_target_env(O,1,0) # OpenGL 4.5 core API for offline SPIR-V grammar.
l.shaderc_compile_options_set_auto_bind_uniforms(O,True)
l.shaderc_compile_options_set_auto_map_locations(O,True)
def comp(code,stage,label):
 r=l.shaderc_compile_into_spv(C,code,len(code),stage,label.encode(),b'main',O)
 assert r,label
 try:return {'status':l.shaderc_result_get_compilation_status(r),'messages':l.shaderc_result_get_error_message(r).decode().splitlines(),
  'SPIRVLength':l.shaderc_result_get_length(r)}
 finally:l.shaderc_result_release(r)
def parse():
 out=[]
 for kind,name in [('stock','inputs/old-expanded'),('candidate','compiled/pared-linked')]:
  for stage,suff in enumerate(['vert','frag']):
   path=DIR/(name+'.'+suff+'.glsl')
   b=path.read_bytes();assert b.startswith(b'#version 300 es\n')
   # This is a validation adaptation only. ES300 is below shaderc's
   # SPIR-V target grammar floor. Source used by Three stays literal ES300.
   legacy=b'float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }'
   compat=legacy.replace(b'average',b'tignishOldR187Average')
   assert b.count(legacy)==1 and b.count(b'average(')==1
   patched=b.replace(b'#version 300 es\n',b'#version 310 es\n',1).replace(legacy,compat,1)
   v=comp(patched,stage,kind+'.'+suff)
   out.append({'kind':kind,'stage':suff,'originalES300':H(b),'adaptedES310':H(patched),**v})
 bad=comp(b'#version 310 es\nprecision highp float;\nout vec4 c;\nvoid main(){float patch=0.4;c=vec4(patch);}',1,'shaderc-reserved-negative')
 assert bad['status']!=0 and any('Reserved word'in r or 'unexpected PATCH'in r for r in bad['messages'])
 need=all(x['status']==0 for x in out)
 data={'method':'offline shaderc whole old and patched expanded GLSL; ES300 advanced to 310 for SPIR-V with the identical unused stock average() compatibility rename; no current WebGL program or render',
       'allFourCompiled':need,'negativeReservedCanary':bad,'cases':out}
 print(json.dumps(data,indent=2))
 return need
try:ok=parse()
finally:l.shaderc_compile_options_release(O);l.shaderc_compiler_release(C)
sys.exit(0 if ok else 1)
