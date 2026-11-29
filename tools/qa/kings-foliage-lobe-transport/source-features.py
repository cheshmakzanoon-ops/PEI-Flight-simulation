"""Extract the *original author's* lobe direction and old pixel opportunity. No alternate frame, unfrozen pose or inferred species."""
from pathlib import Path
import ast,hashlib,importlib.util,json,math,struct,sys
import numpy as np
from scipy.ndimage import label
D=Path(__file__).resolve().parent;repo,prior,docs=map(Path,sys.argv[1:]);H=lambda v:hashlib.sha256(v).hexdigest();ph=lambda p:H(p.read_bytes());js=lambda p:json.loads(p.read_bytes());inp=js(D/'INPUTS.json');assert ph(D/'SOURCE-PRELOCK.sha256')=='ce435ac14172c9da5b415a7b5c4fc3da79d2c3a69c0a8e80c371b0e8a9dc4cc0'
for l in (D/'SOURCE-PRELOCK.sha256').read_text().splitlines():
 h,n=l.split(None,1);assert ph(D/n)==h
for n,h in inp['receivedOld'].items():assert ph(docs/n)==h
for n,h in inp['source'].items():assert ph(repo/n)==h
world=inp['fixedStdSunSource'];assert ph(repo/world['world'])==world['sha256']and world['property']in(repo/world['world']).read_text()
ref=js(prior/'CANONICAL-SOURCE-RESULT.json');assert ref['exactAllRGBA'];orig=repo/'tools/art/build_canopy.py';spec=importlib.util.spec_from_file_location('unmodified_artist',orig);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
base=ast.parse(orig.read_text());fc=next(n for n in base.body if isinstance(n,ast.FunctionDef)and n.name=='tree');count=0
class Observer(ast.NodeTransformer):
 def visit_Expr(self,node):
  global count
  if isinstance(node.value,ast.Call)and isinstance(node.value.func,ast.Attribute)and node.value.func.attr=='append'and isinstance(node.value.func.value,ast.Name)and node.value.func.value.id=='fol':
   count+=1;record=ast.parse('take((x,y,z),(cx,cy,cz),(rx,ry),radius,L,amb,light)').body[0];return[node,ast.copy_location(record,node)]
  return self.generic_visit(node)
f=Observer().visit(fc);src=ast.fix_missing_locations(ast.Module(body=[f],type_ignores=[]));assert count==1;features=[];run=dict(m.tree.__globals__);run['take']=lambda *v:features.append(v);exec(compile(src,'<old generator with one read-only observer>','exec'),run)
def norm(x):return x/np.linalg.norm(x,axis=-1,keepdims=True)
def sign(x):return np.where(x<0,-1.,1.)
def oct16(n):
 p=n[:,:2]/np.abs(n).sum(1,keepdims=True);p=np.where((n[:,2]<0)[:,None],(1-np.abs(p[:,::-1]))*sign(p),p);enc=np.round(np.clip(p,-1,1)*32767.).astype('<i2');xy=enc.astype(float)/32767.;z=1-np.abs(xy).sum(1);dec=np.c_[np.where((z<0)[:,None],(1-np.abs(xy[:,::-1]))*sign(xy),xy),z];return enc,norm(dec)
def R(d):
 s=np.clip((d+.27)/1.09,0,1);return .930+.154*(s*s)*(3.-2.*s)
def spin(n,h,w,sc):
 u=norm(n/np.array([w,h,w]));return np.stack((sc[0]*u[:,0]-sc[1]*u[:,2],u[:,1],sc[1]*u[:,0]+sc[0]*u[:,2]),axis=1)
Sun=norm(np.array([-.60,.74,-.31]));origins=ref['registeredApertures'];fs=[];cache=[];err=[]
for i,(seed,needles)in enumerate(inp['families']):
 features=[];wo,fol=run['tree'](seed,needles);p=np.array([(*v,r)for v,r,c in fol],dtype=float);color=np.array([c for v,r,c in fol],np.uint8);wood=np.array([(*a,*b,r)for a,b,r in wo],dtype='<f4');pts=p.astype('<f4');fc=ref['families'][i];assert len(features)==len(p)and H(pts.tobytes())==fc['leafXYZRadiusF32']and H(color.tobytes())==fc['leafSRGB8']and H(wood.tobytes())==fc['woodFlatF32']
 n=np.array([v[0]for v in features]);center=np.array([v[1]for v in features]);axis=np.array([v[2]for v in features]);rho=np.array([v[3]for v in features]);L=np.array([v[4]for v in features]);amb=np.array([v[5]for v in features]);light=np.array([v[6]for v in features]);assert len(p)>1000 and np.isfinite(n).all();dev=np.max(np.abs(np.linalg.norm(n,axis=1)-1));assert dev<2e-15
 pos=center+n*np.c_[axis[:,0],axis[:,1],axis[:,0]]*rho[:,None];posErr=float(np.max(np.abs(pos-p[:,:3])));Lerr=float(np.max(np.abs(L-np.maximum(0,n@np.array([-.61,.61,-.50])))));assert posErr<3e-15 and Lerr<2e-15;enc,dec=oct16(n);ang=np.degrees(np.arccos(np.clip((dec*n).sum(1),-1.,1.)));cache.append((n,dec));fs.append(dict(family=i,leafCount=len(n),lobeCount=len(np.unique(np.c_[center,axis],axis=0)),maxSourceRadialUnitDrift=float(dev),maxPositionReconstructionMatureUnit=posErr,maxOriginalBakedLightFormulaError=Lerr,sourceNormalF32=H(n.astype('<f4').tobytes()),sourceLobeCenterAxesF32=H(np.c_[center,axis].astype('<f4').tobytes()),oldPaintIndependentTriples=H(np.c_[L,amb,light].astype('<f4').tobytes()),proposedOct16=H(enc.tobytes()),rawMaxOct16Degrees=float(ang.max()),actualF32XYZRadius=fc['leafXYZRadiusF32'],actualOriginalColors=fc['leafSRGB8']))
