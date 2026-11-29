"""Run the *installed* four-band GLSL on a local floating-point WebGL2 target.
Compare every output with an independent analytic rectangle integral and measure small phase sweeps.
"""
import argparse,base64,hashlib,json,math,os,shutil
from pathlib import Path
import numpy as np
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser();parser.add_argument('filter',type=Path);parser.add_argument('--out',type=Path);a=parser.parse_args()
if not __debug__:raise RuntimeError('Do not use Python -O for this verifier.')
f=json.loads(a.filter.read_text());assert f['cache']=='pei-bridge-asphalt-v1:continuous-paint-v1'
W,H=128,32
grads=[(.008,0),(.026,.005),(.059,.07),(.095,.25),(.157,0),(.23,-.067),(.23,.31),(.54,0),(.74,.004),(.025,1.5),(-1.85,.45),(.32,2.41),(3.10,-.11)]
cases=[]
# A sparse and a steep projected transverse footprint, in both signs; sample several
# physically distinct center/edge heights rather than taking all empty deck.
for ax,ay in grads:
 for region in (-3.75,-.11,0,.11,3.75):cases.append([ax,ay,region-ax*W/2-ay*H/2])
for ax in (.26,.55,1.43):
 for phase in range(16):cases.append([ax,0,-ax*W/2+ax*phase/16])
script="""({f,w,h,cases})=>{
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const g=canvas.getContext('webgl2',{antialias:false});
 if(!g||!g.getExtension('EXT_color_buffer_float'))throw Error('Requires a float WebGL2 target');
 const get=(kind,code)=>{let s=g.createShader(kind);g.shaderSource(s,code);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s;};
 let p=g.createProgram();g.attachShader(p,get(g.VERTEX_SHADER,'#version 300 es\\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}'));
 g.attachShader(p,get(g.FRAGMENT_SHADER,'#version 300 es\\nprecision highp float;uniform vec3 grad;out vec4 frag;\\n'+f.helpers+'\\nvoid main(){vec2 deckMetric=vec2(0.,grad.z+dot(gl_FragCoord.xy,grad.xy));'+f.actualMask+' frag=vec4(bridgePaintY,bridgePaintW,0.,1.);}'));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
 const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,w,h,0,g.RGBA,g.FLOAT,null);
 const fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Incomplete GPU target');
 g.viewport(0,0,w,h);g.useProgram(p);const u=g.getUniformLocation(p,'grad'),answer=[];const all=new Float32Array(w*h*4),tight=new Float32Array(w*h*2);
 for(const c of cases){g.uniform3fv(u,c);g.drawArrays(g.TRIANGLES,0,3);g.readPixels(0,0,w,h,g.RGBA,g.FLOAT,all);for(let k=0;k<w*h;k++){tight[k*2]=all[k*4];tight[k*2+1]=all[k*4+1];}
 let str='';for(const b of new Uint8Array(tight.buffer))str+=String.fromCharCode(b);answer.push(btoa(str));}
 if(g.getError()!==g.NO_ERROR)throw Error('GL error');return answer;
}"""
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('PEI_CHROME')or shutil.which('chromium')or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']);page=browser.new_page();result=page.evaluate(script,dict(f=f,w=W,h=H,cases=cases));browser.close()
y,x=np.mgrid[0:H,0:W];x=x+.5;y=y+.5
def integral(d,A,B):
 # Integrate the length of the allowed y-interval over x. The surviving ramp on
 # [l,r] is linear, so the trapezoid is exact; no GPU piecewise CDF is reused.
 if B==0:return np.clip(d/A+.5,0,1)
 l=np.maximum(-A*.5,d-B*.5);r=np.minimum(A*.5,d+B*.5)
 left=np.clip(d-B*.5+A*.5,0,A)
 ramp=np.maximum(0,r-l)*(d+B*.5-(r+l)*.5)/B
 return (left+ramp)/A
def band(m,c,w,A,B):return integral(c+w*.5-m,A,B)-integral(c-w*.5-m,A,B)
errors=[];mass={};nonempty=0
for i,(res,(ax,ay,off))in enumerate(zip(result,cases)):
 gpu=np.frombuffer(base64.b64decode(res),dtype='<f4').reshape(H,W,2)
 assert np.isfinite(gpu).all() and gpu.min()>=-1e-6 and gpu.max()<=1.000001
 A,B=sorted([abs(ax),abs(ay)],reverse=True);z=off+ax*x+ay*y
 expect=np.stack([band(z,-.11,.13,A,B)+band(z,.11,.13,A,B),band(z,-3.75,.14,A,B)+band(z,3.75,.14,A,B)],2)
 errors.extend(np.abs(gpu-expect).ravel());nonempty+=int((expect.max(2)>0).sum())
 if i>=len(grads)*5:
  mass.setdefault(str(ax),[]).append(gpu[H//2].astype('float64').sum(0)*ax)
errors=np.array(errors);by={}
for k,v in mass.items():
 m=np.array(v);target=np.array([.26,.28]);maxerr=float(np.abs(m-target).max());assert maxerr<.00006
 by[k]={'phases':len(m),'maxIntegratedWidthErrorM':maxerr,'maxPhaseVariationM':float(np.ptp(m,axis=0).max())}
z=dict(case='confederation-deck-paint-subpixel',gpuProfile='Three r187 installed shader fragments; WebGL2 RGBA32F',nCapturedComparisons=int(len(errors)),nonemptyReferencePixels=nonempty,gradientFamilies=len(grads),phaseSweeps=by,maxAbs=float(errors.max()),p99Abs=float(np.percentile(errors,99)),filterSHA256=hashlib.sha256(a.filter.read_bytes()).hexdigest())
assert nonempty>2000 and z['maxAbs']<.001 and z['p99Abs']<.00005
if a.out:a.out.write_text(json.dumps(z,indent=2)+'\n')
print(json.dumps(z,indent=1))
