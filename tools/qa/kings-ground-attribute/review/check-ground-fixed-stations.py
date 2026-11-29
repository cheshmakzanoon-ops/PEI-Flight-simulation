#!/usr/bin/env python3
"""Independent source-attribution transects for the held Kings ground-edge clue.

Input adapter retains the exact old triangles selected from authenticated
native position/index buffers and both opposed original per-side masks.
This checker never nominates a different camera, year, station, or threshold.
"""
import argparse,hashlib,importlib.util,json,math
from pathlib import Path
import numpy as np
from PIL import Image

H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
J=lambda p:json.loads(p.read_bytes())
AUTHORITY='ae4fdf89f7bf00c27fd9ff0bc13574512ceedd684d9bcc17041055f21e655d2c'
COLS=1200;ROWS=760
X_AXIS=79209.40083469571
NORTH=9499.219884423118
METRES_PER_X_TEXEL=9.520360677247046
METRES_PER_Z_TEXEL=9.158157468359994
TRANSECTS=tuple(np.linspace(6.50,10.75,12).tolist())
DX=(-.35,-.15,.15,.35)
MAGENTA=np.array([255,-255,255],np.int16)
LUMA=np.array([.2126,.7152,.0722])
_card=importlib.util.spec_from_file_location('bounded_old_card',Path(__file__).with_name('projected-stock-card.py'))
_c=importlib.util.module_from_spec(_card);_card.loader.exec_module(_c)

def shas(right):return isinstance(right,str) and len(right)==64 and all(x in '0123456789abcdef' for x in right)

def image(path):
    a=np.asarray(Image.open(path).convert('RGBA'))
    assert a.shape==(ROWS,COLS,4) and a.dtype==np.uint8
    return a

def absolute(path,reference):
    t=path.joinpath(reference)
    assert not Path(reference).is_absolute() and t.resolve().is_relative_to(path.resolve())
    return t

def input_images(meta,raw):
    keys=('old','off','restored','westA','westB','eastA','eastB','texture')
    has_base='base' in meta['images']
    assert set(meta['images'])==set(keys)|({'base'} if has_base else set())
    result={}
    for key,entry in meta['images'].items():
        p=absolute(raw,entry['file']);rgb=image(p)
        assert H(p)==entry['pngSHA256']
        for arr,field in ((rgb,'rgbaTopDownSHA256'),(rgb[::-1],'rgbaBottomUpSHA256')):
            assert hashlib.sha256(arr.tobytes()).hexdigest()==entry[field]
        result[key]=rgb
    ref=result['old'];assert all(np.array_equal(q[:,:,3],ref[:,:,3]) for q in result.values())
    assert np.array_equal(ref,result['off']) and np.array_equal(ref,result['restored'])
    return result

def preserve_result(arm,rgb):
    a,b=(rgb[arm+k].astype(np.int16) for k in ('A','B'))
    d=a[:,:,:3]-b[:,:,:3]
    return (d==MAGENTA).all(-1),np.any(d!=0,axis=-1)

def actual_geometry(meta,side):
    row=meta['geometry'][side]
    if side=='west':assert row['tile']=='28-13'
    if side=='east':assert row['tile']=='29-13'
    assert row['n']==112 and all(shas(row[k]) for k in ('positionSHA256','indexSHA256','uvSHA256','oldLinkedProgramSHA256'))
    M=np.asarray(row['worldMatrix'],np.float64).reshape(4,4,order='F')
    assert np.array_equal(M[:3,:3],np.eye(3)) and np.array_equal(M[3,:],[0,0,0,1]) and M[1,3]==0
    if 'worldTriSubsetFromAttestedDraw' in row:
        p=np.asarray(row['worldTriSubsetFromAttestedDraw'],np.float64);assert p.ndim==3 and p.shape[1:]==(3,3) and np.isfinite(p).all()
        assert 0<len(p)<=48
        local=p-M[:3,3];assert np.max(abs(local.astype('<f4').astype('f8')-local))<1e-10
        return p
    a=np.asarray(row['positionsLocalF32'],np.float64);f=np.asarray(row['indices'],np.int64)
    assert a.ndim==2 and a.shape[1]==3 and f.ndim==2 and f.shape[1]==3 and (f>=0).all() and (f<len(a)).all()
    assert np.isfinite(a).all() and np.array_equal(a,a.astype('<f4').astype('f8'))
    assert (len(a),len(f))==(113**2,112**2*2)
    assert hashlib.sha256(a.astype('<f4').tobytes()).hexdigest()==row['positionSHA256']
    assert hashlib.sha256(f.astype('<u2').tobytes()).hexdigest()==row['indexSHA256']
    return (a+M[:3,3])[f]

