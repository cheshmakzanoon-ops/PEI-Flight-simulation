#!/usr/bin/env python3
"""Independent plan/facet check for a bounded candidate, no game staging or render controls.

JSON arrays use a common local metre origin; geometry rows group exactly three
XYZ positions with a signed road edge value (normalized on CPU) and kind.
Every authored triangle names its exact old stock triangle. Ground triangles
must be the actual registered submitted floor, not a sampled elevation surface.
"""
import argparse, json, math
from pathlib import Path
import numpy as np

XY = [0,2]
POINT_M = 0.00065
EDGE_UNITS = 0.0005
AREA_SLOP_M2 = 0.006
DEPTH_SLOP_M = 0.002
SURFACE_LIFT_M = 0.062
KINDS = {-64/127,0,64/127}
def cross(a,b,c):
 ab=b-a; ac=c-a
 return float(ab[0]*ac[1]-ab[1]*ac[0])
def polyarea(p):
 if len(p)<3:return 0.
 return abs(sum(cross(p[0],p[i],p[i+1]) for i in range(1,len(p)-1)))*.5
def clip(subject,receiver):
 result=list(subject)
 direction=math.copysign(1.,cross(*receiver))
 for k in range(3):
  a,b=receiver[k],receiver[(k+1)%3]; out=[]
  if not result:return []
  p=result[-1];wp=direction*cross(a,b,p)
  for q in result:
   wq=direction*cross(a,b,q)
   if (wp>=0)!=(wq>=0):out.append(p+(q-p)*(wp/(wp-wq)))
   if wq>=0:out.append(q)
   p=q;wp=wq
  result=out
 return result

def bary(p, t):
 den=cross(*t)
 if not den:raise ValueError('Zero area parent')
 return np.array([cross(t[1],t[2],p),cross(t[2],t[0],p),cross(t[0],t[1],p)])/den
def inside_near(points, triangle):
 weights=np.stack([bary(p,triangle) for p in points])
 abs2=abs(cross(*triangle))
 alt=abs2/np.linalg.norm(triangle[[1,2,0]]-triangle[[2,0,1]],axis=1)
 return np.all(weights*alt>=-POINT_M)

def xykey(q):return (float(q[0]),float(q[2]))
def edge_table(tris):
 table={}
 for tri in tris:
  for i in range(3):
   a,b=tri[i],tri[(i+1)%3]
   ka,kb=xykey(a),xykey(b)
   if ka==kb:raise AssertionError('coincident rendered road edge')
   if ka<kb:key,arc=(ka,kb),(a,b,1)
   else:key,arc=(kb,ka),(b,a,-1)
   table.setdefault(key,[]).append(arc)
 return table
def on_segment(p,a,b):
 tangent=b-a
 length=float(np.linalg.norm(tangent))
 return abs(cross(a,b,p))/length<=POINT_M and -POINT_M<=np.dot(tangent,p-a)/length<=length+POINT_M
def boundary_gate(payload,old,tris):
 stock=edge_table(old); new=edge_table(tris); exposed=[]; seams=0
 for arcs in new.values():
  assert len(arcs)<=2,'road mesh non-manifold'
  if len(arcs)==2:
   a,b,sign=arcs[0];u,v,rev=arcs[1]
   assert sign==-rev and np.array_equal(a,u) and np.array_equal(b,v),'torn height/paint edge'
   seams+=1
  else:exposed.append(arcs[0][:2])
 boundary=[arcs[0][:2] for arcs in stock.values() if len(arcs)==1]
 match_count=0; terminal_keys=set()
 for a,b in exposed:
  owners=[(e,f) for e,f in boundary if all(on_segment(q[XY],e[XY],f[XY]) for q in (a,b))]
  assert owners,'opened interior edge or unbalanced facet split'
 for i,j in payload['terminals']:
  assert type(i) is int and type(j) is int and 0<=i<len(old) and 0<=j<3
  a,b=old[i,j],old[i,(j+1)%3]
  k=tuple(sorted((xykey(a),xykey(b))))
  assert k not in terminal_keys,'duplicate intended stock terminal'
  terminal_keys.add(k)
  assert len(stock[k])==1 and k in new and len(new[k])==1,'missing exact whole terminal'
  want,seen=stock[k][0],new[k][0]
  assert want[2]==seen[2] and np.array_equal(want[0],seen[0]) and np.array_equal(want[1],seen[1]),'nonliteral terminal XYZ/paint'
  match_count+=1
 assert len(terminal_keys)==2,'pin two unique old terminals'
 return seams,match_count

