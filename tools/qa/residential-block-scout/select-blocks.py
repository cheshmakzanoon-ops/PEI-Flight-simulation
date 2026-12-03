#!/usr/bin/python3
"""Exact 2-D map evidence, no projection, runtime, height source, or fetching."""
from collections import Counter,defaultdict
from hashlib import sha256
from itertools import chain,pairwise
import json,math,sys
from pathlib import Path
from osgeo import ogr
ogr.UseExceptions()
D=Path(__file__).resolve().parent
PB=(D/'PRELOCK.json').read_bytes()
def h(b):return sha256(b).hexdigest()
P=json.loads(PB); r=P['road']; g=P['group']
S=json.load(sys.stdin)
assert S['prelocked']==h(PB) and S['rootPins']==P['input'] and S['sourceRoster']==P['expected']
assert S['roleCounts']['house']==len(S['typedRows'])==632 and S['roadsOriginalCount']==19465
def v(a,b):return (b[0]-a[0],b[1]-a[1])
def dot(a,b):return a[0]*b[0]+a[1]*b[1]
def area2(a,b):return a[0]*b[1]-a[1]*b[0]
def d(a,b):return math.dist(a,b)
def plus(a,b,t):return (a[0]+b[0]*t,a[1]+b[1]*t)
def gpoly(rr):
    p=ogr.Geometry(ogr.wkbPolygon);z=ogr.Geometry(ogr.wkbLinearRing)
    for a,b in rr:z.AddPoint_2D(a,b)
    z.CloseRings();p.AddGeometry(z);return p
def line(rr):
    z=ogr.Geometry(ogr.wkbLineString)
    for a,b in rr:z.AddPoint_2D(a,b)
    return z
def edges(t):
    def cell(x):return math.floor(x/64)
    return ((i,j)for i in range(cell(t[0]),cell(t[2])+1) for j in range(cell(t[1]),cell(t[3])+1))
def around(p,b):
    x,z=p;return (x-b,z-b,x+b,z+b)
def box(q,p):
    return (min(q[0],p[0]),min(q[1],p[1]),max(q[0],p[0]),max(q[1],p[1]))
roadGrid=defaultdict(set)
RR={a['id']:a for a in S['roadQ']}
E={}
for a in RR.values():
    s=0.0
    for i,(q,p) in enumerate(pairwise(a['p'])):
        t=v(q,p); l=math.hypot(*t)
        if l>0:
            k=(a['id'],i)
            E[k]=(q,p,t,l,s,line([q,p]))
            for c in edges(box(q,p)):roadGrid[c].add(k)
        s+=l
    a['totalM']=s
def edge_keys(p,b):return set(chain.from_iterable(roadGrid.get(c,()) for c in edges(around(p,b))))
def project(p,key):
    a,_,v1,l,s,_=E[key];t=dot(v(a,p),v1)/l;lateral=area2(v1,v(a,p))/l
    q=plus(a,v1,min(max(t,0),l)/l)
    return (d(p,q),s+min(max(t,0),l),lateral,q,t)
def match(p,keys):
    m={}
    for key in keys:
        d0,s,sd,q,t=project(p,key);k=key[0];e=(d0,key,s,sd,q,t)
        if k not in m or e[:2]<m[k][:2]:m[k]=e
    return sorted(m.values(),key=lambda u:u[:2])
def round7(x):return round(x,7)
def compare_poly(p,q):
    dst=p.Distance(q)
    if dst<1e-8 and p.Intersects(q):return max(0,p.Intersection(q).GetArea()),dst
    return 0.0,dst
B=defaultdict(list);W={}
for a in S['neighborRows']:
    shape=gpoly(a['p'])
    W[a['id']]={**a,'shape':shape,'area':shape.GetArea()}
    for cell in edges(around(a['c'],0)):B[cell].append(a['id'])
assert len(W)==len(S['neighborRows'])
def neighbors(p,b):
    for k in chain.from_iterable(B.get(c,())for c in edges(around(p,b))):
        if d(W[k]['c'],p)<=b:yield W[k]