def exact_ground_support(tris,matrix,native):
    xy=np.argwhere(native)[:,[1,0]];good=np.zeros(len(xy),bool)
    W=METRES_PER_X_TEXEL*1.25;Z0=NORTH+METRES_PER_Z_TEXEL*5;Z1=NORTH+METRES_PER_Z_TEXEL*11
    for tri in tris:
        world=list(tri)
        for axis,a,b in ((0,X_AXIS-W,X_AXIS+W),(2,Z0,Z1)):
            world=_c.clip(world,lambda p:p[axis]-a) if world else []
            world=_c.clip(world,lambda p:b-p[axis]) if world else []
        if len(world)<3:continue
        points=[matrix@np.r_[v,1] for v in world]
        for j in range(3):
            for d in (-1,1):
                points=_c.clip(points,lambda p:p[3]+d*p[j]) if points else []
        if len(points)<3:continue
        p=np.asarray(points);uv=(1.+p[:,:2]/p[:,3,None]*[1,-1])*[COLS/2,ROWS/2]
        orient=np.sum(uv[:,0]*np.roll(uv[:,1],-1)-uv[:,1]*np.roll(uv[:,0],-1))
        if orient<0:uv=uv[::-1]
        good|=_c.intersects(uv,xy)
    return int((~good).sum())

def sample_geometry(tri, x, z):
    p=tri[:,:,[0,2]];v=p[:,1]-p[:,0];w=p[:,2]-p[:,0];d=np.array([x,z])-p[:,0]
    den=v[:,0]*w[:,1]-v[:,1]*w[:,0]
    eligible=abs(den)>1e-9
    u=(d[:,0]*w[:,1]-d[:,1]*w[:,0])/np.where(eligible,den,1)
    t=(v[:,0]*d[:,1]-v[:,1]*d[:,0])/np.where(eligible,den,1)
    eligible &= (u>=-1e-10)&(t>=-1e-10)&(u+t<=1+1e-10)
    if not eligible.any():return None
    ids=np.flatnonzero(eligible);y=tri[ids,0,1]+u[ids]*(tri[ids,1,1]-tri[ids,0,1])+t[ids]*(tri[ids,2,1]-tri[ids,0,1])
    assert np.ptp(y)<=1e-8
    return [x,float(y[0]),z]

def screen_coordinate(M,pt):
    c=M@np.r_[pt,1]
    assert np.isfinite(c).all()
    if c[3]<=0 or np.max(np.abs(c[:3]))>=c[3]:return None
    sx=(1.+c[0]/c[3])*.5*COLS;sy=(1.-c[1]/c[3])*.5*ROWS
    if 0<=sx<COLS and 0<=sy<ROWS:return math.floor(sx),math.floor(sy)
    return None

def excess(stations):
    """Four west→east literal coded RGB observations; floating luma arithmetic only."""
    a,b,c,d=np.asarray(stations)@LUMA
    return float(c-b-.75*((b-a)+(d-c)))

def summarize(rows,has_base):
    items=[v for v in rows if v['valid']]
    result={'qualified':len(items),'minimum8':len(items)>=8,'allFixed':len(rows)==12}
    if not items:return {**result,'directContributes':False,'baseSupportsIsolatedCause':False}
    old=np.asarray([x['J']['old'] for x in items]);detail=np.asarray([x['J']['texture'] for x in items]);
    old_j,detail_j=np.median(old),np.median(detail)
    a=float(np.mean(np.sign(old)*np.sign(detail)>0))
    causal=len(items)>=8 and abs(old_j)>=3 and abs(detail_j)>=2 and old_j*detail_j>0 and a>=.75
    result.update({'signedMedianLumaJOldDetail':[float(old_j),float(detail_j)],'directionAgreement':a,
                   'directContributes':bool(causal),'baseSupportsIsolatedCause':False})
    if has_base:
        base=np.asarray([x['J']['base'] for x in items]);s,z=np.median(abs(old)),np.median(abs(base));baseOK=bool(causal and z<=.5*s and s-z>=2)
        result.update({'absJMedianOldAndBase':[float(s),float(z)],'baseSupportsIsolatedCause':baseOK})
    return result

