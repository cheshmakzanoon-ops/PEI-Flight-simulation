"""Read only actual submitted old triangles. Their plan projection is not a frontmost claim."""
from pathlib import Path
import hashlib,json,sys
import numpy as np
R=Path(sys.argv[1]);D=R.parent
sha=lambda x:hashlib.sha256(x).hexdigest()
def read(q,suffix):
 p=q['file'];assert p==q['sha256']+suffix and '/' not in p and '\\' not in p
 b=(D/p).read_bytes();assert sha(b)==q['sha256'] and len(b)==q['bytes'];return b
raw=json.loads(R.read_text())
owned=json.loads(Path(sys.argv[2]).read_text())['controls']
matrix=lambda s:np.asarray(s,dtype=np.float64).reshape(4,4,order='F')
def smooth(a,b,x):
 f=np.clip((x-a)/(b-a),0,1);return f*f*(3-2*f)
def pass1(w):
 stage={};screens=[]
 for name in ['road','parking']:
  o=w['seen'][name];attributes=o['atts']
  assert o['first']==0 and o['count']%3==0 and o['mode']==4 and o['axes']==[0,0,1200,760]
  src={a['kind']:read(a,'.glsl').decode() for a in o['shaders']}
  assert len(src)==2 and '#define USE_LOGARITHMIC_DEPTH_BUFFER' in src[35633] and 'gl_FragDepth' in src[35632]
  arrays={}
  for k,z in attributes.items():
   assert z['type']==5126 and not z['normalized'] and z['size']==z['count']*4*z['itemSize']
   arrays[k]=np.frombuffer(read(z,'.typed'),dtype='<f4').reshape(-1,z['itemSize']).astype(np.float64)
  loc=arrays['position'];assert len(loc)==o['count'] and loc.shape[1]==3
  M=matrix(o['modelWords']);assert np.array_equal(M[:3,:3],np.eye(3))
  uniforms=o['uniforms'];P=matrix(w['P']);V=matrix(w['view'])
  if uniforms['modelMatrix'] is not None:assert np.array_equal(M,matrix(uniforms['modelMatrix']))
  if uniforms['projectionMatrix'] is not None:assert np.array_equal(P,matrix(uniforms['projectionMatrix']))
  if uniforms['viewMatrix'] is not None:assert np.array_equal(V,matrix(uniforms['viewMatrix']))
  world=loc+M[:3,3];lens=np.asarray(uniforms['cameraPosition'],float) if uniforms['cameraPosition'] is not None else matrix(w['pWorld'])[:3,3]
  meta={'owner':w['sourceIds'][name],'drawVertices':len(loc),'physicalTriangles':len(loc)//3,'positionSHA256':attributes['position']['sha256'],
    'linkedV':sha(src[35633].encode()),'linkedF':sha(src[35632].encode()),'sourceMode':o['sourceMode'],'state':o['state'],'materialLightAlpha':'plan only'}
  if name=='road':
   if 'roadSeatDelta' in attributes:
    assert len(arrays['roadSeatDelta'])==len(loc)
    for expression in ('return roadSeatGain*(1.-smoothstep(350.,900.,length(world-cameraPosition.xz)))','transformed.y+=seatDelta'):
     assert expression in src[35633]
    g=uniforms['roadSeatGain'];assert 0<=g<=1
    gain=g*(1-smooth(350.,900.,np.linalg.norm(world[:,[0,2]]-lens[[0,2]],axis=1)))
    world[:,1]+=gain*arrays['roadSeatDelta'][:,0]
    meta.update({'roadSeatGain':g,'effectiveDeltaM':[float(np.min(gain*arrays['roadSeatDelta'][:,0])),float(np.max(gain*arrays['roadSeatDelta'][:,0]))]})
   else:
    assert 'transformed.y+=seatDelta' not in src[35633] and uniforms['roadSeatGain'] is None
    meta['roadSeatGain']=None
  else:
   for expression in ('vec4 p=modelMatrix*vec4(position,1.);','gl_Position=projectionMatrix*viewMatrix*p;'):assert expression in src[35633]
   assert 'float edge=smoothstep(.035,.82,park.y)' in src[35632]
  tri=world.reshape(-1,3,3);xz=tri[:,:,[0,2]]
  lo=xz.min(1);hi=xz.max(1);out=[]
  for r in owned:
   pt=np.array(r['xz']);candidate=np.flatnonzero(((lo-1e-6<=pt)&(pt<=hi+1e-6)).all(1))
   hit=[]
   for k in candidate:
    a,b,c=xz[k];u=b-a;v=c-a
    den=u[0]*v[1]-u[1]*v[0]
    if abs(den)<1e-10:continue
    off=pt-a
    x=(off[0]*v[1]-off[1]*v[0])/den
    z=(u[0]*off[1]-u[1]*off[0])/den
    bar=np.array([1-x-z,x,z])
    if np.min(bar)<-1e-7:continue
    y=float(bar@tri[k,:,1]);clip=P@V@np.array([pt[0],y,pt[1],1.])
    if clip[3]>.08:
     pix=(clip[:2]/clip[3]*.5+.5)*[1200,-760]+[0,760];onscreen=bool((pix[0]>=0)&(pix[0]<1200)&(pix[1]>=0)&(pix[1]<760))
    else:pix=np.array([0,0]);onscreen=False
    item={'nativeTriangle':int(k),'barycentric':bar.tolist(),'interpolatedTopM':y,'projectionXYpx':pix.tolist(),'onScreen':onscreen}
    if name=='parking':
     z0=arrays['parkLayer'][k*3:k*3+3];item.update({'parkMaterialCode':float(bar@z0[:,0]),'parkRimWeight':float(bar@z0[:,1]),'edgeSmoothstep':float(smooth(.035,.82,bar@z0[:,1]))})
    hit.append(item)
   if hit:out.append({'row':r['i'],'side':r['side'],'hits':hit})
  meta['pointsWithActualPrimitive']=len(out)
  meta['pointsProjectedInScreen']=sum(any(x['onScreen'] for x in e['hits']) for e in out)
  meta['sides']={s:sum(r['side']==s for r in out) for s in ['west','south','north','east']}
  stage[name]=dict(meta,points=out)
 return {'travelM':w['travel'],'sourceStage':stage}
assert raw['status'].startswith('PASS') and len(raw['windows'])==2 and not raw['errors'] and not raw['outside']
report=[pass1(w) for w in raw['windows']]
print(json.dumps({'scope':'Existing physical uploaded original road + parking; x/z triangle containment and lens projection ONLY, no support move, visible-winner, surveyed identity, per-sample depth, grade fitting or road source-ID attribution.', 'receiptSHA256':sha(R.read_bytes()),'registeredControlProjectionSHA256':sha(Path(sys.argv[2]).read_bytes()),'windows':report},indent=2))