for group,ori in zip(inp['roots'],origins):
 rr=[]
 for s,o in zip(group,ori['members']):
  assert s['id']==o['id']and s['shapeFamily']==o['family'];co,si=struct.unpack('<2f',struct.pack('<2I',*o['spinWords']));n,de=cache[s['shapeFamily']];true=norm(spin(n,s['H'],s['W'],[co,si]));ap=norm(spin(de,s['H'],s['W'],[co,si]));fp=norm(spin(n.astype('<f4').astype(float),s['H'],s['W'],[co,si]));ang=np.degrees(np.arccos(np.clip((true*ap).sum(1),-1.,1.)));delta=np.abs(true@Sun-ap@Sun);f32err=np.max(np.abs(true@Sun-fp@Sun));rr.append({'id':s['id'],'family':s['shapeFamily'],'actualUnitEncodedOct16WorstWorldDegrees':float(ang.max()),'maxSameSunCosineErrorOct16':float(delta.max()),'maxSameSunCosineErrorOriginalF32Dirs':float(f32err),'sourceDirectionalResponseRangeOnly':[float(R(true@Sun).min()),float(R(true@Sun).max())],'oct16Gate':bool(ang.max()<=.008 and delta.max()<=.00003)})
 err.append(rr)
# Exact same signed BOTH-view old material mask computation, not a new or relaxed foliage classifier.
old_body=(prior/'old-material-qualification.py').read_text();assert H(old_body.encode())==inp['oldClassMethod'];prefix=old_body.split('r=json.loads((docs/')[0];assert prefix and 'def region('in prefix;args=sys.argv
try:
 sys.argv=[str(prior/'old-material-qualification.py'),str(repo),str(docs)];G={'__file__':str(prior/'old-material-qualification.py'),'__name__':'old_unchanged_role_math'};exec(compile(prefix,'<exact pinned original class/projection prefix>','exec'),G)
finally:sys.argv=args
meta=js(docs/'native-meta.json');r=js(docs/'optical-flight.json');old=js(prior/'OLD-NATIVE-MATERIAL-RESULT.json');assert ph(prior/'OLD-NATIVE-MATERIAL-RESULT.json')==inp['woodNegativeSHA256'];bounds=[];groups=[]
with np.load(docs/'signed-endpoints.npz',allow_pickle=False)as masks:
 for i,(m,ss)in enumerate(zip(meta,r['frames'])):
  full=np.unpackbits(masks[f'{i}/unionFull'],count=760*1200,bitorder='little').reshape(760,1200).astype(bool);ids=masks[f'{i}/binaryEndpoint'];rows=[]
  for t,earlier in zip(inp['roots'][i//2],old['rows'][i]['roots']):
   z=m['register'][t['id']-1];assert z['words']==t['words']and z['admitted'];ys,xs=np.where(full&(ids==t['id']));lo,hi,valid=G['region'](m,z['tuple'],ys,xs);cells=(hi[0]-lo[0]+1)*(hi[1]-lo[1]+1);n=G['rect'](G['classes'][t['shapeFamily']]['foliage'],lo[0],hi[0],lo[1],hi[1]);w=valid&(n==cells);certain=np.zeros((760,1200),bool);certain[ys,xs]=w;yy,xx=np.where(certain);assert len(yy)==earlier['certain']['foliage']and int((n>0).sum())==earlier['possible']['foliage'];cc,cnum=label(certain,np.ones((3,3),np.uint8));lg=int(np.bincount(cc.ravel())[1:].max())if cnum else 0;ext=[int(np.ptp(xx))+1,int(np.ptp(yy))+1]if len(xx)else[0,0];rows.append({'id':z['id'],'family':t['shapeFamily'],'certainOldLeaves':len(xx),'possibleOldLeaves':int((n>0).sum()),'largestCertain8':lg,'wholeExtent':ext,'legible':bool(len(xx)>=64 and lg>=24 and min(ext)>=9),'signedCertainMask':H(np.packbits(certain,axis=None,bitorder='little').tobytes())})
  bounds.append({'name':ss['name'],'d':ss['d'],'rows':rows});groups.append([q['id']for q in rows if q['legible']])
pairs=[sorted(set(groups[i])&set(groups[i+1]))for i in(0,2)];space=all(len(groups[i])>=2 and pairs[i//2]for i in(0,2));codec=all(r['oct16Gate']for p in err for r in p);out={'scope':'Source and existing original only. No new image, view-specific source lighting, candidate coloration or GPU run. Procedural lobe radials, not measured leaf blade normals.', 'prelock':ph(D/'SOURCE-PRELOCK.sha256'),'shapeAndRadialProvenance':True,'sourceFamilies':fs,'transformedSourceResults':err,'oldFoliageOpportunity':bounds,'fixedGroups':groups,'persistence':pairs,'originalFoliageAreaPass':bool(space),'oct16WorkingRepresentationPass':codec,'newArtworkJudged':False}
(D/'SOURCE-AND-OLD-FOLIAGE.json').write_text(json.dumps(out,indent=2,allow_nan=False)+'\n');print('old original-only', [[(r['id'],r['certainOldLeaves'])for r in q['rows']]for q in bounds],bool(space));print('oct16 capped working encoding',codec,max(m['actualUnitEncodedOct16WorstWorldDegrees']for p in err for m in p),max(m['maxSameSunCosineErrorOct16']for p in err for m in p));print('source verified',[(x['family'],x['leafCount'],x['lobeCount'])for x in fs])