def replay_case(meta,raw):
    P=np.asarray(meta['P']).reshape((4,4),order='F');V=np.asarray(meta['V']).reshape((4,4),order='F');M=P@V
    eye=np.asarray(meta['camera']);assert np.isfinite(M).all() and np.max(abs(np.linalg.inv(V)[:3,3]-eye))<1e-8
    assert np.isfinite(eye).all() and abs(P[0,0]/P[1,1]-760/1200)<1e-12
    assert meta['originalOwnerValidation']=={'exactOriginalPhysics':True,'exactNoOpAndRestore':True,'exactNaturalDrawScope':True,
            'sameActualGroundAndCover':True,'fourOldDetailOwnersFullySettled':True,'oldGlSamples':4}
    tags=('west','east');geom={k:actual_geometry(meta,k) for k in tags}
    rgb=input_images(meta,raw);mask={k:preserve_result(k,rgb) for k in tags}
    old=rgb['old'];may=mask['west'][1]|mask['east'][1]
    spill={k:int((np.any(old!=rgb[k],axis=-1)&~may).sum()) for k in ['texture']+(['base'] if 'base'in rgb else [])}
    assert not any(spill.values())
    geometric_spill={sid:exact_ground_support(geom[sid],M,mask[sid][1]) for sid in tags}
    profiles=[]
    for i,at in enumerate(TRANSECTS,1):
        gate={'number':i,'fixedSourceRow':at,'station':[],'valid':False}
        z=NORTH+at*METRES_PER_Z_TEXEL
        for offset in DX:
            x=X_AXIS+offset*METRES_PER_X_TEXEL;tag=tags[offset>0];other=tags[offset<0]
            point=sample_geometry(geom[tag],x,z);coord=screen_coordinate(M,point) if point else None
            if coord is None:gate['station'].append({'owner':tag,'known':False,'reason':'native old trim missing or projected outside'});continue
            u,v=coord
            valid=(mask[tag][0][v,u] and not mask[other][1][v,u] and old[v,u,3]==255)
            rec={'oldPixelXY':[u,v],'owner':tag,'known':bool(valid)}
            if valid:rec['values']={k:rgb[k][v,u,:3].tolist() for k in ['old','texture']+(['base'] if 'base'in rgb else [])}
            else:rec['reason']='no fully registered pure old opposite side/settled/mip pixel'
            gate['station'].append(rec)
        good=all(x['known'] for x in gate['station'])
        if good:
            gate['valid']=True
            gate['J']={k:excess([q['values'][k] for q in gate['station']]) for k in gate['station'][0]['values']}
        profiles.append(gate)
    out=summarize(profiles,'base'in rgb)
    out.update({'explicitScenePixelDifferencesOutsideSignedOriginalSupport':spill,
         'anyOldMaskOutsideExactClosedGroundFocusPixelSquare':geometric_spill,
         'profiles':profiles,'distanceM':meta['distanceM']})
    if any(geometric_spill.values()):out['directContributes']=out['baseSupportsIsolatedCause']=False
    return out

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('input',type=Path);p.add_argument('raw',type=Path);a=p.parse_args()
    s=J(a.input);assert s['fixedMethodSHA256']==AUTHORITY and len(s['frames'])==2
    rows=[replay_case(q,a.raw) for q in s['frames']];f0,f1=rows
    assert 240<=f0['distanceM']<=245.5 and f0['distanceM']+5<=f1['distanceM']<=f0['distanceM']+10.5
    print(json.dumps({'scope':'Existing old terrain material contribution only; no candidate or world geometry modification.',
         'recipe':AUTHORITY,'meta':H(a.input),'nativeRawDirectDetailEvidenceBoth':all(p['directContributes'] for p in rows),
         'supportedBaseOnlyIsolationBoth':all(p['baseSupportsIsolatedCause'] for p in rows),
         'poses':rows},indent=2,allow_nan=False))

if __name__=='__main__':main()
