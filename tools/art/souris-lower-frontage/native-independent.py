#!/usr/bin/env python3
"""Offline supplemental exact-art replay. No run authorization, prior pose exchange, candidate tuning, or game changes."""
from pathlib import Path
import argparse,hashlib,json,sys
import numpy as np
from PIL import Image
from scipy.ndimage import label
H=lambda a:hashlib.sha256(a).hexdigest()
STAGE={'source':'d0f63a8162e654714f6bf51218fa196bea93ef5b2991a687279ac8d38e1fdfde','build':'a02635ace0b4367e003eb2d5dd91e2095d5c4c106d27601ba0c4aee989fdd265','lock':'8092955defb8b546175339a7312110445084322d324d9ac9f90f537219956228'}
BOUNDS=(-4.45,4.45,12.58,21.69)
W,H0=1080,700
O=np.asarray((72537.61841585,0,16106.40734567)); U=np.asarray((.9592016581,0,.2827227955)); TARGET_M=np.column_stack((np.r_[U,0],[0,1,0,0],np.r_[O,1]))
SASHES=[(-3.12,.83,18.36,2.27),(-.45,.74,18.40,2.23),(.45,.74,18.40,2.23),(3.12,.83,18.36,2.27)]
PHASES=('original','neutral','frontA','frontB','restore','paintNeutral','paint','paintRepeat','paintRestored')
PINS={'index':(68406,'0c77660bb3d009ed83d18c28328a1c8535e6d43fa8ad8fe1b61c3092f771e731'),'position':(411012,'147766e2211c88bfcfbf2ffccbbb652b2ae8031adf9a249847658ec25723cacd'),'topFlag':(137004,'5ccbd1960a79bb3063f462165e58d6f1bc31f6e2c51cb422b7e17543fb5cf5bc')}


def one_png(directory,rec):
    name=rec['file']; assert Path(name).name==name and name.endswith('.png')
    p=directory/name; assert H(p.read_bytes())==rec['pngSHA256'];
    with Image.open(p) as im:
        assert im.size==(W,H0) and im.format=='PNG'; a=np.array(im.convert('RGBA'),dtype='u1')
    assert H(a[::-1].tobytes())==rec['sha']; return a

def projected_uv(f,xy):
    P,V=[np.asarray(f[n]).reshape(4,4,order='F')for n in ('P','V')]; M=(P@V)@TARGET_M
    X,Y=np.stack([xy+[u,v] for u,v in [(0,0),(1,0),(1,1),(0,1)]],axis=0).transpose(2,0,1)
    a=M[0]-(X/540.-1)[...,None]*M[3]; b=M[1]-(1-Y/350.)[...,None]*M[3]; d=a[...,0]*b[...,1]-a[...,1]*b[...,0];assert (np.abs(d)>1.e-9).all()
    UV=(a[...,1]*b[...,2]-a[...,2]*b[...,1])/d; h=(b[...,0]*a[...,2]-a[...,0]*b[...,2])/d
    return UV,h

def intersects_geom(f,xy):
    # Physical closed source rectangle + pixel square SAT, using real saved matrices;
    # independent union of precise F64 and native-like F32 multiply associations,
    # not inferring actual multisample positions or shader texture-filter footprints.
    z=[]; P,V=[np.asarray(f[n]).reshape(4,4,order='F')for n in ('P','V')]; l,r,b,t=BOUNDS
    p=(TARGET_M@np.array([[l,r,r,l],[b,b,t,t],[1,1,1,1]])).T
    for T in ('f8','f4'):
        def rdot(a,b):
            v=[a[:,k,None]*b[k,:] for k in range(4)];return ((v[0]+v[1])+v[2])+v[3]
        c=rdot(P.astype(T),rdot(V.astype(T),p.T.astype(T))).T.astype('f8')
        for k in range(3):
            for sign in (-1,1):
                if len(c)<3:break
                qs=[]; a=c[-1]; s=a[3]+sign*a[k]
                for b in c:
                    d=b[3]+sign*b[k];
                    if (s>=0)!=(d>=0):qs.append(a+(b-a)*s/(s-d))
                    if d>=0:qs.append(b)
                    a,s=b,d
                c=np.asarray(qs)
        if len(c)<3:continue
        q=c[:,:2]/c[:,3,None]*[540,-350]+[540,350]
        vec=q-np.roll(q,1,axis=0); A=np.vstack((np.eye(2),np.column_stack((vec[:,1],-vec[:,0])))); v=q@A.T; step=np.abs(A).sum(1)*.5
        x=(xy+.5)@A.T; z.append(((x+step>=v.min(0))&(x-step<=v.max(0))).all(1))
    return np.logical_or.reduce(z) if z else np.zeros(len(xy),bool)

