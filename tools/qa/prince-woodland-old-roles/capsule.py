"""Compact, stock-only signed-pixel replay. Retains endpoint evidence, not fabricated full frames."""
import argparse
from hashlib import sha256
import importlib.util
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label

W,H=1200,760
MARKS=('unionA','unionB','id0A','id0B','id1A','id1B')
RAW_RECEIPT='f6b5faa41bb15a5dacccdecd06fdf9c7af1f6e1a565837c711c34c3a0b60ebfa'
INDEPENDENT='636267c4e9bfc31cd630bc62784339aaef4513fcff2179dbe823f0581ca5ba99'
AUTHORITY='efbfe0a9529e03e42f0d09878dbcd3f1d799bbdf0c2a38ba37976b1ffdafa0fd'

def digest(b):return sha256(b).hexdigest()
def req(ok,why):
    if not ok:raise ValueError(why)

def old_geometry():
    p=Path(__file__).with_name('old-role-geometry.py')
    spec=importlib.util.spec_from_file_location('old_literal_card_math',p)
    q=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(q)
    return q

def code_pair(a,b,pad=()):
    diff=a.astype(np.int16)-b.astype(np.int16)
    good=(np.abs(diff)==255).all(axis=2)
    for c in pad:good &= diff[:,:,c] == -255
    c=np.sum((diff>0) * np.array([1,2,4],np.uint8),axis=2,dtype=np.uint8)
    return np.where(good,c,np.uint8(255)),diff

def pack(source,output):
    proof=json.loads((source/'receipt.json').read_bytes())
    arrays={}
    previews=[]
    for i,v in enumerate(proof['frames']):
        all_data={}
        for tag,d in v['native'].items():
            f=(source/f'{i}-{tag}.png').read_bytes()
            with Image.open(source/f'{i}-{tag}.png') as image:
                a=np.asarray(image.convert('RGBA'))
            req(a.shape==(H,W,4) and (a[:,:,3]==255).all(),'native original alpha')
            req(digest(f)==d['png'] and digest(a.tobytes())==d['RGBA'],'original arm digest')
            all_data[tag]=a
        raw_rgb=lambda key:all_data[key][:,:,:3]
        U=np.asarray(raw_rgb('unionA'),np.int16)-raw_rgb('unionB').astype(np.int16)
        code0,_=code_pair(raw_rgb('id0A'),raw_rgb('id0B'))
        code1,_=code_pair(raw_rgb('id1A'),raw_rgb('id1B'),(1,2))
        masks=dict(unionAny=(U!=0).any(2),unionFull=(U==[255,-255,255]).all(2),
                   anyMarker=np.logical_or.reduce([(all_data[tag]!=all_data['old']).any(2)for tag in MARKS]))
        for tag in ('near','far','aircraft'):
            dif=raw_rgb(tag+'A').astype(np.int16)-raw_rgb(tag+'B').astype(np.int16)
            masks[tag]=(dif==[255,-255,255]).all(2)
        for k,m in masks.items():arrays[f'{i}-{k}']=np.packbits(m,axis=None,bitorder='little')
        arrays[f'{i}-code0']=code0;arrays[f'{i}-code1']=code1
        O=raw_rgb('old').copy(); V=O.copy(); codes=code0.astype(np.uint16)+code1.astype(np.uint16)*8
        rows,cols=np.nonzero(masks['unionAny'])
        clamp=lambda n,h,s:int(np.clip(np.median(n),s,h-s))
        cx,cy=clamp(cols,W,288),clamp(rows,H,117)
        # Diagnostic overlay of fully certified original labels, not an
        # artificially rendered branch arrangement or a new camera angle.
        palette=np.array([[129,247,50],[239,108,78],[55,190,223],[224,197,39]])
        for k in range(1,14):
            q=masks['unionFull']&(codes==k)
            V[q]=np.rint(.44*V[q]+.56*palette[(k-1)%4]).astype(np.uint8)
        box=(cx-288,cy-117,cx+288,cy+117)
        previews.append([Image.fromarray(f).crop(box)for f in (O,V)])
    np.savez_compressed(output/'signed-endpoints.npz',**arrays)
    out=Image.new('RGB',(1192,524),(29,33,39));text=ImageDraw.Draw(out)
    text.text((10,5),'ORIGINAL IN-GAME CHASE',fill='white')
    text.text((606,5),'CERTIFIED STOCK CROWN ROLES (DIAGNOSTIC)',fill='white')
    for i,images in enumerate(previews):
        for k,img in enumerate(images):out.paste(img,(10+596*k,24+i*247))
        text.text((10,259+i*247),f"{proof['frames'][i]['distanceM']:.2f} m travelled",fill='#a9c1d3')
    out.save(output/'stock-role-comparison.webp','WEBP',lossless=True,exact=True,method=6)

