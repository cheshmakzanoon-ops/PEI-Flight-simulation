"""Compare analytical footprint to genuine unmodified context; never authenticate optical roles here."""
import argparse,hashlib,json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label, maximum_filter

W,H=1080,700
matrix=lambda a: np.array(a,dtype=np.float64).reshape((4,4),order='F')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()

def raster(clip,roi):
    out=np.full((H,W),np.inf)
    left,top,right,bottom=roi
    for raw in clip:
        vv=[]
        for a,b in zip(raw,np.roll(raw,-1,axis=0)):
            av,bv=a[3]-.08,b[3]-.08
            if av>=0: vv.append(a)
            if (av>=0)!=(bv>=0): vv.append(a+(b-a)*(av/(av-bv)))
        if len(vv)<3:continue
        for i in range(1,len(vv)-1):
            t=np.array([vv[0],vv[i],vv[i+1]])
            ndc=t[:,:3]/t[:,3,None]
            screen=(ndc[:,:2]*[1,-1]+1)*[W/2,H/2]
            x0,y0=np.maximum(np.floor(screen.min(0)),[left,top]).astype(int)
            x1,y1=np.minimum(np.ceil(screen.max(0)),[right,bottom]).astype(int)
            if x0>=x1 or y0>=y1:continue
            a,b,c=screen
            den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(den)<1e-12:continue
            x,y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
            k=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den
            m=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den
            n=1-k-m
            z=k*ndc[0,2]+m*ndc[1,2]+n*ndc[2,2]
            p=out[y0:y1,x0:x1]
            np.minimum(p,np.where((k>=0)&(m>=0)&(n>=0)&(z>=-1)&(z<=1),z,np.inf),out=p)
    return out

def points(raw):
    v=np.array(raw,dtype=np.float64).reshape((-1,3,3))
    return np.concatenate([v,np.ones((*v.shape[:2],1))],axis=-1)

def measure(a):
    y,x=np.nonzero(a)
    labels,n=label(a,structure=np.ones((3,3),dtype=bool))
    biggest=int(np.bincount(labels.ravel())[1:].max()) if n else 0
    return {'centres':int(len(x)),'largest':biggest, 'box':[int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1] if n else None}

def main():
    p=argparse.ArgumentParser()
    for s in ['native','seating','forecast','out']: p.add_argument('--'+s,type=Path,required=True)
    a=p.parse_args()
    a.out.mkdir(exist_ok=False,parents=True)
    src=json.loads((a.seating/'RECEIPT.json').read_bytes())
    stock=json.loads((a.native/'receipt.json').read_bytes())
    assert stock['errors']==[] and list(stock['cuts'])==['334','382']
    vertex_file=a.seating/'position.f32'
    assert sha(vertex_file)==src['typed']['position']['sha256']
    assert sha(a.forecast)=='b2bb973941423d264fc7205195cb0f717e1df17a693b96cf5a0f1e4497afb4e7'
    v=np.fromfile(vertex_file,dtype='<f4').astype(np.float64).reshape((-1,3))
    v[:,[0,2]]+=src['origin']
    assert len(v)==1352*3
    path=points(v)
    blocker=points(json.loads(a.forecast.read_bytes())['geometry']['blockers'])
    report={'scope':'Analytical projected centers from genuine camera with known decoded CPUs only. Not actual receiver, canopy, asset visibility, aperture authority, optical roles or reference imagery.', 'cuts':{}}
    for i,fr in stock['cuts'].items():
        source=a.native/fr['asset']; assert sha(source)==fr['sha256']
        m=(matrix(fr['P'])@matrix(fr['V'])).T
        z=raster(path@m,(0,0,W,H))
        full=np.isfinite(z)
        roi=measure(full)['box'];assert roi
        oc=raster(blocker@m,roi)
        geometry=full&(z<oc)
        hud=np.zeros((H,W),np.bool_)
        x,y=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5)
        for r in fr['hud']:
            x0,y0,x1,y1=r['rect'];hud|=(x>=x0)&(x<x1)&(y>=y0)&(y<y1)
        report['cuts'][i]={'stockSHA256':fr['sha256'],'projectedOnly':measure(full),'knownClearNotActual':measure(geometry),'knownClearOutsideHudBoundingBoxesNotActual':measure(geometry&~hud)}
        im=Image.open(source).convert('RGB');assert im.size==(W,H)
        rgb=np.array(im)
        rgb[maximum_filter(full,3)&~full]=[60,185,223]
        rgb[maximum_filter(geometry,3)&~geometry]=[244,162,69]
        color=Image.fromarray(rgb)
        ImageDraw.Draw(color).text((15,660),'Outline: CPU projection only / not rendered or certified visible',fill='#ffffff',stroke_width=2,stroke_fill='#000000')
        color.save(a.out/(i+'-cpu-outline.png'))
    (a.out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))

if __name__=='__main__':main()
