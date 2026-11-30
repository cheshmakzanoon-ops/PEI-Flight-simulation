"""Offline libshaderc compilation of Three's real expanded pass, no graphics."""
import hashlib,ctypes as c,subprocess,json,re
from pathlib import Path
D=Path(__file__).resolve().parent
lib=Path('/lib/x86_64-linux-gnu/libshaderc.so.1'); L=c.CDLL(str(lib))
H=lambda b:hashlib.sha256(b).hexdigest()
q=json.loads(subprocess.check_output(['node','--experimental-transform-types','--no-warnings','assemble.mjs'],cwd=D))
assert q['readOnlySourceEmissions']==4 and not q['glContext']
p,z,i,t=c.c_void_p,c.c_char_p,c.c_int,c.c_size_t
def bind(name,ret,args):
 f=getattr(L,'shaderc_'+name);f.argtypes=args;f.restype=ret;return f
init=bind('compiler_initialize',p,[]);oc=bind('compile_options_initialize',p,[])
opts=oc();compiler=init();assert opts and compiler
compiled=bind('compile_into_spv',p,[p,z,t,i,z,z,p]);st=bind('result_get_compilation_status',i,[p]);info=bind('result_get_error_message',z,[p])
release=bind('result_release',None,[p])
bind('compile_options_set_target_env',None,[p,i,c.c_uint])(opts,1,450)
bind('compile_options_set_auto_bind_uniforms',None,[p,c.c_bool])(opts,True)
bind('compile_options_set_auto_map_locations',None,[p,c.c_bool])(opts,True)
def compile(s,kind,label,original):
 assert s.startswith('#version 300 es')
 # Shared offline adaptation only. ES300 can't target SPIR-V, and the stock
 # ES300 legacy "average" function name became reserved in ES310.
 s=s.replace('#version 300 es','#version 310 es',1)
 s=re.sub(r'\baverage\b','seatR187OldAverage',s)
 b=s.encode()
 r=compiled(compiler,b,len(b),kind,b'lot-ground.glsl',b'main',opts);assert r
 out={'case':label,'stage':['vertex','fragment'][kind],'status':st(r),'notes':info(r).decode().strip().splitlines(),
   'expandedES300SHA256':original,'compatibilityES310SHA256':H(b)}
 release(r);return out
out=[]
try:
 for label,cfg in q['cases'].items():
  for i,key in enumerate(('V','F')):
   assert H(cfg[key].encode())==cfg['hashes'][key]
   z=compile(cfg[key],i,label,cfg['hashes'][key])
   assert z['status']==0,z;out.append(z)
 s=q['cases']['lot-ground optional']['F'];assert s.count('float kgFoot=')==1
 err=compile(s.replace('float kgFoot=','float patch=',1),1,'reserved-keyword negative',None)
 assert err['status']!=0 and any('patch' in e for e in err['notes']),err
finally:
 bind('compile_options_release',None,[p])(opts)
 bind('compiler_release',None,[p])(compiler)
print(json.dumps({'scope':'Full captured r187 linked-source syntax on a no-GL offline compiler; symmetric ES310/stock average() rename for compiler compatibility only. No live WebGL linkage or optics.',
 'libSHA256':H(lib.read_bytes()),'fourCases':out,'negative':err,'native':False},indent=2))