def row_meters(p,e,s):
    seg=E[e]; return plus(seg[0],seg[2],(s-seg[4])/seg[3])
def interval(road,lo,hi):
    pts=RR[road]['p'];out=[]
    for i in range(len(pts)-1):
        k=(road,i)
        if k not in E:continue
        s=E[k][4];t=s+E[k][3]
        a,b=max(s,lo),min(t,hi)
        if b-a<=1e-7:continue
        out.append((k,row_meters(pts,k,a),row_meters(pts,k,b)))
    assert out and abs(sum(d(p,q) for _,p,q in out)-(hi-lo))<.00001
    return out
valid={}; rejection=Counter(); specific=defaultdict(list)
def reject(row,reason):rejection[reason]+=1;specific[reason].append(row['id'])
for a in S['typedRows']:
    if a['knownProtection']:
        reject(a,'knownRegisteredHoldOrArt');continue
    u=a['plan'];c=a['center'];qid=a['id']; shape=gpoly(u)
    if not shape.IsValid() or a['hasHoles'] or len(u)<4 or shape.GetArea()<34:
        reject(a,'nonSimplePlanOrArea');continue
    if any(not q['shape'].IsValid() or compare_poly(shape,q['shape'])[0]>.05 for q in neighbors(c,48)
           if q['id']!=qid and q['area']>=34 and q['shape'].GetEnvelope()[0]<=shape.GetEnvelope()[1]
           and q['shape'].GetEnvelope()[1]>=shape.GetEnvelope()[0] and q['shape'].GetEnvelope()[2]<=shape.GetEnvelope()[3]
           and q['shape'].GetEnvelope()[3]>=shape.GetEnvelope()[2]):
        reject(a,'competingOriginalPlanOverlap');continue
    opts=match(c,edge_keys(c,42))
    if not opts or not r['nearestRoadMinM']<=opts[0][0]<=r['nearestRoadMaxM'] or RR[opts[0][1][0]]['flags']!=r['flags']:
        reject(a,'noNearestSignedPavedLocal');continue
    dc,k,st,side,p,t=opts[0]; nrn=k[0]
    if min(st,RR[nrn]['totalM']-st)<r['sameRoadEndClearanceM'] or min(abs(side),dc)<r['nearestRoadMinM']-.05:
        reject(a,'roadEndpointOrSideAmbiguous');continue
    alt=opts[1] if len(opts)>1 and opts[1][0]<=42 else None
    if alt and alt[0]-dc<r['otherRoadMarginM']:
        reject(a,'competingRoadFrontage');continue
    parts=[E[nrn,i][5] for i in range(len(RR[nrn]['p'])-1) if (nrn,i)in E and
           shape.GetEnvelope()[1]+4>E[nrn,i][5].GetEnvelope()[0] and shape.GetEnvelope()[0]-4<E[nrn,i][5].GetEnvelope()[1] and
           shape.GetEnvelope()[3]+4>E[nrn,i][5].GetEnvelope()[2] and shape.GetEnvelope()[2]-4<E[nrn,i][5].GetEnvelope()[3]]
    if min((shape.Distance(e)for e in parts), default=9)<r['nearestOutlineMinM']:
        reject(a,'planCrossesOrTouchesRoad');continue
    sgn=math.copysign(1,sum(area2(v(c,p),v(c,q))for p,q in pairwise(u+[u[0]])))
    use=[]
    for i,(p0,p1) in enumerate(pairwise(u+[u[0]])):
        x,z=v(p0,p1);m=(.5*(p0[0]+p1[0]),.5*(p0[1]+p1[1]));l=math.hypot(x,z)
        if l<r['exactFaceMinM']:continue
        f,sm,side0,near,t0=project(m,k)
        if f<.001 or f>r['frontageMaxEndDistanceM'] or side*side0<=0 or max(project(p0,k)[0],project(p1,k)[0])>r['frontageMaxEndDistanceM']:continue
        nx,nz=sgn*z/l,-sgn*x/l
        alignment=dot((nx,nz),v(m,near))/f
        if alignment>=r['faceTowardAxisMin']:use.append((l*alignment,l,alignment,-i))
    if not use:
        reject(a,'noSourceRoadwardFace');continue
    _,l,dotf,edge=max(use)
    valid[qid]={**a,'shape':shape,'road':nrn,'edge':k[1],'side':1 if side>0 else -1,
        'setback':dc,'station':st,'closest':p,'otherDistance':None if not alt else alt[0],
        'otherRoad':None if not alt else alt[1][0],'frontEdge':-edge,'edgeLen':l,'faceAlignment':dotf}
