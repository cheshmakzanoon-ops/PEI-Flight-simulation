"""Literal RGB32 direction+exact lobe lane in an immutable sampled-only float texture. No WebGL or candidate imaging."""
from pathlib import Path
import json,hashlib,sys,ast,importlib.util,struct,math
import numpy as np
D=Path(__file__).resolve().parent;src=D.parent;repo=Path(sys.argv[1]);origin=Path(sys.argv[2]);h=lambda x:hashlib.sha256(x).hexdigest();js=lambda p:json.loads(p.read_bytes());assert h((D/'PRELOCK.sha256').read_bytes())=='b0edf3f2c1c192ef90db91929baf4ca7037441ce0872a4873aeb00f935cb0741';q=js(src/'INPUTS.json');old=js(src/'SOURCE-AND-OLD-FOLIAGE.json');geo=js(origin/'CANONICAL-SOURCE-RESULT.json');assert h((src/'SOURCE-AND-OLD-FOLIAGE.json').read_bytes())=='cba87a0db5490dea513ea90488e87c772b5c635208e2e61be21be0e0afe701d2'
for l in (D/'PRELOCK.sha256').read_text().splitlines():
 dig,n=l.split(None,1);assert h((D/n).read_bytes())==dig
pg=repo/'tools/art/build_canopy.py';assert h(pg.read_bytes())==q['source']['tools/art/build_canopy.py'];spec=importlib.util.spec_from_file_location('author',pg);M=importlib.util.module_from_spec(spec);spec.loader.exec_module(M);fn=next(f for f in ast.parse(pg.read_text()).body if isinstance(f,ast.FunctionDef)and f.name=='tree');sites=0
class Probe(ast.NodeTransformer):
 def visit_Expr(self,e):
  global sites
  if isinstance(e.value,ast.Call)and isinstance(e.value.func,ast.Attribute)and isinstance(e.value.func.value,ast.Name)and e.value.func.value.id=='fol'and e.value.func.attr=='append':
   sites+=1;return [e,ast.copy_location(ast.parse('audit((x,y,z),(cx,cy,cz,rx,ry))').body[0],e)]
  return self.generic_visit(e)
F=ast.fix_missing_locations(ast.Module(body=[Probe().visit(fn)],type_ignores=[]));assert sites==1;env=dict(M.tree.__globals__);env['audit']=lambda n,l:observed.append((n,l));exec(compile(F,'<original side-channel>','exec'),env)
width,height=256,271;tex=np.zeros((height,width,4),dtype='<f4');pos=0;families=[];counts=[];offs=[];decl=[]
for i,(seed,needles)in enumerate(q['families']):
 observed=[];wood,leaves=env['tree'](seed,needles);ref=old['sourceFamilies'][i];n=np.array([z[0] for z in observed],dtype='f8');f=np.array([(*p,r)for p,r,rgb in leaves],dtype='<f4');rgb=np.array([rgb for p,r,rgb in leaves],np.uint8);w=np.array([(*a,*b,r)for a,b,r in wood],dtype='<f4');assert h(f.tobytes())==ref['actualF32XYZRadius']and h(rgb.tobytes())==ref['actualOriginalColors']and h(w.tobytes())==geo['families'][i]['woodFlatF32']and h(n.astype('<f4').tobytes())==ref['sourceNormalF32']
 slots={};tags=np.array([slots.setdefault(z[1],len(slots)+1)for z in observed],dtype='<u2');assert len(tags)==len(n)and len(slots)==ref['lobeCount'];v=np.c_[n.astype('<f4'),tags.astype('<f4')].astype('<f4');tex.reshape(-1,4)[pos:pos+len(v)]=v;offs.append(pos);counts.append(len(v));pos+=len(v);families.append((n,tags));decl.append(dict(id=i,lobes=len(slots),leafCount=len(v),localSourceF32=ref['sourceNormalF32'],materialNoChange=ref['actualOriginalColors'],literalLobeID_U16=h(tags.tobytes()),sourceTexelByFamily=h(v.tobytes())))
assert offs==[0,8190,16380,42764]and counts==[8190,8190,26384,26384]and pos==69148 and np.all(tex.reshape(-1,4)[pos:]==0)
def unit(q):return q/np.linalg.norm(q,axis=-1,keepdims=True)
def norm32(a):
 a=a.astype('<f4');s=a[:,0]*a[:,0]+a[:,1]*a[:,1];s=s+a[:,2]*a[:,2];return a / np.sqrt(s)[:,None]
