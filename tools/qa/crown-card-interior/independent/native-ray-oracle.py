#!/usr/bin/env python3
"""Independent closed-pixel stock mask and native per-anchor texture stencil.

Consumes actual frozen V/P matrices. A pure anchor requires every possibly
contributing tap over the complete pixel, not a screen-center texture guess.
Gutters are counted, so transparent/foreign data cannot become a pure anchor.
"""
from dataclasses import dataclass
from pathlib import Path
import json, math
import numpy as np

F=(Path(__file__).with_name('scene.json')); CFG=json.loads(F.read_bytes())


def req(condition, why):
    if not condition:
        raise ValueError(why)


def xyz(data):
    return np.asarray(data,dtype=np.float64)


def mat(data):
    a=xyz(data).reshape(4,4,order='F')
    req(np.isfinite(a).all(),'nonfinite native matrix')
    return a


def unit(a):
    q=np.linalg.norm(a)
    req(q>1e-12,'undefined stock camera axis')
    return a/q


def old_chart(eye,stem,height,width):
    ray=unit(eye-(stem+(0.,height*.5,0.)))
    right=unit(xyz([ray[2]+1e-5,0.,-ray[0]]))
    up=unit(np.cross(ray,right))
    t=float(np.clip((ray[1]-.19)/(.8-.19),0,1))
    t=t*t*(3-2*t)
    vertical=height*1.04*(1-t)+width*t
    center=stem+xyz([0,height*(.47+.18*t),0])
    return center,right*width,up*vertical,unit(np.cross(right,up))


@dataclass
class View:
    eye:np.ndarray
    p:np.ndarray
    v:np.ndarray
    width:int
    height:int
    @classmethod
    def native(cls,row):
        w,h=row['nativeSize'];eye=xyz(row['eye']);p=mat(row['P']);v=mat(row['V'])
        req(w==1200 and h==760 and np.allclose(np.linalg.inv(v)[:3,3],eye,rtol=0,atol=1e-8),'wrong actual camera/inverse')
        return cls(eye,p,v,w,h)
    def clip(self,p):
        return (self.p@self.v)@np.r_[p,1.]
    def coords(self,p):
        px=self.clip(p)
        req(px[3]>0 and np.all(abs(px[:3])<=px[3]),'physical point clipped by recorded camera')
        return (.5+.5*px[:2]/px[3]*[1,-1])*[self.width,self.height],float(-(self.v@np.r_[p,1.])[2])
    def ray(self,col,row):
        x,y=2*col/self.width-1, 1-2*row/self.height
        p=np.linalg.solve(self.p@self.v,[x,y,-1.,1.])
        req(np.isfinite(p).all() and p[3]>0,'inverse clip on camera plane')
        return unit(p[:3]/p[3]-self.eye)
    def chart(self,stem=None,height=None,width=None):
        s=xyz(CFG['stockStem'] if stem is None else stem)
        h=CFG['height'] if height is None else height;w=CFG['width'] if width is None else width
        req(h>0 and w>0,'invalid original card dims')
        return old_chart(self.eye,s,h,w)
    def chart_uv(self,xy,chart):
        c,u,v,_=chart;r=self.ray(*xy)
        a,b,t=np.linalg.solve(np.column_stack([u,v,-r]),self.eye-c)
        req(t>0 and np.isfinite(t),'checked old chart not hit in front')
        return .5+xyz([a,b])
    def conservative_complete_pixel_taps(self,pixel,chart,texture_root_origin,tile_extent=512,gutter=2):
        x,y=map(int,pixel);tx,ty=map(int,texture_root_origin)
        req(0<=x<self.width and 0<=y<self.height and tile_extent==512 and gutter==2,'wrong frozen texture geometry')
        uv=np.stack([self.chart_uv(pair,chart)for pair in ((x,y),(x+1,y),(x+1,y+1),(x,y+1))])
        if not np.all((uv>0)&(uv<1)):
            return []
        # Origin is the whole root tile, including the exactly 2-pixel gutter.
        coords=uv*tile_extent-.5+gutter+xyz([tx,ty])
        # Round outward by one representable F64 only. This cannot invent a
        # positive; a boundary ambiguity becomes another required own tap.
        lo=np.floor(np.nextafter(coords.min(0),-np.inf)).astype(int)
        hi=np.floor(np.nextafter(coords.max(0),np.inf)).astype(int)+1
        return [(x,y)for x in range(lo[0],hi[0]+1)for y in range(lo[1],hi[1]+1)]


def clip_poly(points,f):
    out=[]
    if not points:
        return out
    a=points[-1];u=f(a)
    for b in points:
        v=f(b)
        if (u>=0)!=(v>=0):
            out.append(a+(b-a)*u/(u-v))
        if v>=0:
            out.append(b)
        a,u=b,v
    return out


