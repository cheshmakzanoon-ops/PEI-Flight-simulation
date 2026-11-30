"""Matched CPU preview from the finished GLBs, not an in-game/WebGL rendering."""
from io import BytesIO
from pathlib import Path
import json, struct
import numpy as np
from PIL import Image, ImageDraw, ImageFont

O=Path('out')
UP=np.array([0.,1.,0.])
TAN=np.array([-0.251565043381652,0.,8.79653002523548]); TAN/=np.linalg.norm(TAN)
FRONT=np.array([TAN[2],0.,-TAN[0]])
ORIGIN=np.array([5.259165026828337,0.,-0.7426023131543645])
FONT_PATH=Path('/usr/share/fonts/truetype/dejavu')
def font(size,weight='Book'):
    f=FONT_PATH/('DejaVuSans'+('-Bold' if weight=='Bold' else '')+'.ttf')
    return ImageFont.truetype(f,size) if f.exists() else ImageFont.load_default(size=size)
def norm(a):return a/np.linalg.norm(a)
def linear(a):return np.where(a<.04045,a/12.92, ((a+.055)/1.055)**2.4)
def srgb(a):return np.where(a<.0031308,a*12.92,1.055*np.maximum(a,0.)**(1/2.4)-.055)

def load(path):
    b=path.read_bytes(); j,=struct.unpack_from('<I',b,12)
    g=json.loads(b[20:20+j]); mem=memoryview(b)[28+j:]
    def view(i):
        v=g['bufferViews'][i];p=v['byteOffset'];return mem[p:p+v['byteLength']]
    def acc(i):
        a=g['accessors'][i]
        return np.frombuffer(view(a['bufferView']),{5123:'<u2',5126:'<f4'}[a['componentType']]).reshape(a['count'],-1)
    result=[]
    for p in g['meshes'][0]['primitives']:
        a=p['attributes']
        m={k:acc(v).astype('float64') for k,v in a.items()}
        result.append((p['material'],m,acc(p['indices']).reshape(-1,3)))
    return result,linear(np.asarray(Image.open(BytesIO(view(g['images'][0]['bufferView']))),dtype=float)/255.)

def view(model,centre,eye,scale,width,height):
    aa=2;w,h=width*aa,height*aa;o=norm(eye);x=norm(np.cross(UP,o));y=np.cross(o,x)
    light=norm(FRONT*.52-TAN*.58+UP*.58)
    s=scale*aa
    sky=np.array([59.,74.,79.]);below=np.array([35.,46.,52.])
    t=np.linspace(0.,1.,h).reshape(h,1,1)
    color=np.broadcast_to((1.-t)*sky+t*below,(h,w,3)).copy().astype('uint8')
    z=np.full((h,w),-np.inf)
    data,tex=model
    for role,m,indices in data:
        d=m['POSITION']-centre
        screen=np.column_stack(((d@x)*s+w/2.,-(d@y)*s+h/2.,d@o))
        for ids in indices:
            p=screen[ids]
            x1,x2=max(0,int(np.floor(p[:,0].min()))),min(w,int(np.ceil(p[:,0].max())))
            y1,y2=max(0,int(np.floor(p[:,1].min()))),min(h,int(np.ceil(p[:,1].max())))
            if x2<=x1 or y2<=y1:continue
            f,g=p[1]-p[0],p[2]-p[0];area=f[0]*g[1]-f[1]*g[0]
            # Top-left image Y reverses positive geometric winding.
            if area>=-1e-7:continue
            xx=np.arange(x1,x2)[None,:]+.5-p[0,0]; yy=np.arange(y1,y2)[:,None]+.5-p[0,1]
            w1=(xx*g[1]-yy*g[0])/area
            w2=(yy*f[0]-xx*f[1])/area
            z0=z[y1:y2,x1:x2]
            zz=p[0,2]+w1*f[2]+w2*g[2]
            mask=(w1>=0)&(w2>=0)&(w1+w2<=1)&(zz>z0)
            if not mask.any():continue
            weights=np.stack([1-w1[mask]-w2[mask],w1[mask],w2[mask]],axis=1)
            base=weights@m['COLOR_0'][ids]
            n=weights@m['NORMAL'][ids]; n/=np.linalg.norm(n,axis=1)[:,None]
            shade=.45+.37*np.maximum(0,n@light)+.15*np.maximum(n[:,1],0)
            if role==0:
                uv=(weights@m['TEXCOORD_0'][ids])%1.
                tx,ty=tex.shape[1],tex.shape[0]
                ix,iy=(uv[:,0]*tx).astype(int)%tx,(uv[:,1]*ty).astype(int)%ty
                base*=tex[iy,ix,:]
            if role==3:
                facing=np.clip(n@o,0,1)
                base=base*(.92+.08*facing[:,None])+.013*(1-facing[:,None])
            c=(srgb(np.maximum(0.,base*shade[:,None]))*255.).round().clip(0,255).astype('uint8')
            color[y1:y2,x1:x2][mask]=c
            z0[mask]=zz[mask]
    return Image.fromarray(color).resize((width,height),Image.Resampling.LANCZOS)

