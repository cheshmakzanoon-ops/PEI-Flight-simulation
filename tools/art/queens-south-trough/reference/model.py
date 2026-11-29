"""Value-blind capture of fixed 1 m reference sample positions; no network or authority to read elevation."""
from __future__ import annotations
import argparse, collections, hashlib, json, math
from pathlib import Path

import numpy as np
from pyproj import Transformer, network

mesh_pin = '8c241d16ff0ec73fbb8cc6ccf16d4eb4b8096ce15ee6fa6b7f7978a7eaeaf44e'
continuity_pin = '4b69bd34969c5a9fc999afa6ca79669b96e50e16d33402e0c398d4e1f119ce51'
windows_pin = 'bc3725a5881cd3b7f23a09222681addfe7abafca41464084c7ec79e932e0520e'
old_draw_p = 'f453a617c0a55984c5455a9a9eba0376dc3cfc36c9e426693e5bfe7c41b5bd33'
new_draw_p = 'a3d4fa5fb50648060ee1d2598c2696e53ad5095bd97827f9257ad6d0676f8ff4'
words = (1029,1030,1139,1140,1141,1142,1143,1251,1252,1253,1255,1363,1366,1367,1368,1369,1479,1480,1481)
origin = (-3046.515416718781,30013.492613549497)
scale = (76762.59317717304,111161.08375388647)
lift = .12
reference_xy = (2261621,371370)
reference_shape = (108635,197442)
tile_side = 512
native_nodata = -32767.
native_grid = 'EPSG:3979'
bin_grid = 'EPSG:2961'
M = 'proj=pipeline step inv proj=lcc lat_0=49 lon_0=-95 lat_1=49 lat_2=77 x_0=0 y_0=0 ellps=GRS80 step proj=utm zone=20 ellps=GRS80'
R = 'proj=pipeline step inv proj=utm zone=20 ellps=GRS80 step proj=lcc lat_0=49 lon_0=-95 lat_1=49 lat_2=77 x_0=0 y_0=0 ellps=GRS80'
G = ('proj=pipeline step inv proj=lcc lat_0=49 lon_0=-95 lat_1=49 lat_2=77 x_0=0 y_0=0 ellps=GRS80 '
     'step proj=push v_3 step proj=cart ellps=GRS80 step proj=helmert x=-0.991 y=1.9072 z=0.5129 '
     'rx=-0.0257899075194932 ry=-0.0096500989602704 rz=-0.0116599432323421 s=0 convention=coordinate_frame '
     'step inv proj=cart ellps=WGS84 step proj=pop v_3 step proj=unitconvert xy_in=rad xy_out=deg')
window_inset = 1.0
parent_inset = 1.5
# Closed 1 m source square half-diagonal .7071; centre margins use a conservative 1.25 local planar scale bound.
# Four actual transformed corners tested strictly < .90m per accepted pixel in both paths (not used to increase admission).
window_guard_corner_max = .90
source_box_pad = 3.0
MAX_PLAN_CELLS = 5000

def sha(blob):
    return hashlib.sha256(blob).hexdigest()

def check(expr, label):
    if not expr:
        raise ValueError(label)

