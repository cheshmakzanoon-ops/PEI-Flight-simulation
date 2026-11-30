"""CPU shaderc. Never authorizes a WebGL link, scene or graphics run."""
import hashlib,ctypes as c,subprocess,json,re
from pathlib import Path
D=Path(__file__).resolve().parent
lib=Path('/lib/x86_64-linux-gnu/libshaderc.so.1'); L=c.CDLL(str(lib))
hash=lambda b:hashlib.sha256(b).hexdigest()
j=json.loads(subprocess.check_output(['node','--experimental-transform-types','--no-warnings','assemble.mjs'],cwd=D))
p,z,i,t=c.c_void_p,c.c_char_p,c.c_int,c.c_size_t
def bind(name,ret,args):
 f=getattr(L,'shaderc_'+name);f.argtypes=args;f.restype=ret;return f
init=bind('compiler_initialize',p,[]);oc=bind('compile_options_initialize',p,[])
opts=oc();compiler=init();assert opts and compiler
compiled=bind('compile_into_spv',p,[p,z,t,i,z,z,p]);st=bind('result_get_compilation_status',i,[p]);info=bind('result_get_error_message',z,[p])
relic=bind('result_release',None,[p])
bind('compile_options_set_target_env',None,[p,i,c.c_uint])(opts,1,450)
bind('compile_options_set_auto_bind_uniforms',None,[p,c.c_bool])(opts,True)
bind('compile_options_set_auto_map_locations',None,[p,c.c_bool])(opts,True)
versions=[]
for kind in (0,1):
 for label in ('old','detached','reserved-canary') if kind else ('old','detached'):
  stem=('V','F')[kind];k='old'+stem if label=='old' else stem
  s=j[k]
  # CPU tool emits SPIR-V and cannot accept ES300. Compatibility adjustments in both variants only.
  # average() in actual Three is an ES300-legal local name, later reserved in ES310.
  assert s.startswith('#version 300 es')
  q=s.replace('#version 300 es','#version 310 es',1)
  q=re.sub(r'\baverage\b','bwyThreeStockMean',q)
  if label=='reserved-canary':
   assert q.count('float pw)')==1; q=q.replace('float pw)','float patch)')
  b=q.encode()
  r=compiled(compiler,b,len(b),kind,b'broadway-terminal-authored.glsl',b'main',opts)
  assert r
  result=st(r);msg=info(r).decode().strip().splitlines();relic(r)
  versions.append({'stage':['vertex','fragment'][kind], 'arm':label,'compatibilitySHA256':hash(b),'status':result,'diagnostics':msg})
for o in versions:
 if o['arm']=='reserved-canary':
  assert o['status']==2 and any('patch' in s for s in o['diagnostics']),o
 else: assert o['status']==0,o
bind('compile_options_release',None,[p])(opts)
bind('compiler_release',None,[p])(compiler)
print(json.dumps({'scope':'CPU GLSL grammar and SPIR-V only. Both inputs use the same offline FrontSide/vertex-color r187 template reconstructed from historical expanded stages, plus mirrored ES310 compatibility transforms. No terminal native program here.',
 'libSHA256':hash(lib.read_bytes()),'sources':j['hashes'],'checks':versions,'renderer':False},indent=2))