files=['near-overlay-control','near-joined']
M=[load(O/('mclean-inn-'+x+'.glb')) for x in files]
c0=ORIGIN+TAN*4.4-FRONT*2.5+UP*.18
c1=ORIGIN+TAN*2.481+FRONT*.55-UP*.86
eyes=[FRONT-TAN*.31+UP*.43,FRONT-TAN*.95+UP*.28]
V=[]
for m in M:
    V.append((view(m,c0,eyes[0],40,552,327),view(m,c1,eyes[1],164,552,286)))

img=Image.new('RGB',(1224,884),'#1a242c');D=ImageDraw.Draw(img)
D.text((34,27),'McLean House Inn',font=font(29,'Bold'),fill='#f2ede4')
D.text((34,68),'16 Washington Street, Souris · Existing roof and twin dormers, joined without relocating the surveyed upper hip',font=font(14),fill='#b8c9cf')
D.text((34,96),'Near model · Same geometry camera, lights and palette for both columns · Detached CPU preview, not playable',font=font(13),fill='#aabec6')
for i,(top,close) in enumerate(V):
    x=[34,622][i]
    D.text((x,132),['Archived overlay control','Joined physical assembly'][i],font=font(21,'Bold'),fill='#f2ede4')
    D.text((x,163),['Archived dormers sit on three closed, intersecting bodies.','Two cut openings and flushed cheeks leave one closed main body.'][i],font=font(12),fill='#b8c9cf')
    img.paste(top,(x,188));img.paste(close,(x,537))
    D.text((x+14,552),'Steeper oblique view · same first dormer',font=font(12,'Bold'),fill='#f2ede4')
D.text((34,845),'Original roof and historic shape study retained. No photographic texture, building position, foundation, or field accuracy implied.',font=font(12),fill='#aabec6')
img.save(O/'mclean-inn-matched-cpu.png',compress_level=9)
rows=[]
for i in range(2):
    a,b=[np.asarray(v[i]).astype('int16') for v in V];d=np.max(np.abs(a-b),axis=2)
    rows.append({'view':['whole near roof','oblique near first case'][i],'shapePixels':[int(x) for x in d.shape],
                 'anyRgbChange':int((d>0).sum()),'anyDeltaAtLeast4':int((d>=4).sum()),'maxRgbChange':int(d.max())})
assert all(x['anyDeltaAtLeast4']>0 for x in rows)
(O/'OFFLINE-PREVIEW.json').write_text(json.dumps({'scope':'Neutral matched authoring plate from fixed CPU orthographic frames; no real player route, optical or performance qualification.',
    'comparedModes':files,'reviews':rows},indent=2)+'\n')