def normalized(d):
    return (json.dumps(d,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()

def preflight(path, digest):
    b=Path(path).read_bytes()
    check(sha(b)==digest,f'exact original file required: {Path(path).name}')
    return b

def t(g):
    network.set_network_enabled(False)
    return Transformer.from_pipeline(g)

def clip_square(dx, dz, q, ax, az):
    i,j=q%112,q//112
    return np.min(np.vstack((dx-ax[i],ax[i+1]-dx,dz-az[j],az[j+1]-dz)),axis=0)

def barycentric(vertices, x,z):
    """All physical closed intervals adjacent to a sampled point must agree. No projected support padding."""
    p=np.asarray(vertices,dtype=np.float64)
    check(p.ndim==3 and p.shape[1:]==(3,3) and np.isfinite(p).all(),'triangle roster shape')
    a,b,c=np.moveaxis(p,1,0)
    b=b-a;c=c-a
    d=b[:,0]*c[:,2]-b[:,2]*c[:,0]
    check(np.all(d<0),'all fixed terrain half faces wind as original')
    xx=np.asarray(x,dtype=np.float64)[:,None]-a[:,0]
    zz=np.asarray(z,dtype=np.float64)[:,None]-a[:,2]
    u=(xx*c[:,2]-zz*c[:,0])/d
    v=(b[:,0]*zz-b[:,2]*xx)/d
    yes=(u>=-2e-12)&(v>=-2e-12)&(u+v<=1+2e-12)
    check(yes.any(axis=1).all(),'projected centre has no same-parent triangle')
    vals=a[:,1]+u*b[:,1]+v*c[:,1]
    lo=np.min(np.where(yes,vals,np.inf),axis=1)
    hi=np.max(np.where(yes,vals,-np.inf),axis=1)
    check(np.all(hi-lo<2e-8),'two selected faces have incompatible surface heights')
    return vals[np.arange(len(yes)),yes.argmax(axis=1)]

def topology_words(e):
    ans=collections.Counter()
    for a,b,c in e:
        for x,y in ((a,b),(b,c),(c,a)):
            ans[int(x),int(y)]+=1
    return ans

def open_edges(e):
    x=topology_words(e)
    return {k for k,v in x.items() if v==1 and x[k[::-1]]==0}

class MeshPair:
    def __init__(self,where):
        d=Path(where)
        r=json.loads(preflight(d/'INTACT-SOURCE.json',mesh_pin))
        c=json.loads(preflight(d/'CONTINUOUS.json',continuity_pin))
        check(r['origin']==list(origin) and r['words']==list(words) and r['untouchedParents']==12525,'fixed mesh registration')
        check(c['dependency']==mesh_pin and c['coarseGeometryGate'] and c['fixedRows']==19 and c['oldExactRimEdges']==30 and c['intactTriangles']==518,'registered prior geometry audit')
        check(r['hashes']['old']['P']==old_draw_p and r['hashes']['intact']['P']==new_draw_p,'immutable Float32 draw geometry')
        self.cells={}; arrays={}
        for k,sz in [('old',12769),('intact',13014)]:
            fs={'P':3,'N':3,'UV':2,'E':3}
            aa={p:preflight(d/f'{k}-{p}.bin',r['hashes'][k][p]) for p in fs}
            ps={p:np.frombuffer(aa[p],dtype='<f4').reshape(-1,fs[p]) for p in ('P','N','UV')}
            es=np.frombuffer(aa['E'],dtype='<u2').reshape(-1,3)
            check(all(b.shape[0]==sz and np.isfinite(b).all() for b in ps.values()) and es.max()<sz,'valid typed draw attributes')
            check(es.shape==(25088 if k=='old' else 25568,3),'actual old and candidate triangle counts')
            arrays[k]=aa,ps,es
        ro,pO,eO=arrays['old'];rn,pN,eN=arrays['intact']
        check(all(rn[k].startswith(ro[k]) for k in ('P','N','UV')),'retained original prefixes')
        self.xaxis=pO['P'][:113,0].astype(float)
        self.zaxis=pO['P'][::113,2].astype(float)
        self.transform=t(G)
        present={s['cell'][0]+112*s['cell'][1]:s for s in r['scopes']}
        check(tuple(present)==words,'ordered identical 19 owners')
        cursor=0
        Os=[];Ns=[]
        for q in range(112**2):
            oe=eO[2*q:2*q+2]
            if q not in present:
                check(np.array_equal(oe,eN[cursor:cursor+2]),'foreign old owner changed')
                cursor+=2
            else:
                s=present[q];count=s['newCount']//3
                check([s['oldAt'],s['newAt'],s['newCount']%3]==[q*6,cursor*3,0] and count>0,'signed selected subranges')
                ne=eN[cursor:cursor+count]
                self.cells[q]=(pO['P'][oe].astype(float),pN['P'][ne].astype(float))
                Os.extend(oe);Ns.extend(ne);cursor+=count
        check(cursor==len(eN) and open_edges(Os)==open_edges(Ns) and len(open_edges(Ns))==30,'entire exact undivided old perimeter')

    def locality(self,x,y):
        lon,lat=self.transform.transform(x,y,errcheck=True)
        return ((lon+63.2)*scale[0]-origin[0],(46.5-lat)*scale[1]-origin[1])

    def pair(self,q,x,z):
        return np.stack([barycentric(p,x,z)-lift for p in self.cells[q]],axis=1)

def native_tile(row,col):
    return (row//tile_side)*math.ceil(reference_shape[1]/tile_side)+col//tile_side

def positions(windows_raw, mesh):
    """One immutable roster of exact source EPSG3979 row/col, assigned to integer EPSG2961 spatial bins. No elevations."""
    w=json.loads(windows_raw)
    check(sha(windows_raw)==windows_pin and w['sourceReceiptSHA256']==mesh_pin and w['projection']['CRS']==bin_grid,
          'independent 38-window source-free pin')
    check(w['projection']['worldOrigin']==list(origin) and w['projection']['metresPerLongitudeLatitude']==list(scale),'physical world projection pin')
    check(len(w['windows'])==38 and w['cellCount']==3952,'literal two windows/19 parents')
    check([(i['parent'],i['fold'])for i in w['windows']]==[(q,f)for q in words for f in ('A','B')],'window order')
    inv=t(R);forward=t(M);total_set=set(); bins=set(); planned=[]; rows=[]; native_corners_max=0.; game_corners_max=0.
    seen_bins={}
    for j,o in enumerate(w['windows']):
        q=o['parent'];sx,sy,ex,ey=o['box']
        width=12 if o['fold']=='A' else 8
        check(all(type(x) is int for x in o['box']) and ex-sx==ey-sy==width
            and o['wholeCellCount']==width**2 and o['conservativeSourcePerimeterClearanceM']>=8.6,'whole exact original metric box')
        cx,cy=inv.transform([sx,ex,ex,sx],[sy,sy,ey,ey],errcheck=True)
        cols=np.arange(math.floor(min(cx)-reference_xy[0]-source_box_pad),
            math.ceil(max(cx)-reference_xy[0]+source_box_pad),dtype=np.int32)
        row=np.arange(math.floor(reference_xy[1]-max(cy)-source_box_pad),
            math.ceil(reference_xy[1]-min(cy)+source_box_pad),dtype=np.int32)
        row,col=(a.flatten() for a in np.meshgrid(row,cols,indexing='ij'))
        check(np.all((row>=0)&(row<reference_shape[0])&(col>=0)&(col<reference_shape[1])),'fixed original COG raster extent')
        x=reference_xy[0]+col+.5;y=reference_xy[1]-row-.5
        u,v=forward.transform(x,y,errcheck=True)
        m=(u>=sx+window_inset)&(u<=ex-window_inset)&(v>=sy+window_inset)&(v<=ey-window_inset)
        row,col,x,y,u,v=(x[m] for x in (row,col,x,y,u,v))
        gx,gz=mesh.locality(x,y);clear=clip_square(gx,gz,q,mesh.xaxis,mesh.zaxis)
        check(len(row)>0 and np.min(clear)>parent_inset,'unchanged assigned parent and 1.5m centre margin')
        local_res=1e20
        for dx,dy in ((-.5,-.5),(-.5,.5),(.5,-.5),(.5,.5)):
            a,b=forward.transform(x+dx,y+dy,errcheck=True);aa,bb=mesh.locality(x+dx,y+dy)
            dep=np.max(np.hypot(a-u,b-v));dep2=np.max(np.hypot(aa-gx,bb-gz))
            check(dep<window_guard_corner_max and dep2<window_guard_corner_max,'unexpected closed source corner footprint')
            native_corners_max=max(native_corners_max,float(dep));game_corners_max=max(game_corners_max,float(dep2))
            check(np.all((a>sx)&(a<ex)&(b>sy)&(b<ey)),'closed source pixel touches disjoint window boundary')
            reserve=clip_square(aa,bb,q,mesh.xaxis,mesh.zaxis)
            check(np.all(reserve>.5),'closed source pixel touches old parent rim')
            local_res=min(local_res,float(np.min(reserve)))
        ii=np.floor(u).astype(np.int32);jj=np.floor(v).astype(np.int32)
        keys={(int(a),int(b)) for a,b in zip(ii,jj)}
        planned.append({'window':j,'parent':q,'fold':o['fold'],'qualifiedNativeCells':len(row),
            'eligibleMetricBins':len(keys),'nominalWholeWindowBins':width**2,
            'minOldGameParentCornerInsetM':round(local_res,9)})
        for a,b,e,n in zip(row,col,ii,jj):
            rc=(int(a),int(b));en=(int(e),int(n))
            check(rc not in total_set and seen_bins.setdefault(en,j)==j,'duplicate native row/col or cross-window metric cell')
            total_set.add(rc);bins.add(en);rows.append([rc[0],rc[1],en[0],en[1],j])
    blocks=sorted({native_tile(a,b)for a,b,_,_,_ in rows})
    check(1500 < len(rows)<=MAX_PLAN_CELLS and 1500<len(bins)<=3952 and 1<=len(blocks)<=4,'bounded registry density and compressed scope')
    return {'schema':1,'geometrySHA256':mesh_pin,'independentWindowsSHA256':windows_pin,
            'nativeCRS':native_grid,'metricCellsCRS':bin_grid,'horizontalPipelines':{'metric':M,'reverseMetric':R,'game':G},
            'nativeCornerOrigin':list(reference_xy),'nativeRowsColumns':list(reference_shape),
            'nativeTileSide':tile_side,'maxContributingBlocks':4,'compressedBlockOrdinals':blocks,
            'wholePixelWindowCentreInsetM':window_inset,'parentCentreInsetM':parent_inset,
            'maxClosedCornerDisplacementsM':[round(native_corners_max,9),round(game_corners_max,9)],
            'rowSchema':['nativeRow','nativeColumn','metricEasting1mBin','metricNorthing1mBin','windowOrdinal'],
            'uniqueNativeCells':len(rows),'uniqueMetricBins':len(bins),'windows':planned,'rows':sorted(rows)}

def predictions(plan,mesh):
    row=np.array(plan['rows'],dtype=np.int32)
    check(row.shape==(plan['uniqueNativeCells'],5) and row.shape[0]>0,'model+reference exactly one row')
    out=np.empty((len(row),2),dtype=np.float64)
    x=reference_xy[0]+row[:,1]+.5;y=reference_xy[1]-row[:,0]-.5
    gx,gz=mesh.locality(x,y)
    for w in plan['windows']:
        q=w['parent'];r=row[:,4]==w['window']
        check(r.sum()==w['qualifiedNativeCells'] and np.all(clip_square(gx[r],gz[r],q,mesh.xaxis,mesh.zaxis)>parent_inset),
        'same row, physically located mesh guard')
        out[r]=mesh.pair(q,gx[r],gz[r])
    check(np.isfinite(out).all(),'all independent elevation intersections finite')
    return out

def contact_depth_lattice(U,V,word,selected):
    i,j=word%112,word//112
    D=np.full(len(U),.5,dtype=np.float64)
    for y in range(j-1,j+2):
        for x in range(i-1,i+2):
            if x+112*y not in selected:
                X=np.maximum(0.,np.maximum(x-U,U-x-1));Z=np.maximum(0.,np.maximum(y-V,V-y-1))
                D=np.minimum(D,np.hypot(X,Z))
    return D

def strata_flags(plan,mesh):
    a=np.asarray(plan['rows'],dtype=np.int32)
    x=reference_xy[0]+a[:,1]+.5;y=reference_xy[1]-a[:,0]-.5
    x,z=mesh.locality(x,y); flags=np.zeros(len(a),dtype=np.uint8);allowed=set(words)
    for w in plan['windows']:
        r=a[:,4]==w['window'];q=w['parent'];i,j=q%112,q//112
        U=i+(x[r]-mesh.xaxis[i])/(mesh.xaxis[i+1]-mesh.xaxis[i])
        V=j+(z[r]-mesh.zaxis[j])/(mesh.zaxis[j+1]-mesh.zaxis[j])
        flags[r]=np.where(contact_depth_lattice(U,V,q,allowed)==.5,1,2)
    check(np.all((flags==1)|(flags==2)),'no unresolved planned contact support role')
    return flags

def strata_summary(plan,flags):
    from collections import Counter
    keys={}
    for (_,_,e,n,_),v in zip(plan['rows'],flags,strict=True):
        keys[e,n]=keys.get((e,n),0)|int(v)
    c=Counter(keys.values());b=Counter(map(int,flags))
    return {'nativeCentreFlagsSHA256':sha(flags.tobytes()),
            'plannedNativeCentres':{'core':b[1],'taper':b[2]},
            'plannedUniqueMetricBins':{'core':c[1],'taper':c[2],'mixed':c[3]},
            'classification':
            'Actual normalized old parent local grid contact distance. d=min(0.5, distance to any outside closed cell in 3x3); core iff d=0.5, taper otherwise. Label each occupied EPSG2961 bin using all planned centres before NoData, mixed for both support roles.'}

if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('meshes',type=Path);p.add_argument('windows',type=Path)
    a=p.parse_args()
    doc=positions(preflight(a.windows,windows_pin),MeshPair(a.meshes))
    print(normalized(doc).decode().strip())