assert len(valid)+sum(rejection.values())==632
routes=defaultdict(list)
for a in valid.values():routes[a['road'],a['side']].append(a)
edgeReject=Counter()
def test_link(a,b):
    if a['station']>b['station']:a,b=b,a
    cspace=b['station']-a['station']
    if not g['stationStepMinM']<=cspace<=g['stationStepMaxM']:return 'stationStep'
    if abs(a['setback']-b['setback'])>g['adjacentSetbackDeltaMaxM']:return 'setbackDrift'
    gap=a['shape'].Distance(b['shape'])
    if not g['planGapMinM']<=gap<=g['planGapMaxM']:return 'originalPlanGap'
    nrn=a['road']; parts=interval(nrn,a['station'],b['station'])
    turns=[]; overlaps=[]
    for k,p,q in parts:
        col=E[k]
        t=col[2]; den=col[3]; turns.append((t[0]/den,t[1]/den))
        seg=line([p,q])
        m=g['competingRoadToIntervalM']
        for c in edges(box((min(p[0],q[0])-m,min(p[1],q[1])-m),(max(p[0],q[0])+m,max(p[1],q[1])+m))):
            for key in roadGrid.get(c,()):
                if key[0]!=nrn and seg.Distance(E[key][5])<=g['competingRoadToIntervalM']:return 'otherSignedRoadWithinInterval'
    if any(dot(x,y)<g['tangentDotMin']for x in turns for y in turns):return 'sharpCenterlineBend'
    radius=65; near={h['id']:h for h in chain(neighbors(a['center'],radius),neighbors(b['center'],radius))}
    blockers=[]
    for h in near.values():
        if h['id'] in (a['id'],b['id']) or h['area']<g['blockerMinAebAreaM2']:continue
        options=[]
        for key,p,q in parts:
            w=v(p,q); length=math.hypot(*w); delta=v(p,h['c'])
            t=dot(delta,w)/length
            point=plus(p,w,min(max(t,0),length)/length)
            d0,st,_,xy,f=project(point,key)
            options.append((d(h['c'],point),st,area2(w,delta)/length))
        dist,st,side=min(options)
        if a['station']+g['blockerEndToleranceM']<st<b['station']-g['blockerEndToleranceM'] and side*a['side']>0 and            g['blockerMinSetbackM']<=dist<=max(a['setback'],b['setback'])+g['blockerSetbackExtraM']:
            blockers.append(h['id'])
    if blockers:return 'substantialInterveningOldFootprint'
    return {'centreStepM':round7(cspace),'exactPlanGapM':round7(gap),
      'roadVertexBracket':[parts[0][0][1],parts[-1][0][1]],'testedOtherCenterlineM':g['competingRoadToIntervalM'],
      'interveningSubstantialOwnerCount':len(blockers),'nearbySignedOwnerWitnessCount':len(near)}
rank=[]
for (road,side),listrows in routes.items():
    cand=sorted(listrows,key=lambda a:(a['station'],a['id']))
    links=[]
    for a,b in pairwise(cand):
        why=test_link(a,b)
        if isinstance(why,str):edgeReject[why]+=1
        links.append(why)
    for i in range(len(cand)):
        for n in range(g['minMembers'],g['maxMembers']+1):
            sub=cand[i:i+n]
            u=links[i:i+n-1]
            if len(sub)<n or any(isinstance(j,str)for j in u):continue
            run=sub[-1]['station']-sub[0]['station']
            if run>g['maxRunStationM']:continue
            center=tuple(sum(x['center'][k] for x in sub)/n for k in range(2))
            worst=max(j['exactPlanGapM']for j in u);iou=min(x['iou']for x in sub)
            score=(-n,worst,-iou,run,road,side,tuple(x['id'] for x in sub))
            rank.append((score,road,side,sub,u,center))