def old_card_projected_closed(view,chart):
    """Unpadded native screen pixel-square/quad SAT, not an opacity model."""
    c,u,v,_=chart;p=[view.clip(c+a*u+b*v)for a,b in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))]
    for axis in range(3):
        for sign in (-1,1):
            p=clip_poly(p,lambda a:a[3]+sign*a[axis])
    mask=np.zeros((view.height,view.width),bool)
    if len(p)<3:return mask
    p=np.stack(p);req(np.all(p[:,3]>0),'projected old behind eye')
    xy=(.5+.5*p[:,:2]/p[:,3,None]*[1,-1])*[view.width,view.height]
    area=xy[:,0]@np.roll(xy[:,1],-1)-xy[:,1]@np.roll(xy[:,0],-1)
    if area<0:xy=xy[::-1]
    req(abs(area)>1e-10,'zero old aperture')
    l=np.maximum([0,0],np.ceil(xy.min(0)-1).astype(int))
    h=np.minimum([view.width-1,view.height-1],np.floor(xy.max(0)).astype(int))
    x0,y0=l;x1,y1=h
    if x0>x1 or y0>y1:return mask
    ys,xs=np.ogrid[y0:y1+1,x0:x1+1]
    out=np.ones((len(ys),xs.shape[1]),bool)
    for p,q in zip(xy,np.roll(xy,-1,axis=0)):
        dx,dy=q-p;nx,ny=-dy,dx
        out&=nx*(xs-p[0])+ny*(ys-p[1])+max(nx,0)+max(ny,0)>=0
    mask[y0:y1+1,x0:x1+1]=out
    return mask


def physical_anchor_at_both(world, views, charts, tile_origin, certified, primitives, same_root):
    """Assert exact real whole-pixel owner and same positive tap identity."""
    result=[]
    for v,c,is_own,texture in zip(views,charts,certified,primitives,strict=True):
        colorXY,depth=v.coords(world);xyzxy=np.floor(colorXY).astype(int)
        ix,iy=xyzxy
        if not is_own[iy,ix]:
            return None
        taps=v.conservative_complete_pixel_taps(xyzxy,c,tile_origin)
        if not taps:
            return None
        values=[texture[y,x]for x,y in taps]
        if not all(owner==same_root and primitive==values[0][1] and primitive>0 and fraction>0 for owner,primitive,fraction in values):
            return None
        result.append({'ownTriangle':int(values[0][1]),'actualPixelXY':[int(ix),int(iy)],
                       'cameraDepth':depth,'floatingXY':colorXY.tolist(),'possibleNativeTaps':taps})
    if result[0]['ownTriangle']!=result[1]['ownTriangle']:
        return None
    return result


def dry_run():
    # This matrix tests only math; forthcoming actual captures provide their
    # own literal P/V and old material readbacks.
    w,h=1200,760;n=.08;f=100.;fy=2*600/h;fx=fy*h/w
    P=xyz([[fx,0,0,0],[0,fy,0,0],[0,0,(f+n)/(n-f),2*n*f/(n-f)],[0,0,-1,0]])
    ans=[]
    for ex in [-.9,.9]:
        eye=xyz([ex,0,-10]);a=np.diag([-1,1,-1,1]).astype('f8');a[:3,3]=-a[:3,:3]@eye
        v=View.native({'eye':eye.tolist(),'P':P.flatten('F').tolist(),'V':a.flatten('F').tolist(),'nativeSize':[w,h]})
        c=v.chart();mask=old_card_projected_closed(v,c)
        stations=[]
        for p in [xyz(k['center'])for k in CFG['fixedPrimitives'][:2]]:
            q,d=v.coords(p);x,y=np.floor(q).astype(int)
            req(mask[y,x],'true dry anchor outside unpadded old card')
            taps=v.conservative_complete_pixel_taps((x,y),c,(0,0))
            req(4<=len(taps)<=25 and all(0<=j<516 and 0<=i<516 for j,i in taps),'dry four-tap closed aperture')
            stations.append({'syntheticXY':q.tolist(),'depth':d,'tapCount':len(taps)})
        ans.append({'eye':eye.tolist(),'unpaddedClosedOldPixelCount':int(mask.sum()),'stations':stations})
    ar=xyz([[q['syntheticXY']for q in r['stations']]for r in ans]);m=float(np.linalg.norm(np.diff(np.diff(ar,axis=0),axis=1)))
    req(abs(m-60)<1e-11,'synthetic mirrored real-lateral camera movement')
    return {'scope':'F64 optical method only; live cameras and chart authority not supplied here.',
            'nominalLateralDifferentialDisplacementPx':m,'native':ans}


if __name__=='__main__':
    print(json.dumps(dry_run(),indent=2,allow_nan=False))
