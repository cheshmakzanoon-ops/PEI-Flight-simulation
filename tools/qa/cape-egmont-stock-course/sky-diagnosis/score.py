#!/usr/bin/env python3
"""Egmont native original geometry and role screening; no shape or pixel authored."""
import argparse,json,gzip,hashlib,math
from collections import Counter
from pathlib import Path
from PIL import Image
import numpy as np

NATIVE='2b7fc776171cf11f1be9456dd08c80947e26ca48f5d3bafe750a95659dd57e4f'
SIZE=(1080,700)
# Center plus two reflected common four-sample sequences, not assumed native.
OFF=np.array([[.5,.5],[.375,.125],[.875,.375],[.125,.625],[.625,.875],
              [.375,.875],[.875,.625],[.125,.375],[.625,.125]])
CORNERS=np.array([[0,0],[1,0],[1,1],[0,1]])
sha=lambda a:hashlib.sha256(a).hexdigest()
def span(x):
 return [float(np.min(x)),float(np.median(x)),float(np.max(x))] if len(x) else []
def matrix(a):
 return np.reshape(a,(4,4),order='F')
def read_words(path,t):
 p=(path/t['path']).read_bytes()
 assert sha(p)==t['sha']
 return np.frombuffer(p,{'Float32Array':'<f4','Uint16Array':'<u2'}[t['type']]).reshape(t['shape'])
def images(raw,f,i):
 out={}
 for k,a in f['raw'].items():
  path=raw/(str(i)+'-'+k+'.png');value=path.read_bytes()
  image=np.array(Image.open(path).convert('RGBA'))
  assert image.dtype==np.uint8 and image.shape==(SIZE[1],SIZE[0],4)
  names=list(a) if isinstance(a,dict) else []
  if isinstance(a,dict):
   vals=set(a.values())
   assert sha(value) in vals, (k,names)
   assert sha(image.tobytes()) in vals, (k,names)
  else:
   assert a==sha(value), (k,a)
  out[k]=image
 for k in out:
  assert np.array_equal(out[k][:,:,3],out['old'][:,:,3])
 for k in ['off','restore']:
  assert np.array_equal(out[k],out['old'])
 return out

def screen(im):
 a,b,o=[im[n] for n in ['control-A','control-B','old']]
 def pure(rgb):
  r=np.array(rgb,dtype=np.uint8)
  return (a[:,:,:3]==r).all(2)&(b[:,:,:3]==255-r).all(2)&(o[:,:,3]==255)
 w,l,h=[pure(c) for c in [(255,0,0),(0,255,0),(255,255,0)]]
 stable=(o[:,:,:3]==[201,210,216]).all(2)&(np.abs(a[:,:,:3].astype('i')-b[:,:,:3]).max(2)<=2)&(o[:,:,3]==255)&~h
 selected=[];columns=[]
 # One bottommost land→water bracket per x, no crop or pixel-position retuning.
 # If the bottommost land is below all pure water, that column has no near transition of this order.
 for x in range(SIZE[0]):
  ys=np.flatnonzero(l[:,x]);ws=np.flatnonzero(w[:,x])
  if not len(ys) or not len(ws) or ys[-1]>=ws[-1]:continue
  y=int(ys[-1]);z=int(ws[np.searchsorted(ws,y,side='right')])
  columns.append((x,y,z))
  selected.extend((x,int(r)+y+1) for r in np.flatnonzero(stable[y+1:z,x]))
 return dict(pureWater=int(w.sum()),pureGround=int(l.sum()),pureHull=int(h.sum()),allUnchangedSkyColored=int(stable.sum()),
             evaluatedColumns=len(columns),rows=selected,firstLastColumn=[columns[0][0],columns[-1][0]] if columns else [])

def table(tri,eye):
 v=tri[:,0];a=tri[:,1]-v;b=tri[:,2]-v;n=np.cross(a,b)
 aa=np.einsum('ij,ij->i',a,a);ab=np.einsum('ij,ij->i',a,b);bb=np.einsum('ij,ij->i',b,b)
 return v,a,b,n,np.einsum('ij,ij->i',v-eye,n),aa,ab,bb,aa*bb-ab*ab
