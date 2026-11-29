"""Overlay nominal cold and signed EFI structures and conservative foreground envelopes on the four frozen original terrain-only camera queries; no photos or native graphics."""
import sys,pathlib,ctypes,math,hashlib,collections,json
import numpy as np
N={};path=pathlib.Path(sys.argv[1]);exec((path/'hardscape.py').read_text().split('wm=H/')[0],N)
for k in ('D','get','stages','j','p','e','oi','tx','tz','ww','names','subjects','r','buildBoxes','stat','rect','fmt','lookup','intervals'):globals()[k]=N[k]
s=get('stand-roles.json.gz');w,h=1200,760; fl=lambda x:np.ascontiguousarray(x,dtype='<f4');us=lambda x:np.ascontiguousarray(x,dtype='<u2'); ints=lambda x:np.ascontiguousarray(x,dtype='<i4');f64=lambda a:np.ascontiguousarray(a,dtype='<f8');sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert [v['words']for v in s['roots']]==r['roots']; heldIndices=[1349,1350,1376];ranging={};sh=[];tree=[]
for k,hedge in [('roots',False),('hedges',True)]:
 for i,role in enumerate(s[k]):
  x,y,z=role['words']; # finite alternatives are actual typed cold, pilot and signed EFI; hedge full data and all lower stream fade:
  states=sorted(set(map(tuple,role['hw'])));boxes=[];shb=[]
  for H0,W0 in states:
   pr=max(1.04*H0,W0);rad=.5*math.hypot(W0,pr)+.008
   # exact published position.y = center.y + .5 * portrait * unit up. hedge fade only decreases H and W. Buffer 1.0m vertically for decorativeY & interpolation vs old atlas, see checked model max .845.
   boxes.append([x-rad,y-.15*H0-1.05,z-rad,x+rad,y+.65*H0+.5*pr+1.05,z+rad])
   shb.append([x+.43*H0-W0*.71-.004,z+.21*H0-W0*.595-.004,x+.43*H0+W0*.71+.004,z+.21*H0+W0*.595+.004])
  if hedge:shb.append([x-.004,z-.004,x+.004,z+.004])
  b=np.vstack(boxes);tree.append(np.r_[b[:,:3].min(0),b[:,3:].max(0)].tolist());a=np.vstack(shb);shape=rect(*np.r_[a[:,:2].min(0),a[:,2:].max(0)])
  sh.append(([k,i],shape,{}))
  if k=='roots'and i in heldIndices:
   ranging[str(i)]={'words':role['words'],'f32HWFallbackPilotEFI':role['hw'],'sourceEFIPositive':role['measured'],'distToFixed':float(subjects[0].Distance(shape)),'distToExteriorStitch':float(subjects[1].Distance(shape))}
tree=np.array(tree)
# Nominal five forecast rays; use outer opaque prisms for all, not source colours or alpha. Add independent area count with no terrain intersection in front of a source role.
lib=ctypes.CDLL(str(D/'ray.so')).tri_ray;ptr=ctypes.c_void_p;db=ctypes.c_double;ip=ctypes.c_int32;lib.restype=ctypes.c_long;lib.argtypes=[ip,ip,ip,ip,ptr,ptr,ptr,ptr,db,db,db,db,ptr,ptr]
def test(P,E,roles,V,dx,dz,ox,oy):
 o=np.empty((h,w),'<i4');z=np.empty((h,w),'<f8');lib(w,h,len(P),len(E),P.ctypes.data,E.ctypes.data,roles.ctypes.data,V.ctypes.data,dx,dz,ox,oy,o.ctypes.data,z.ctypes.data);return o,z
rects=[];tri=[];segid=[];sides=[(0,1,3,2),(4,5,7,6),(0,1,5,4),(2,3,7,6),(0,2,6,4),(1,3,7,5)]
for n,b in enumerate(np.vstack([tree,buildBoxes])):
 vx=np.array([[b[3 if i&1 else 0],b[4 if i&2 else 1],b[5 if i&4 else 2]] for i in range(8)]);offset=len(rects);rects.extend(vx)
 for aa,bb,cc,dd in sides:
  for f in [(aa,bb,cc),(aa,cc,dd),(cc,bb,aa),(dd,cc,aa)]:tri.append(np.array(f)+offset);segid.append(n)
