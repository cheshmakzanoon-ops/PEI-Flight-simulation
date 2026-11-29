"""Read original author medians one time from exact local compressed ranges."""
import argparse, importlib.util, json, math, sys
from collections import defaultdict
from pathlib import Path
import numpy as np
spec=importlib.util.spec_from_file_location('transport_one',Path(__file__).with_name('transport-one.py'))
t=importlib.util.module_from_spec(spec);sys.modules[spec.name]=t;spec.loader.exec_module(t)
FIELDS=('return_number','number_of_returns','classification','synthetic','withheld','overlap','point_source_id','scanner_channel')
TARGET=np.array((1,1,6,0,0,0))
FITTER='be5b420da6e6faa31a277c8b6228a82d8621c142a184aeaf451517885842a205'
def author_groups(pts, allowed):
    gps=np.asarray(pts.gps_time,np.float64)
    bits=gps.view(np.uint64)
    flags=np.column_stack([np.asarray(getattr(pts,k),np.int64) for k in FIELDS])
    ixxy=np.column_stack((np.asarray(pts.X,np.int64),np.asarray(pts.Y,np.int64)))
    xy=np.column_stack((np.asarray(pts.x),np.asarray(pts.y)))
    stable=np.isfinite(gps)&np.all(np.isfinite(xy),axis=1)
    assert np.all(np.isfinite(xy))
    good=stable&np.all(flags[:,:6]==TARGET,axis=1)
    binxy=np.floor(xy*2).astype(np.int64)
    # Compare absolute native coordinates, not a subtracted large UTM
    # ordinate. One conservative ULP inward prevents roundoff at an
    # exactly .01/.49 historical cell boundary from admitting that pulse.
    lo=np.nextafter(.5*binxy+.01,np.inf)
    hi=np.nextafter(.5*binxy+.49,-np.inf)
    strict=np.all((xy>=lo)&(xy<=hi),axis=1)
    def lid(i):
        return int(flags[i,6]),int(flags[i,7]),int(bits[i])
    nominated={}
    for i in np.flatnonzero(good & strict):
        ij=tuple(map(int,binxy[i]))
        if ij in allowed:
            nominated[lid(i)]=i
    duplicate=defaultdict(list)
    for i in np.flatnonzero(np.isfinite(gps)):
        a=lid(i)
        if a in nominated:
            duplicate[a].append(i)
    for a,inds in sorted(duplicate.items()):
        old=nominated[a]
        q=np.asarray(inds)
        if not good[q].all() or not np.all(ixxy[q]==ixxy[old]) or not np.all(flags[q]==flags[old]):
            continue
        ij=tuple(map(int,binxy[old]))
        assert ij in allowed
        yield ij,inds,xy[old]

def extract(split,cache,cache_sha):
 from laspy.copc import CopcReader
 assert not (cache/'AUTHOR-ONE-TIME').exists() and not (cache/'AUTHOR-ONLY.json').exists()
 assert t.H(split)==t.SPLIT and t.H(Path(__file__).with_name('fit-author.py'))==FITTER
 p=cache/'TRANSPORT.private.json';assert t.H(p)==cache_sha
 receipt=t.J(p)
 assert receipt['selection']==t.SPLIT and receipt['independentStock']==t.INDEPENDENT
 assert receipt['openedElevations'] is False and receipt['heldValuesRead'] is False and receipt['combinedIncludingPrior']<=5_000_000
 allowed=set(map(tuple,t.J(split)['gridHalfMetres']['author']));assert len(allowed)==36
 nodes=[t.Node(*a)for a in receipt['originalCompressedLeavesOnly']]
 assert nodes and all(t.proper(a,receipt['sourceMetadata']['dataStart'])for a in nodes)
 with t.ByteWindow(cache,False,t.SPLIT) as raw:
  with CopcReader(raw,close_fd=False,http_num_threads=1,decompression_selection=t.selection(False))as rr:
   source=rr._fetch_and_decompress_points_of_nodes(nodes)
  groups=list(author_groups(source,allowed))
  with (cache/'AUTHOR-ONE-TIME').open('x')as f:f.write(FITTER+'\n'+cache_sha+'\n')
  raw.seek(0)
  with CopcReader(raw,close_fd=False,http_num_threads=1,decompression_selection=t.selection(True))as rr:
   points=rr._fetch_and_decompress_points_of_nodes(nodes)
 for k in ('X','Y','gps_time',*FIELDS):
  assert np.array_equal(np.asarray(getattr(source,k)),np.asarray(getattr(points,k)),equal_nan=True)
 samples=defaultdict(list)
 for (i,j),duplicates,xy in groups:
  assert (i,j) in allowed
  Z={int(points.Z[k])for k in duplicates}
  if len(Z)!=1:continue # Reject conflicting physical pulse.
  z=float(Z.pop()*points.scales[2]+points.offsets[2])
  if math.isfinite(z):samples[i,j].append((float(xy[0]),float(xy[1]),z))
 rows=[]
 for (i,j),values in sorted(samples.items()):
  x,y,z=map(float,np.median(values,axis=0))
  assert .5*i+.01<x<.5*i+.49 and .5*j+.01<y<.5*j+.49
  rows.append([i,j,x,y,z])
 out=cache/'AUTHOR-ONLY.json'
 t.dumping(out,{'schema':'souris-roof-author-v1','selectionSHA256':t.SPLIT,'author':rows})
 print(json.dumps({'authorBins':len(rows),'packetSHA256':t.H(out),'newNetworkBytes':0,
  'heldOrReservedValuesExamined':False,'holdoutDecodedFormatInternalOnly':True}))
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('split',type=Path);p.add_argument('cache',type=Path);p.add_argument('cache_sha')
 a=p.parse_args();extract(a.split,a.cache,a.cache_sha)