def cast(row,eye,d,cap):
 v,a,b,n,i,aa,ab,bb,det=row
 with np.errstate(divide='ignore',invalid='ignore'):
  t=i/(n@d);pos=eye+t[:,None]*d;rel=pos-v
  aa0=np.einsum('ij,ij->i',rel,a);bb0=np.einsum('ij,ij->i',rel,b)
  u=(aa0*bb-bb0*ab)/det;k=(bb0*aa-aa0*ab)/det
 mask=(t>0.)&(t<=cap)&(u>=-1e-10)&(k>=-1e-10)&(u+k<=1.0000000001)
 return sorted([(float(t[j]),int(j),[float(1-u[j]-k[j]),float(u[j]),float(k[j])],pos[j]) for j in np.flatnonzero(mask)])
def convenience_polyline(quads,bankIDs,eye,d,cap):
 a=quads[:,2];b=quads[:,5];xz=np.array([0,2]);v=(b-a)[:,xz];p=a[:,xz];er=eye[xz];r=d[xz]
 normals=np.column_stack([-v[:,1],v[:,0]])
 with np.errstate(divide='ignore',invalid='ignore'):
  m=((p-er)*normals).sum(1)/(normals@r);q=er+m[:,None]*r;u=((q-p)*v).sum(1)/(v*v).sum(1)
 hits=[]
 for k in np.flatnonzero((m>0)&(m<=cap)&(u>=0)&(u<=1)):
  hit=eye+m[k]*d;crest=a[k,1]+u[k]*(b[k,1]-a[k,1])
  hits.append((float(m[k]),list(bankIDs[k]),float(u[k]),float(hit[1]-crest),hit))
 return sorted(hits,key=lambda a:a[0])
def screen_candidates(tris,vp,rows):
 # A conservative candidate list only. Kept triangles are always ray-tested at precise old coordinates.
 if not rows:return np.zeros(len(tris),bool)
 a=np.append(tris,np.ones(tris.shape[:2]+(1,)),axis=2)@vp.T
 xy=np.array(rows);a0,b0=xy.min(axis=0);a1,b1=xy.max(axis=0)+1
 w=a[:,:,3]
 q=a[:,:,:2]/np.where(abs(w[:,:,None])>1.e-14,w[:,:,None],np.inf)*np.array([SIZE[0]/2,-SIZE[1]/2])+np.array(SIZE)/2
 return (w>0).any(1)&(((w<=0).any(1))|((q[:,:,0].min(1)<=a1)&(q[:,:,0].max(1)>=a0)&(q[:,:,1].min(1)<=b1)&(q[:,:,1].max(1)>=b0)))