def verify(payload):
 assert len(payload['stock'])<=384 and len(payload['changed'])<=5000, 'unbounded cut'
 assert 0<len(payload['ground'])<=24000 and payload['stock'] and payload['changed']
 old=np.asarray(payload['stock'],dtype=np.float64); assert old.shape==(len(old),3,5) and np.all(np.isfinite(old))
 ground=np.asarray(payload['ground'],dtype=np.float64); assert ground.shape==(len(ground),3,3) and np.all(np.isfinite(ground))
 xs=ground[:,:,XY]; lo=np.min(xs,axis=1);hi=np.max(xs,axis=1)
 groups=[[] for _ in old]; new=[]; kinds=set(); signed_targets=[]; correction=[]; max_paint=0.; facet_count=set(); full_count=0
 for tri in payload['changed']:
  i=tri['old']; assert type(i) is int and 0<=i<len(old), 'wrong original marker'
  p=np.asarray(tri['vertices'],dtype=np.float64); w=np.asarray(tri['weight'],dtype=np.float64)
  assert p.shape==(3,5) and w.shape==(3,) and np.all(np.isfinite(p)) and np.all((w>=0)&(w<=1))
  plan=p[:,XY]; orig=old[i][:,XY]; area=cross(*plan); signed=cross(*orig)
  assert area*signed>0 and abs(area)>1e-9 and inside_near(plan,orig), 'flipped, degenerate or leaked plan'
  b=np.stack([bary(q,orig) for q in plan])
  by=b@old[i][:,1]; ed=b@old[i][:,3]
  paint=float(np.max(np.abs(p[:,3]-ed)));max_paint=max(max_paint,paint)
  assert paint<=EDGE_UNITS and np.max(np.abs(p[:,4]-old[i][0,4]))<1e-7, 'paint/kind changed'
  assert any(abs(old[i][0,4]-k)<=1e-7 for k in KINDS)
  kinds.add(float(old[i][0,4]))
  g_lo=np.min(plan,axis=0)-POINT_M;g_hi=np.max(plan,axis=0)+POINT_M
  close=np.flatnonzero(np.all((lo<=g_lo+2*POINT_M)&(hi>=g_hi-2*POINT_M),axis=1))
  owners=[j for j in close if inside_near(plan,xs[j])]
  assert owners, 'new triangle crosses a submitted floor facet'
  fy=np.array([bary(q,xs[owners[0]])@ground[owners[0],:,1] for q in plan])
  for j in owners[1:]:
   peer=np.array([bary(q,xs[j])@ground[j,:,1] for q in plan]);assert np.max(np.abs(fy-peer))<DEPTH_SLOP_M, 'ambiguous floor'
  facet_count.add(int(owners[0]))
  dy=(fy+SURFACE_LIFT_M-by)*w
  assert np.max(np.abs(p[:,1]-by-dy))<=DEPTH_SLOP_M, 'wrong floor height or transition'
  for q in range(3):
   if w[q]==1: signed_targets.append(float(p[q,1]-fy[q]));full_count+=1
   correction.append(float(p[q,1]-by[q]))
  groups[i].append(plan);new.append(p)
 assert full_count>=6
 losses=[]; overlap=[]
 for a, g in zip(old,groups):
  assert g,'missing stock ribbon triangle'
  p=a[:,XY]; area=polyarea(p)
  cut=sum(polyarea(clip(t,p)) for t in g)
  ov=sum(polyarea(clip(t,u)) for i,t in enumerate(g) for u in g[i+1:] if np.all(np.min(t,axis=0)<=np.max(u,axis=0)) and np.all(np.min(u,axis=0)<=np.max(t,axis=0)))
  assert ov<=AREA_SLOP_M2 and abs(area-cut)<=AREA_SLOP_M2,'new overlaps or holes in XZ'
  losses.append(float(area-cut));overlap.append(float(ov))
 seams,terminals=boundary_gate(payload,old,new)
 return {'continuousInnerEdges':seams,'unchangedStockTerminalEdges':terminals,'stockTriangles':len(old),'authoredTriangles':len(payload['changed']),'actualFloorFacets':len(facet_count),
  'fullVertexInstances':full_count,'paintEdgeMaxAbs':max_paint,'fullLiftM':[min(signed_targets),max(signed_targets)],
  'verticalCorrectionM':[min(correction),max(correction)],'maxParentPlanLossM2':max(map(abs,losses)),
  'maxParentCandidateOverlapM2':max(overlap),'kind':sorted(kinds),
  'scope':'Bounded geometry, floor, plan and stable paint only; no assertions about date, camera, whole road network or optical release.'}