assert len(rects)<65536
P,E,who=fl(rects),us(tri),ints(segid);assert who.max()==len(tree)+len(buildBoxes)-1;seg={};rawGeom={}
for ss,obs in zip(stages,j['cameraStages']):
 eye=np.array(ss['eye']);V=f64(ss['VP']);masks=[];oldM=[];nearOne=[]
 for ox,oy in [(.5,.5),(0,0),(1,0),(1,1),(0,1)]:
  old,depth=test(fl(p),us(e),ints(oi),V,tx,tz,ox,oy);ids,od=test(P,E,who,V,0.,0.,ox,oy)
  terrain=np.isin(old,list(ww));pre=(od<=depth+3e-11)&(ids>=0);oldM.append(terrain);masks.append(terrain&~pre)
 valid=np.logical_and.reduce(masks);original=np.logical_and.reduce(oldM); assert original.sum()==obs['stock']['trueConservative5pointPixelsTerrainOnly']
 v0=obs['stock']['originalFullPixelAtEachNearCenter'];ar=[]
 for o in v0:
  x,y=map(int,o['screen']);p0=lookup[o['q']]['center'].copy();p0[1]=lookup[o['q']]['old'];hits=intervals(eye,np.array(p0),np.vstack([tree,buildBoxes]));ar.append({'q':o['q'],'physicalCenterOpaquePrismIntersections':len(hits),'fiveScreenRaysClear':bool(valid[y,x])})
 seg[str(ss['target'])]={'time':ss['t'],'oldExactTerrainFiveRayPixels':int(original.sum()),'fiveRayPixelsOutsideAnyForegroundConservativeCrownOrBuildingPrism':int(valid.sum()),'parentCenterRows':ar,'eligibleCentersOutsideAllThosePrisms':sum(o['fiveScreenRaysClear'] for o in ar)}
g={'scope':'CPU data-only, no terrain/foliage products, live renderer or finer terrain survey. Source nearest and conservative angular role overlap use unchanged ordinary q15-16. No actual traced light or native depth coverage. Each genuine foreground structure (regular warm/cold alternatives, hedgerow silhouette fade) is conservatively projected as an opaque prism. Source buildings use infinite vertical footprint AABBs (±10km) before projecting. Rounded H/W, padding .008m/1.05m; original shaders and uniforms untouched. One common 1.05m canopy Y buffer is a local allowance not a guarantee on off-patch current-exotic assets. Does not cover shadow/aircraft/cloud/actual frame.','source':s['pins'],'realF32HeightSourceSemantics':s['scope'],'regularCount':len(s['roots']),'positiveEFICount':sum(o['measured'] for o in s['roots']),'retainedHedgeRecords':len(s['hedges']),'threeEnvelopesThatHitUnderBlanketMaximum':ranging,'actualOrColdShadowBounds':stat(sh),'exactOrColdMaximumCarrierPlanBoxes':stat([([n],rect(v[0],v[2],v[3],v[5]),{})for n,v in enumerate(tree)]),'preselectedCameraPrismRayUpperObstruction':seg,'limits':'Crown footprint geometries here are opaque supersets. The 5 sample test is not a proof of every continuous ray in the pixel, MSAA, unknown streaming, terrain contact, all roads, canopy light coverage or real shadow pixels.'}
out=D/'STAND-AND-SIGHTLINE.json';out.write_text(json.dumps(g,indent=2)+'\n');print(sha(out),'shadow',[(n,g['actualOrColdShadowBounds'][n]['nearestM'],g['actualOrColdShadowBounds'][n]['overlapCount'])for n in names]);print('old foreground:',[(k,z['fiveRayPixelsOutsideAnyForegroundConservativeCrownOrBuildingPrism'],z['eligibleCentersOutsideAllThosePrisms']) for k,z in seg.items()]);print(ranging)