def main():
 p=argparse.ArgumentParser(description=__doc__)
 for key in ['repo','raw','geometry','output']:p.add_argument(key,type=Path)
 args=p.parse_args()
 o=args.output;o.mkdir(parents=True,exist_ok=True)
 nativeBytes=(args.raw/'receipt.json').read_bytes();r=json.loads(nativeBytes);assert sha(nativeBytes)==NATIVE and r['pass'] and r['begin']['sawTrusted']
 geomBytes=(args.geometry/'GEOMETRY.json').read_bytes();G=json.loads(geomBytes)
 assert G['native']==NATIVE and G['engine']=='187' and len(r['frames'])==3
 t=G['ground']['typed'];e=read_words(args.geometry,t['index']).astype('i').ravel().reshape(-1,3)
 pos=read_words(args.geometry,t['position']).astype('d')+G['ground']['world'];uv=read_words(args.geometry,t['uv']).astype('d')
 ground=pos[e];guv=uv[e]
 banks=np.concatenate([read_words(args.geometry,b['types']['position']).reshape(-1,6,3).astype('d') for b in G['banks']])
 bankIDs=[(b['order'],i) for b in G['banks'] for i in range(b['vertices']//6)]
 bankTris=banks.reshape(-1,3,3)
 C=G['cover'];X,Z,R,B=G['bounds'];ext=np.array([R-X,B-Z]);sz=np.array([C['W'],C['H']]);origin=np.array([X,Z]);steps=ext/sz
 cover_bytes=gzip.decompress((args.repo/'public/world/cover.bin.gz').read_bytes());assert sha(cover_bytes)==C['decoded']
 cover=np.frombuffer(cover_bytes,dtype='u1').reshape(*sz[::-1],2)[:,:,1]
 def distance(uv):
  if not np.all((uv>=0)&(uv<=1)):return -254.
  x,z=np.clip(uv*sz-.5,0,sz-1)
  u,v=min(math.floor(x),sz[0]-2),min(math.floor(z),sz[1]-2)
  a,b=x-u,z-v;q=cover[v:v+2,u:u+2].astype('d')
  return float(2*((1-b)*((1-a)*q[0,0]+a*q[0,1])+b*((1-a)*q[1,0]+a*q[1,1])-128))
 def world_uv(xz):return (xz-origin)/ext
 # This is an engineering sensitivity envelope, not exact undocumented hardware
 # sampler proof. Bilinear extrema occur at corners of each intersected texel cell.
 uv_e=1/(256.*sz)+np.array([.035/ext[0],.01/ext[1]])
 def safe_D(uv):
  choices=[]
  for k in [0,1]:
   a,b=uv[k]-uv_e[k],uv[k]+uv_e[k]
   choices.append([a,b]+[(i+.5)/sz[k] for i in range(math.ceil(a*sz[k]-.5),math.floor(b*sz[k]-.5)+1)])
  q=[distance(np.array([a,b])) for a in choices[0] for b in choices[1]]
  return [min(q),max(q)]
 mo=matrix(G['plane']['world']);op=mo[:3,3];normal=mo[:3,:3]@np.array([0.,0.,1.])
 xzIndex=np.array([0,2]);l,t,rgt,b=G['tile']['bounds']
 # Inside whole local domain the regular DEM cannot lie below -2+.12. Use -3
 # also including lowest signalled Egmont curtain. After that ray no omitted local receiver qualifies.
 localFloor=-3.
 assert G['minimumValidProvinceAtlasSample']+0.12>localFloor and float(banks[:,:,1].min())>=localFloor
 report=[]
 for i,fr in enumerate(r['frames']):
  raw=images(args.raw,fr,i);q=screen(raw);rows=q.pop('rows')
  stamps={a:fr['landSeal'][a] for a in ('N','UV','E','world','seams')}
  assert stamps=={a:G['ground'][a] for a in stamps} and fr['landSeal']['fullP']==G['ground']['P']
  assert q['pureWater']==fr['counts']['oceanGroundHull'][0] and q['pureGround']==fr['counts']['oceanGroundHull'][1] and q['pureHull']==fr['counts']['oceanGroundHull'][2]
  eye=np.array(fr['view']);P,V=matrix(fr['projection']),matrix(fr['viewMatrix']);VP=P@V
  inv=np.linalg.inv(VP);assert np.max(abs(np.linalg.inv(V)[:3,3]-eye))<8e-11
  gmask=screen_candidates(ground,VP,rows);bmask=screen_candidates(bankTris,VP,rows)
  gs,bs=table(ground[gmask],eye),table(bankTris[bmask],eye)
  gi=np.flatnonzero(gmask);bi=np.flatnonzero(bmask)
  def best(x,y):
   xyz=inv@np.array([2*x/SIZE[0]-1.,1.-2*y/SIZE[1],0.,1.])
   ray=xyz[:3]/xyz[3]-eye;ray/=np.linalg.norm(ray)
   down=ray[1]<0
   cap=(localFloor-eye[1])/ray[1] if down else 0.
   last=eye+cap*ray
   domain=down and l<min(eye[0],last[0]) and max(eye[0],last[0])<rgt and t<min(eye[2],last[2]) and max(eye[2],last[2])<b
   u=float(np.dot(op-eye,normal)/(normal@ray)) if down else -1.
   o=eye+u*ray;opos=(mo[:3,:3].T@(o-op))[:2]
   plane=0<u<cap and np.max(abs(opos))<G['plane']['halfSize'] and -1<(VP@np.r_[o,1.])[2]/(VP@np.r_[o,1.])[3]<1
   assert not down or plane
   s=distance(world_uv(o[xzIndex])) if plane else None
   sr=safe_D(world_uv(o[xzIndex])) if plane else None
   g=[]
   for d,k,w,p in cast(gs,eye,ray,cap):
    ix=int(gi[k]);uv0=np.array(w)@guv[ix]
    g.append({'role':ix,'d':d,'xyz':p.tolist(),'uv':uv0.tolist(),'D':distance(uv0),'Dreserve':safe_D(uv0)})
   cb=cast(bs,eye,ray,cap)
   crest=convenience_polyline(banks,bankIDs,eye,ray,cap)
   return dict(domain=bool(domain),rayDY=float(ray[1]),cap=cap,ocean={'xyz':o.tolist(),'d':u,'D':s,'Dreserve':sr} if plane else None,terrain=g,
    curtain=[{'prim':list(bankIDs[bi[k]//2])+[int(bi[k]%2)],'d':d,'point':p.tolist()} for d,k,_w,p in cb],
    crest=[{'quad':q,'along':c,'aboveTop':h,'xyz':p.tolist(),'d':i} for i,q,c,h,p in crest])
  def clear(x):
   return bool(x['domain'] and x['ocean'] and x['ocean']['D']>=0 and all(g['D']<0 for g in x['terrain']) and not x['curtain'])
  def hard(x):
   return bool(x['domain'] and x['ocean'] and x['ocean']['Dreserve'][0]>0 and all(g['Dreserve'][1]<0 for g in x['terrain']) and not x['curtain'])
  cases=[];marks=Counter();rims=Counter();hazards=Counter()
  for x,y in rows:
   s=[best(x+u,y+v) for u,v in OFF];corners=[best(x+u,y+v) for u,v in CORNERS]
   z=s[0]
   cl,hr=all(map(clear,s)),all(map(hard,s))
   for key,val in [('centerIdealEmpty',clear(z)),('all9IdealEmpty',cl),('all9ReserveEmpty',hr),('all9PlusCornersReserveEmpty',hr and all(map(hard,corners))),
                   ('centerOceanRejected',z['ocean'] and z['ocean']['D']>=0),('centerAnyGround',bool(z['terrain'])),
                   ('centerGroundAllRejected',bool(z['terrain']) and max(g['D'] for g in z['terrain'])<0),
                   ('centerCurtainMiss',not z['curtain']),('centerCrossesAtLeastOneOldCrestVertical',bool(z['crest'])),
                   ('centerCrestFrontAndAbove',bool(z['crest']) and z['crest'][0]['aboveTop']>0 and bool(z['ocean']) and z['crest'][0]['d']<z['ocean']['d'])]:
    marks[key]+=bool(val)
   for k in s:
    if not k['domain']:hazards['outsideExactGroundBox']+=1
   if z['crest']:rims[':'.join(map(str,z['crest'][0]['quad']))]+=1
   cases.append({'pixel':[x,y],'center':z,'classification':[clear(z),cl,hr],'all9':s,'corners':corners})
  # Keep all original screened coordinates, no sparse good-example-only selection.
  p=o/('rays-'+str(i)+'.json');p.write_text(json.dumps(cases,separators=(',',':'),allow_nan=False)+'\n')
  centers=[z['center'] for z in cases];all9=[s for z in cases for s in z['all9']]
  stats={'nativeWindow':i,'t':fr['flight']['time'],'distance':fr['distance'],'screen':{**q,'count':len(rows)},
   'nativeRolesAndRestoreExact':True,'testedSourceTriangles':{'N112':int(gmask.sum()),'curtain':int(bmask.sum())},
   'counts':dict(marks),'firstCrestCounts':dict(rims),'hazards':dict(hazards),
   'centerRange':{'oceanXZ':list(zip(*(span([q['ocean']['xyz'][j] for q in centers if q['ocean']]) for j in [0,2]))),
    'oceanD':span([c['ocean']['D'] for c in centers if c['ocean']]),'groundD':span([g['D'] for c in centers for g in c['terrain']]),
    'crestAbove':span([c['crest'][0]['aboveTop'] for c in centers if c['crest']])},
   'nineRayRanges':{'oceanD':span([c['ocean']['D'] for c in all9 if c['ocean']]),
      'groundD':span([g['D'] for c in all9 for g in c['terrain']]),'crestAbove':span([c['crest'][0]['aboveTop'] for c in all9 if c['crest']])},
   'auditableRayRowsSHA256':sha(p.read_bytes())}
  report.append(stats)
 r={'scope':'Exact archived full native pixels and ideal CPU geometry offers, not actual sky marker/GL blend state, current coastline or closure authority.',
    'nativeSHA256':NATIVE,'geometrySHA256':sha(geomBytes),'viewport':SIZE,'sampleOffsets':OFF.tolist(),'sampleReserveUV':uv_e.tolist(),
    'windows':report}
 path=o/'EGMONT-CAUSE.json';path.write_text(json.dumps(r,indent=2,allow_nan=False)+'\n')
 print(sha(path.read_bytes()),json.dumps(report,indent=1))

if __name__=='__main__':main()