rank.sort(key=lambda k:k[0]); groups=[]
seenRoads=set(); seenOwners=set(); centers=[]
for score,road,side,sub,links,center in rank:
    if road in seenRoads or any(d(center,c)<g['distinctGroupCentreMinM']for c in centers) or any(a['id']in seenOwners for a in sub):continue
    seenRoads.add(road);centers.append(center);seenOwners.update(a['id'] for a in sub)
    rr=RR[road]
    group={'rank':len(groups)+1,'roadOrdinal':road,'roadFlags':rr['flags'],'signedNRNRowSpan':rr['packSpan'],'signedNRNRowSHA256':rr['sha256'],
          'signedNRNLineWGS84':rr['w'],'signedStreetSideInWgsOrder':side,'centreWorldXZ':center,
          'runStationM':round7(score[3]),'minAdjacentIoU':-score[2],'worstExactPlanGapM':score[1],'members':[],'links':links,
          'optics':'not scored; no tested neutral 1x view or admission'}
    for a in sub:
        group['members'].append({'id':a['id'],'typedRole':a['kind'],'typedSourceKind':a['mapsourceKind'],'datedOsmMappedId':a['mappedID'],
          'typedIoU':a['iou'],'typedBidirectionalCoverage':a['coverage'],'typedCentreOffsetM':a['offsetM'],
          'signedQ':S['checkedTiles'][a['tile']],'wgs84ExactStockFootprint':a['footprintWGS84'],'originalRecordCompactSHA256':a['recordSHA'],
          'atlasNominalHeightNotMeasuredM':a['heightM'],'exactCandidateOutlineAreaM2':round7(a['shape'].GetArea()),
          'roadSegmentIndex':a['edge'],'stationFromSignedRoadStartM':round7(a['station']),'oldOutlineCentreSetbackM':round7(a['setback']),
          'nearestPavementCompetitorOrdinal':a['otherRoad'],'nearestCompetingCenterlineM':None if a['otherDistance']is None else round7(a['otherDistance']),
          'roadwardOldOutlineEdge':a['frontEdge'],'roadwardOldOutlineEdgeM':round7(a['edgeLen']),'roadwardNormalDot':round7(a['faceAlignment'])})
    groups.append(group)
    if len(groups)>=g['maxOutputGroups']:break
report={'status':'GEOMETRY-SHORTLIST-NO-NATIVE' if groups else 'HOLD-NO-QUALIFYING-CONNECTED-GROUP','publishedMain':P['publishedMain'],
 'frozenProtocol':h(PB),'roleCountScanned':len(S['typedRows']),'verifiedRoleRows':S['sourceRoster']['roleRows'],'houseBearingSourceTiles':len({x['tile']for x in S['typedRows']}),
 'hashedAebNeighborChunks':len(S['checkedTiles']),'nearbyAebRecordsCheckedOrAvailableForBlockers':len(W),
 'checkedSignedNearbyRoads':len(RR),'rowsWithOneRoadwardFace':len(valid),'knownRejectionCounts':dict(rejection),
 'knownProtectionAudit':[{'id':a['id'],'reason':a['knownProtection']}for a in S['typedRows']if a['knownProtection']],
 'adjacentRoadLinksRejected':dict(edgeReject),'qualifyingSequentialWindows':len(rank),'groups':groups,
 'checkedStaticReleaseDependencies':S['sourceFileDigests'],'sourcePins':S['rootPins'],
 'authorityLimit':'Dated ODbL role and signed AEB/NRN location only. Do not infer addresses, current tenure, material, roof form or walls from plan. A roadward outline edge is not confirmed entry/front facade. The NRN pole is a centreline not width, roadside access, curb or measured actual pavement. No new paths, rail, collision changes, LiDAR or render.'}
print(json.dumps(report,indent=2,sort_keys=True,allow_nan=False))
