"""Architecture-focused held-flight availability for NRCan public COPC; no models."""
import gzip,hashlib,json,sys,subprocess
from pathlib import Path
import numpy as np
from laspy import CopcReader,DecompressionSelection as Selection
from laspy.copc import Bounds

P,R,O=map(Path,sys.argv[1:])
h=lambda x:hashlib.sha256(x).hexdigest()
assert h(P.read_bytes())=='4a61f1b087fbd04b6601fb3d27396fc37137b14c8e3296342996add3f43edd44'
atlas=json.loads((R/'public/world/buildings/index.json').read_bytes());pack=(R/'public/world/buildings/tiles.pack').read_bytes()
assert h(pack)==atlas['sha256']=='538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557'
chunk=next(t for t in atlas['tiles'] if t['id']=='q1200031')
wire=pack[chunk['offset']:chunk['offset']+chunk['bytes']]
assert h(wire)==chunk['sha256']=='11560f74d476f94fecac4bb98299bd989ce89b0ed48d9d5f1a50a84ea4b0c571'
rows=json.loads(gzip.decompress(wire))['features'];assert len(rows)==351
pick={100:rows[100]['footprint'],93:rows[93]['footprint'][38:45]}
assert len(pick[100])==12 and len(rows[93]['footprint'])==60 and len(pick[93])==7
def project(ll):
    p=subprocess.run(['gdaltransform','-s_srs','EPSG:4326','-t_srs','EPSG:2961'],
      input=''.join('%.14f %.14f\n'%tuple(x) for x in ll),check=True,text=True,capture_output=True)
    return np.loadtxt(p.stdout.splitlines(),ndmin=2)[:,:2]
select=Selection.XY_RETURNS_CHANNEL|Selection.CLASSIFICATION|Selection.FLAGS|Selection.POINT_SOURCE_ID|Selection.GPS_TIME
receipts={}
O.mkdir(parents=True,exist_ok=False)
with CopcReader.open(P,decompression_selection=select) as c:
 header=next(v.string for v in c.header.vlrs if v.__class__.__name__=='WktCoordinateSystemVlr')
 assert 'EPSG","2961' in header
 for subject,Q in pick.items():
    A=project(Q)
    q=c.query(Bounds(A.min(0)-2.0,A.max(0)+2.0))
    x,y=np.asarray(q.x),np.asarray(q.y);ds=np.full(x.shape,np.inf)
    inside=np.zeros(x.shape,bool)
    for a,b in zip(A,np.roll(A,-1,axis=0)):
       dx,dy=b-a
       if dy:inside^=((a[1]>y)!=(b[1]>y))&(x<(y-a[1])*dx/dy+a[0])
       s=np.clip(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1)
       ds=np.minimum(ds,np.hypot(x-a[0]-s*dx,y-a[1]-s*dy))
    match=(inside|(ds<=2.0))&(q.classification==6)&(q.return_number==1)&~np.asarray(q.withheld,dtype=bool)&~np.asarray(q.synthetic,dtype=bool)&~np.asarray(q.overlap,dtype=bool)
    keep=np.flatnonzero(match)
    pulse=np.rec.fromarrays([np.asarray(q.X)[keep],np.asarray(q.Y)[keep],np.asarray(q.gps_time)[keep]])
    _,inverse,counts=np.unique(pulse,return_inverse=True,return_counts=True)
    keep=keep[counts[inverse]==1]
    p=np.asarray(q.point_source_id)[keep]; sx,sy=x[keep],y[keep]
    cx,cy=np.floor(sx/4).astype(int),np.floor(sy/4).astype(int);cells=np.column_stack((cx,cy))
    has=lambda m:len(np.unique(cells[m],axis=0))
    inner=inside[keep]&(ds[keep]>1.5)
    ids=np.unique(p)
    possibles=[]
    if len(ids)>1:
      for a in ids:
       t,h0=inner&(p!=a),inner&(p==a)
       if t.sum()>=160 and h0.sum()>=80 and has(t)>=16 and has(h0)>=12:possibles.append((int(h0.sum()),-int(a)))
    if possibles:
      held=-max(possibles)[1];validation=p==held;train=p!=held; mode='flightline-id-proxy'
    else:
      held=None;validation=(cx+2*cy)%4==2
      # Reject every near edge that could put a training point within 1 m
      # of any spatial held block for this exact horizontal grid.
      dx,dy=np.mod(sx,4),np.mod(sy,4);margin=np.zeros(len(keep),bool)
      for u in (-1,0,1):
       for v in (-1,0,1):
        nearx=dx if u==-1 else (4-dx if u==1 else 0)
        neary=dy if v==-1 else (4-dy if v==1 else 0)
        margin|=(((cx+u+2*(cy+v))%4)==2)&(np.hypot(nearx,neary)<=1.)
      train=~validation&~margin;mode='spatial-only'
    assert not (train&validation).any()
    xy=np.column_stack((sx,sy))
    rows={str(int(a)):{'inner':int((inner&(p==a)).sum()),'innerCells':has(inner&(p==a))} for a in ids}
    receipt={'scopeChoice':mode,'heldIdentifier':held,'sourceIds':rows,
      'eligibleEdgeAndInner':len(keep),'trainingInner':int((train&inner).sum()),'heldInner':int((validation&inner).sum()),
      'trainingCells':has(train&inner),'heldCells':has(validation&inner),
      'outerNearBandTraining':int((train&~inner).sum()),'outerNearBandHeld':int((validation&~inner).sum()),
      'outlineXY':A.tolist(),'nativePointCRS':'EPSG:2961','zNotUsedToPartition':True}
    receipts[str(subject)]=receipt
    np.savez(O/(str(subject)+'-partition.npz'),xy=xy,keep=keep,train=train,held=validation,
       inside=inside[keep],distance=ds[keep],sourceID=p)
(O/'receipt.json').write_text(json.dumps({'scope':'Source partition only; no geometry approved or source Z released.','sourceSha256':h(P.read_bytes()),'sites':receipts},indent=2)+'\n')
print(json.dumps(receipts,indent=2))