def go(directory,stage):
    assert {k:H((stage/p).read_bytes())for k,p in [('source','SOURCE.sha256'),('build','BUILD.sha256'),('lock','PRELOCK.json')]}==STAGE
    receipt=(directory/'receipt.json').read_bytes(); x=json.loads(receipt)
    out={'scope':'Independent read-only raw native replay. Old precisely signed proxy plus authored chart on two adjacent eyes only; geometry/current opening claims, wider user modes, 4 resolved dark panes, or installation are unsupported.', 'receiptSHA':H(receipt), 'stage':STAGE,'paintSubmissions':x.get('paintSubmissions',0),'errors':x['errors'],'cuts':{}}
    allOkay=not x['errors'] and set(x['frames'])=={'520','534'} and x['paintSubmissions']==4
    for cut,f in x['frames'].items():
        if not f.get('closed') or set(f['arms'])!=set(PHASES[1:]):
            out['cuts'][cut]={'partial':True,'savedArms':list(f.get('arms',{})),'closed':f.get('closed'),'paintSubmissions':f.get('paintSubmissions')};allOkay=False; continue
        old=f['old']; i=int(cut); assert old['prior']['d']<i<=old['d']<i+8 and 0<=old['prior']['time']<old['f']['time']
        assert f['ranges']==[4890,4896] and old['existingMask']=='Crockett exact disjoint 6957:7005'
        assert old['native']['args']==[4,34203,5123,0] and {t['name']:(t['bytes'],t['sha'])for t in old['native']['lanes']}==PINS
        for k, gain in [('paintNeutral',0),('paint',1),('paintRepeat',1),('paintRestored',-1)]:
            s=f['arms'][k]['proof']; assert s=={'nativeIndex':True,'originalGPUData':True,'gain':gain,'draw':[4,34203,5123,0],'originalProgram':gain<0}
        rgb={k:one_png(directory,old if k=='original' else f['arms'][k]) for k in PHASES}; assert all((im[:,:,3]==255).all()for im in rgb.values()); A=rgb['original'];B=rgb['paint'];
        assert all(np.array_equal(A,rgb[k])for k in ('neutral','restore','paintNeutral','paintRestored')) and np.array_equal(B,rgb['paintRepeat'])
        mag=rgb['frontA'][:,:,:3]; grn=rgb['frontB'][:,:,:3]; realRole=(mag!=grn).any(2); extra=(mag==[255,0,255]).all(2)&(grn==[0,255,0]).all(2)
        diff=B[:,:,:3].astype('i2')-A[:,:,:3].astype('i2'); strength=np.abs(diff).max(2); y,x=np.where(strength>0); xy=np.c_[x,y]; S=intersects_geom(old,xy); ext=int((~S).sum());
        spill=int(((strength>0)&~realRole).sum())
        hud=f['hud']; assert {'bar','telemetry','inflight','FOOTER'}.issubset({m['id']for m in hud})
        Y,X=np.mgrid[:H0,:W]; mask=np.ones((H0,W),bool)
        for v in hud:
            l,t,r,b=v['rect']; assert np.isfinite([l,t,r,b]).all() and l<r and t<b;mask&=~((X+1>=l)&(X<=r)&(Y+1>=t)&(Y<=b))
        strong=(strength>3)&mask; lab,n=label(strong,np.ones((3,3),bool)); biggest=int(np.bincount(lab.ravel())[1:].max(initial=0)); ownedStrong=strong&extra
        jy,jx=np.where(ownedStrong); jxy=np.c_[jx,jy]; u,h=projected_uv(old,jxy)
        motifs=[(np.logical_and.reduce([u>=pos-w/2,u<=pos+w/2,h>=Y,h<=Y+height]).all(0))for pos,w,Y,height in SASHES]
        v=[int(k.sum())for k in motifs]; broad=int(strong.sum()); ok=ext==spill==0 and broad>=240 and biggest>=45 and min(v)>=4
        luminance=np.asarray([.2126,.7152,.0722]); md=[]
        for s in motifs:
            a=A[jy[s],jx[s],:3]; b=B[jy[s],jx[s],:3]
            md.append({'oldMedianLuma':float(np.median(a@luminance)),'paintMedianLuma':float(np.median(b@luminance)), 'medianRGBDelta':np.median(b.astype(float)-a.astype(float),axis=0).tolist()} if len(a) else None)
        out['cuts'][cut]={'actualMetres':old['d'],'clipExterior':ext,'oldRoleExterior':spill,'oldPureOutsideHUD':int((extra&mask).sum()),
          'anyChanges':len(xy),'strongOutsideHUD':broad,'large8Connected':biggest,'fourSashClosedPureChanged':v,'shapeDiagnosticOnly':md,
          'maxCodeDelta':int(strength.max()),'rawAlphaExact':True,'restoredExact':True,'sourceArmOpticalGate':ok,
          'staticReceiverAndNativeRolesExact':True,'changedBBox_xyXY':None if len(xy)==0 else [int(x.min()),int(y.min()),int(x.max()),int(y.max())]}
        allOkay&=ok
    out['numericResult']='PASS (subject to independent art/visibility review; no install)' if allOkay else 'HOLD'; return out
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('immutable_capture',type=Path);a.add_argument('exact_stage',type=Path); j=a.parse_args();print(json.dumps(go(j.immutable_capture,j.exact_stage),indent=2))
