"""Evaluate horizontal roof tiers for the signed q1200031/93 stock projection.

This is a measurement study, not a replacement roof. Interior plate regions
exclude 1.5m from every old outline edge and keep no grown boundary claims.
"""
from pathlib import Path
import hashlib,json,sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label, binary_erosion, binary_dilation

p=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=False)
r=json.loads((p/'receipt.json').read_bytes());w=r['windows']['93']; h,n=w['shape']
raw=(p/w['pairedBytes']).read_bytes();assert hashlib.sha256(raw).hexdigest()==w['pairedSha256']
top,ground=np.frombuffer(raw,dtype='<f4').reshape(2,h,n)
assert np.all(np.isfinite([top,ground]))
ox,oy=w['firstCell']; x,y=np.meshgrid(ox+np.arange(n),oy-np.arange(h))
ring=np.array(w['lens']);inside=np.zeros((h,n),bool);dist=np.full((h,n),np.inf)
for a,b in zip(ring,np.roll(ring,-1,axis=0)):
    dx,dy=b-a
    if dx==dy==0:continue
    if dy:inside^=((a[1]>y)!=(b[1]>y)) & (x<(y-a[1])*dx/dy+a[0])
    t=np.clip(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1)
    dist=np.minimum(dist,np.hypot(x-a[0]-t*dx,y-a[1]-t*dy))
m=inside&(dist>1.5)&(top-ground>=2)&(top-ground<=30)
assert (inside&(dist>1.5)).sum()==9347
fold=(np.floor(x/3)+2*np.floor(y/3)).astype(int)%4
train=m&(fold!=2);hold=m&(fold==2)
dy,dx=np.gradient(top.astype(np.float64));grad=np.hypot(dx,dy)
count=((x>=0)&(x<0)).astype('int16')
plates=[];done=np.zeros((h,n),bool)
# Repeated ranks chosen from 0.25m histogram of low-slope training cells.
# Each seed is a distinct component and must survive reserved blocks.
peaks=np.histogram(top[train&(grad<.18)],bins=np.arange(25,46.001,.25))
idx=np.argsort(peaks[0],kind='stable')[::-1]
for i in idx:
    if peaks[0][i]<38:break
    elev=.5*(peaks[1][i]+peaks[1][i+1])
    # Held cells may show closure but cannot set the fit or select the seed.
    # Only low-gradient evidence; plateau edges cannot be recovered this way.
    core=m&(np.abs(top-elev)<=.29)&(grad<.25)&~done
    components,k=label(core,structure=np.ones((3,3),dtype=np.bool_))
    for j in range(1,k+1):
        part=components==j
        fit=train&part;v=top[fit]
        if fit.sum()<38 or (hold&part).sum()<9:continue
        pred=float(np.median(v))
        near=binary_dilation(part,iterations=1)&m&~done
        assert (part&near).sum()==part.sum()
        test=near&hold&(grad<=.27)
        test_total=int(test.sum())
        if test_total<12:continue
        err=float(np.quantile(np.abs(top[test]-pred),.9))
        if err>.44:continue
        yy,xx=np.nonzero(part);count[part]=len(plates)+1
        done|=part
        plates.append({'id':len(plates)+1,'historicalDsmPlateM':pred,'fitCells':int(fit.sum()),'reservedCellsByOneCellUpperDevelopmentHalo':test_total,
        'reservedP90M':err,'supportCells':int(part.sum()),'nativeCentreM':[float(x[part].mean()),float(y[part].mean())],
        'observedBoundsInWindow':[int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)]})
assert len(plates)>0
data={'scope':'Historical stock footprint source characterization only, not held geometry fitting, current structures, or any full roof. Reserved block local checks near sampled interior only. Native projection not measured.',
'rawSha256':w['pairedSha256'],'existingStockTopSceneM':45.137,'oldFlatInteriorMedianAbsM':float(np.median(np.abs(top[hold]-45.137))),
'oldFlatInteriorP90AbsM':float(np.quantile(np.abs(top[hold]-45.137),.9)),'eligibleInteriorCells':int(m.sum()),
'coreCellsCovered':int(done.sum()),'distinctHistoricalFlatCores':plates}
(out/'plates.json').write_text(json.dumps(data,indent=2)+'\n')
rgb=np.zeros((h,n,3),np.uint8); rgb[:]=[26,40,47]
v=np.clip((top-25)/(46-25),0,1)
rgb[inside]=np.stack((35+185*v,70+115*v,95+54*v),-1)[inside].astype(np.uint8)
for i in range(1,len(plates)+1):
 rgb[count==i]=[92,225,178]
edge=inside&~binary_erosion(inside);rgb[edge]=[242,201,125]
im=Image.fromarray(rgb).resize((n*3,h*3),Image.Resampling.NEAREST)
draw=ImageDraw.Draw(im)
for q in plates:
    l,t,r,b=q['observedBoundsInWindow']; x,y=(l+r)*1.5,(t+b)*1.5
    draw.text((x,y),f"{q['historicalDsmPlateM']:.1f} m",fill="#fffafa",stroke_width=2,stroke_fill="#19282f")
im.save(out/'historical-plate-map.png')
print(json.dumps({k:v for k,v in data.items() if k!='distinctHistoricalFlatCores'}|{'plates':[(x['historicalDsmPlateM'],x['supportCells'])for x in plates]},indent=2))