def smoke():
 old=[[[0,0.55,0,-1,0],[0,.55,2,-1,0],[2,.55,0,1,0]],[[2,.55,0,1,0],[0,.55,2,-1,0],[2,.55,2,1,0]]]
 g=[[[0,.12,0],[0,.12,2],[2,.12,0]],[[2,.12,0],[0,.12,2],[2,.12,2]]]
 def synthetic(p,dy):return [[x,y+dy,z,u,k] for x,y,z,u,k in p]
 p={'stock':old,'ground':g,'terminals':[[0,0],[1,2]],
    'changed':[{'old':i,'weight':[1,1,1],'vertices':synthetic(v,-.368)} for i,v in enumerate(old)]}
 # In this 2-face fixture preserve the two opposite parent terminal Y values.
 for i,j,k in [(0,0,1),(0,2,2),(1,2,0),(1,1,1)]:
  for l in (j,k):
   p['changed'][i]['weight'][l]=0
   p['changed'][i]['vertices'][l][1]=old[i][l][1]
 # Real fixtures have a full interior; duplicate its geometric case separately.
 assembled={'stock':old,'ground':g,'terminals':[[0,0],[1,2]]}
 assert boundary_gate(assembled,np.asarray(old),[np.asarray(t['vertices']) for t in p['changed']])==(1,2)
 for why in ('join','terminal','duplicate'):
  q=json.loads(json.dumps(p)); tri=q['changed'][0]['vertices']
  scope=json.loads(json.dumps(assembled))
  if why=='duplicate':scope['terminals']=[[0,0],[0,0]]
  else:tri[1 if why=='join' else 0][1]+=(0.033 if why=='join' else 0.001)
  try:boundary_gate(scope,np.asarray(old),[np.asarray(t['vertices']) for t in q['changed']])
  except AssertionError:continue
  raise RuntimeError('missed corrupted '+why)
 # Full wrap fixture: merged two disjoint strips, one with interior optical verts.
 f={'stock':old+[ [[x+3,y,z,u,k] for x,y,z,u,k in t] for t in old ],
    'ground':g+[[[x+3,y,z] for x,y,z in t] for t in g],'terminals':[[0,0],[1,2]],'changed':p['changed']}
 f['changed'] += [{'old':i+2,'weight':[1,1,1],'vertices':[[x+3,y-.368,z,u,k] for x,y,z,u,k in t]} for i,t in enumerate(old)]
 assert abs(verify(f)['verticalCorrectionM'][0]+.368)<1.e-12
 for k in [1,2,3]:
  q=json.loads(json.dumps(f))
  if k==1:q['changed'][2]['vertices'][1][1]+=0.034
  if k==2:q['changed'][3]['vertices'][0][3]+=.01
  if k==3:q['changed'].append(q['changed'][2])
  try:verify(q)
  except AssertionError:continue
  raise RuntimeError('missed corrupted fixture')
 print('Independent road geometry audit: 8 fixtures passed')
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('input',type=Path,nargs='?');o=a.parse_args()
 if o.input:print(json.dumps(verify(json.loads(o.input.read_text())),indent=2))
 else:smoke()