sun=unit(np.array([-.60,.74,-.31]));f32sun=sun.astype('<f4');results=[]
for group,baseline in zip(q['roots'],geo['registeredApertures']):
 rows=[]
 for s,o in zip(group,baseline['members']):
  f=s['shapeFamily'];slot=s['id']-1;co,si=struct.unpack('<2f',struct.pack('<2I',*o['spinWords']));gen=1 if len(group)==6 else 2;index=np.arange(1,counts[f]+1,dtype=np.uint32);data=np.uint32(0x80000000 | (slot<<27) | (f<<25) | (gen<<16))|index
  # Uniform bytes are observed as uint32, never JS bit-signed in floating color storage.
  assert np.all((data>>31)==1)and np.all(((data>>30)&1)==0)and np.all(((data>>27)&7)==slot)and np.all(((data>>25)&3)==f)and np.all(((data>>16)&511)==gen);ii=(data&65535).astype(np.int64)+offs[f]-1;x=ii&255;y=ii>>8;logged=tex[y,x];n,tags=families[f];assert np.array_equal(logged[:,:3].copy().view('<u4'),n.astype('<f4').view('<u4'))and np.array_equal(logged[:,3],tags)
  a=n/[s['W'],s['H'],s['W']];truth=unit(np.stack((co*a[:,0]-si*a[:,2],a[:,1],si*a[:,0]+co*a[:,2]),1));v=logged[:,:3].astype('<f4')/np.array([s['W'],s['H'],s['W']],dtype='<f4');decoded=norm32(np.stack((np.float32(co)*v[:,0]-np.float32(si)*v[:,2],v[:,1],np.float32(si)*v[:,0]+np.float32(co)*v[:,2]),1)).astype(float);angle=np.degrees(np.arctan2(np.linalg.norm(np.cross(truth,decoded),axis=1),(truth*decoded).sum(1)));v=decoded.astype('<f4');ds=v[:,0]*f32sun[0]+v[:,1]*f32sun[1];ds=ds+v[:,2]*f32sun[2];d=np.abs(ds.astype(float)-truth@sun);ma=float(angle.max());md=float(d.max());rows.append({'id':s['id'],'family':f,'everySourceAndLobeBitExact':True,'tested':len(n),'maxSunCosineError':md,'maxWorldAngleDegrees':ma,'pass':ma<=.008 and md<=.00003})
 results.append(rows)
def response(d):
 t=np.clip((d.astype('f4')+np.float32(.27))/np.float32(1.09),np.float32(0),np.float32(1));return np.float32(.930)+np.float32(.154)*t*t*(np.float32(3)-np.float32(2)*t)
dot=np.linspace(-1,1,2001,dtype='f4');oldR=response(dot);neutral=np.where(dot==dot,oldR,response(dot));assert np.array_equal(oldR.view('u4'),neutral.view('u4'))and np.array_equal(np.where(np.zeros(len(dot),bool),response(-dot),oldR).view('u4'),oldR.view('u4'));assert np.all(np.sign((response(dot)-response(-dot))[np.abs(dot)>.4])==np.sign(dot[np.abs(dot)>.4]))
(D/'literal-directions.rgba32f').write_bytes(tex.tobytes());ok=all(r['pass']for a in results for r in a);res={'scope':'Pure CPU typed lease/representation only, no actual GL allocation, new game optics or memory/performance benchmark. Prior oct16 refused. Canonical source normal is a synthetic lobe direction, not a leaf blade measurement.','prelock':h((D/'PRELOCK.sha256').read_bytes()),'originalFoliageSource':h((src/'SOURCE-AND-OLD-FOLIAGE.json').read_bytes()),'format':'RGBA32F read-only DataTexture (xyz original radial, a exact lobe ID), nearest texelFetch; R32UI separate chart integer ID only','size':[width,height],'valid':pos,'paddedEntries':width*height-pos,'bytes':tex.nbytes,'tableSHA256':h(tex.tobytes()),'families':decl,'realRoots':results,'zeroNeutralWrongOrUnqualified':True,'oppositeSunNonRenderedAnalyticSanity':True,'pass':ok}
(D/'PRECISION-RESULT.json').write_text(json.dumps(res,indent=2,allow_nan=False)+'\n');print('literal CPU',ok,'size',tex.nbytes,'cosError',max(r['maxSunCosineError']for a in results for r in a),'angleDeg',max(r['maxWorldAngleDegrees']for a in results for r in a),'hash',res['tableSHA256'])
