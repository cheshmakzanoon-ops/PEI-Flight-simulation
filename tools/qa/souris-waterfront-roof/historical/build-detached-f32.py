"""Clip one immutable author surface to the six proven existing roof triangles."""
import argparse,json,math
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import numpy as np

H=lambda p:sha256(p.read_bytes()).hexdigest()
MODEL='832da8bdc17bee21f4f2db6fea2d57fe9e880f1e0eaef6f4b35c892d24f16944'
SPLIT='2220bff2bdfe8e43802b01561fb930a9179ce0460d921c8322f2681fdebc3025'
NATIVE='9694208c2f6a2e77f7bd78dccc32a3a6d5146f4d12b80bb34748ddb2fa0722b7'
J=lambda p:json.loads(p.read_bytes())
cross=lambda a,b:float(a[0]*b[1]-a[1]*b[0])

def assemble(g,win,stock,shape):
    E=np.asarray(g['outlineNative'],float); c=np.asarray(g['center']);basis=np.asarray(win['basisNative']);ridge=win['ridge']
    coefficients=np.asarray(win['planeCoeffs'],float);orig=np.asarray(stock['world'])[12:15]
    if orig[1]!=0 or len(stock['triangles'])!=6 or E.shape!=(8,2):raise ValueError('incorrect original observable source')
    ll=np.asarray(shape['row']['footprint'],float)
    a=6378137.;rad=math.pi/180;phi=46.5*rad;ecc=6.69437999014e-3;t=1-ecc*math.sin(phi)**2
    m0=a*rad*math.cos(phi)/math.sqrt(t);m1=a*(1-ecc)*rad/t**1.5
    Wref=np.c_[(ll[:,0]+63.2)*m0,(46.5-ll[:,1])*m1]
    W={};oldfaces=[];reg=0.
    for tri in stock['triangles']:
        inds=[]
        for x,y,z in tri:
            q=np.asarray([x,z]);delta=np.linalg.norm(Wref-q,axis=1);i=int(delta.argmin());reg=max(reg,delta[i])
            if y!=stock['flatY'] or delta[i]>.002 or i in W and not np.array_equal(W[i],q):
                raise ValueError('disagreed with signed original float32 footprint cap')
            W[i]=q;inds.append(i)
        if len(set(inds))!=3:raise ValueError('failed source ownership')
        oldfaces.append(tuple(inds))
    if set(W)!=set(range(len(E))):raise ValueError('missed exact original source corner')
    frame=(E-c)@basis
    side={str(i):float(q-ridge) for i,q in enumerate(frame[:,1])}
    if not (min(side.values())<0<max(side.values())):raise ValueError('no bounded candidate crease')
    xy={str(i):q for i,q in enumerate(E)}
    world={str(i):q for i,q in W.items()}
    def height(q):
        u,v=(q-c)@basis;d=v-ridge
        return float(np.array([1,u,d,max(0.,d)])@coefficients)
    def split_edge(a,b):
        i,j=sorted((int(a),int(b)))
        a,b=str(i),str(j);key=a+':'+b
        if key not in xy:
            t=-side[a]/(side[b]-side[a])
            if not 0<t<1:raise ValueError('bad original crease intersection')
            xy[key]=(1-t)*xy[a]+t*xy[b]
            world[key]=(1-t)*world[a]+t*world[b]
        return key
    def clip(poly,sign):
        ans=[]
        for i,j in zip(poly,(*poly[1:],poly[0])):
            a,b=side[i]*sign,side[j]*sign
            if a>=0:ans.append(i)
            if a*b<0:ans.append(split_edge(i,j))
        return ans
    faces=[];old_area=0.;new_area=0.;edges=defaultdict(int)
    for i,points in enumerate(oldfaces):
        tri=tuple(map(str,points));p,q,r=(xy[k]for k in tri)
        a=cross(q-p,r-p);old_area+=abs(a)/2
        for sign in (-1,1):
            ring=clip(tri,sign)
            for j in range(1,len(ring)-1):
                cut=[ring[0],ring[j],ring[j+1]];p,q,r=(xy[k]for k in cut)
                b=cross(q-p,r-p)
                if a*b<=1e-9:raise ValueError('wrong cut winding or degenerate face')
                new_area+=abs(b)/2;faces.append([i,sign,*cut])
                for p,q in zip(cut,cut[1:]+cut[:1]):edges[tuple(sorted((p,q)))]+=1
    def closed_edge(a,b):
        if side[a]*side[b]<0:
            c=split_edge(a,b)
            return [(a,c),(c,b)]
        return [(a,b)]
    expected={tuple(sorted(e))for i in range(len(E))for e in closed_edge(str(i),str((i+1)%len(E)))}
    if abs(old_area-new_area)>1e-7 or len(faces)<6 or any(a not in (1,2)for a in edges.values()) or expected!={q for q,k in edges.items()if k==1}:
        raise ValueError('cut changed original source footprint topology')
    out={};max_f32=0.
    for k,w in sorted(world.items()):
        a=np.asarray([w[0]-orig[0],height(xy[k]),w[1]-orig[2]])
        b=a.astype('<f4').astype('f8');max_f32=max(max_f32,float(np.abs(a-b).max()));out[k]=b.tolist()
    if max_f32>.002:raise ValueError('detached shape loses source identity at float32')
    return {'stockOwner':'q130333/39','argumentProjection':'Some transitions below old walls can require future original seat validation.',
           'oldStockCount':len(oldfaces),'actualOriginalF32Faces':oldfaces,'signedAreaM2':old_area,'detachedFaces':faces,
           'nativeOriginalDatum':'EPSG2961/CGVD2013','oldWorldOrigin':orig.tolist(),'nativeVertexXY':{k:e.tolist()for k,e in xy.items()},
           'emittedVerticesLocalF32':out,
           'oldProjectedFootprintVertexMapMaxErrorM':float(reg),'maxLocalF32RoundTripM':max_f32,
           'outerRimIds':[list(q)for q in sorted(expected)]}

def main(a):
    if H(a.split)!=SPLIT or H(a.model)!=MODEL or H(a.native)!=NATIVE:raise ValueError('wrong immutable authority')
    win=J(a.model)['winner'];g=J(a.split);n=J(a.native)
    if not win or not n['complete'] or not n['everyApertureVisible']:raise ValueError('no author model or stock native proof')
    s=next(x for x in J(a.original)['rows']if (x['tile'],x['ordinal'])==('q130333',39))
    if not all(q['seal']['attributes']==s['attributes'] and q['sourceWorld']==s['world'] for q in n['frames']):
        raise ValueError('old submitted world triangles or float32 source changed')
    data=assemble(g,win,s,J(a.authority))
    data.update({'authorModelSHA256':MODEL,'nativeStockSHA256':NATIVE,'splitSHA256':SPLIT,'openedHeld':False,
        'scope':'Detached historical material geometry, original projected footprint untouched, no held reads nor application mount.'})
    with a.out.open('x') as f:f.write(json.dumps(data,indent=2,allow_nan=False)+'\n')
    print(json.dumps({'faces':len(data['detachedFaces']),'area':data['signedAreaM2'],'F32roundTripError':data['maxLocalF32RoundTripM'],'geometrySeal':H(a.out)}))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for a in ('split','model','native','original','authority','out'):p.add_argument(a,type=Path)
    main(p.parse_args())