def check(output):
    raw=(output/'native.json').read_bytes(); ind=(output/'independent.json').read_bytes()
    req(digest(raw)==RAW_RECEIPT and digest(ind)==INDEPENDENT,'original evidence changed')
    r=json.loads(raw); i=json.loads(ind)
    authority=Path(__file__).with_name('approved.json').read_bytes()
    req(digest(authority)==AUTHORITY and r['authoritySHA256']==AUTHORITY and r['begin']=={'id':'start','trusted':True},'owner/start')
    owners=json.loads(authority)['eligibleActualNativeListedSignedRows']
    req(r['pass'] and i['passReview'] and not r['errors'] and len(r['frames'])==len(i['rows'])==2,'completed actual pair')
    A=old_geometry()
    with np.load(output/'signed-endpoints.npz',allow_pickle=False) as cap:
        fields=('unionAny','unionFull','anyMarker','near','far','aircraft')
        req(set(cap.files)=={f'{i}-{k}'for i in range(2)for k in (*fields,'code0','code1')},'unexpected capsule inputs')
        for frame,f in enumerate(r['frames']):
            bound=(120,240)[frame]
            req(bound<=f['distanceM']<=bound+5.5 and f['f']['status']=='flying','unchanged view aperture')
            old=f['native']['old']
            req(old==f['native']['off']==f['native']['restored'] and old['crown']==old['shade']==1,'literal old/restore')
            for arm in f['native'].values():
                req(all(old[k]==arm[k]for k in ('queue','calls','triangles','crown','shade','planeDraws','planeRefs','planeRoster')),'native queue/personality')
            def masked(k):
                t=cap[f'{frame}-{k}'];req(t.dtype==np.uint8 and t.shape==(W*H//8,),'packed native mask shape')
                return np.unpackbits(t,bitorder='little').reshape(H,W)!=0
            union,full,anymarker=map(masked,('unionAny','unionFull','anyMarker'))
            req(not (full&~union).any() and not (union&~anymarker).any(),'mixed old marker membership')
            a,b=[cap[f'{frame}-code{k}']for k in range(2)]
            req(a.dtype==b.dtype==np.uint8 and a.shape==b.shape==(H,W) and ((a<=7)|(a==255)).all() and ((b<=1)|(b==255)).all(),'invalid binary role encoding')
            exact=full&(a!=255)&(b!=255)
            exact_id=np.where(exact,a.astype(np.uint16)+8*b.astype(np.uint16),0)
            eye=np.array(f['pose']);vp=A.matrix(f['matrixP'])@A.matrix(f['matrixV'])
            # Exterior checks use closed, unpadded actual old visible cards.
            seq=np.argwhere(anymarker)[:,[1,0]]
            polygon_union=np.zeros(len(seq),bool)
            good=0
            approved={}
            for j,rec in enumerate(f['reg'],1):
                k=owners[j-1]
                req(rec['id']==j and rec['uid']==k['id'] and np.array_equal(np.float32(rec['tuple']),np.float32(k['rootAndUnmodifiedH_WFamilyTone'])),'new/permuted original slot')
                if rec['admitted']:
                    poly=A.projected(rec['tuple'],eye,vp,W,H)
                    req(poly is not None,'lost signed old shape')
                    approved[j]=poly;polygon_union|=A.intersects(poly,seq)
            req(polygon_union.all() and set(np.unique(exact_id))<=set(approved)|{0},'any padding or false owner')
            for k,poly in approved.items():
                M=(exact_id==k);pix=np.argwhere(M);n=len(pix)
                if n:
                    req(A.intersects(poly,pix[:,[1,0]]).all(),'root marker outside its own old card')
                    cc,count=label(M,np.ones((3,3),np.int8))
                    big=int(np.bincount(cc.reshape(-1))[1:].max(initial=0))
                    extent=(pix.max(axis=0)-pix.min(axis=0)+1)
                    good+=int(n>=64 and big>=24 and min(extent)>=9)
                else:big=0
                actual=f['scored']['roles'][k-1]
                req(n==actual['purePixels'] and big==actual['largest8Connected'],'changed root optical proof')
            for tag in ('near','far','aircraft'):
                control=masked(tag)
                req(control.any() and not (control&union).any() and int(control.sum())==i['rows'][frame]['controls'][tag]['certifiedPure'],'unprotected control')
            req((int(union.sum()),int((exact_id>0).sum()),good)==(f['scored']['unionAny'],f['scored']['pureRoleTotal'],f['scored']['legibleCount']) and good>=4,'not the qualified original view')
            print(f"{f['distanceM']:.4f}m: {good} literal original crowns, {int((exact_id>0).sum()):,} pure pixels, no outside cards")


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest='command',required=True)
    p=sub.add_parser('pack');p.add_argument('original',type=Path);p.add_argument('archive',type=Path)
    p=sub.add_parser('check');p.add_argument('archive',type=Path)
    args=parser.parse_args()
    if args.command=='pack':pack(args.original,args.archive)
    check(args.archive)
