#!/usr/bin/env python3
"""Offline verification of a rejected native game-mesh study. Does not install or fetch."""
from __future__ import annotations
from collections import Counter
from pathlib import Path
import argparse, gzip, hashlib, json, math, struct
ROOT = Path(__file__).resolve().parent
REGISTRY = "cc7bec9c15bd4f99dc99d7f084c3aa4ce53c7e3b745e5322dcc86b1ec550b96d"
def need(x, message):
    if not x: raise ValueError(message)
def digest(b): return hashlib.sha256(b).hexdigest()
def pinned(name, sha):
    b = (ROOT/name).read_bytes()
    need(digest(b)==sha, f"wrong {name} SHA-256")
    return b
def unpack():
    r=json.loads(pinned('geometry.json',REGISTRY));s=json.loads(pinned('stock-shell.json',r['stockSHA256']))
    payload=pinned('candidate-v3.f32.gz',r['packedSHA256']);need(len(payload)==r['packedBytes'],'packed length')
    p=gzip.decompress(payload);need(len(p)==r['decodedBytes'] and digest(p)==r['decodedSHA256'],'decompressed asset')
    base={};offset=0
    for k in r['sections']:
        name=k['name'];size=k['bytes'];need(size>0 and name not in base,'section registry')
        base[name]=p[offset:offset+size];offset+=size
    need(offset==len(p),'section lengths')
    versions={}
    for v in r['variants']:
        parts={}
        for name, data in base.items():
            o=bytearray(data);last=-1
            for idx,b in v['replacements'].get(name,[]):
                need(last<idx<len(o) and 0<=b<=255 and o[idx]!=b,'invalid byte replacement')
                o[idx]=b;last=idx
            bb=bytes(o);need(digest(bb)==v['sectionsSHA256'][name],f"{v['id']}:{name}");parts[name]=bb
        versions[v['id']]=parts
    need(list(versions)==['v1','v2','v3'],'version roster')
    return s, versions
def words(fmt,b):return list(struct.iter_unpack('<'+fmt,b))
def geometry(s, parts):
    p=words('fff',parts['position']);uv=words('ff',parts['uv']);normal=words('fff',parts['normal']);e=words('HHH',parts['faces'])
    parents=words('BBB',parts['parents']);rim=[a for a, in words('i',parts['rim-addresses'])];weights=[a for a, in words('f',parts['weight'])]
    need(len(p)==len(uv)==len(normal)==len(rim)==len(weights)==3389 and len(e)==len(parents)==6754,'buffer lengths')
    need(all(math.isfinite(x)for a in [*p,*uv,*normal]for x in a)and all(0<=k<=1 for k in weights),'finite values')
    co={tuple(t['ij']) for t in s['cells']};direct=Counter();maxs=0.;illegal=0;area=0.;badarea=0.
    for face,parent in zip(e,parents):
        need(max(face)<len(p) and tuple(parent[:2])in co and parent[2]in (0,1),'bad vertex or parent')
        a,b,c=[p[k]for k in face];x,y,z=[b[i]-a[i]for i in range(3)];u,v,w=[c[i]-a[i]for i in range(3)]
        nx,ny,nz=y*w-z*v,z*u-x*w,x*v-y*u
        need(ny>0,'reversed/empty projected face');gs=math.hypot(nx,nz)/ny;maxs=max(maxs,gs);area+=ny/2
        if gs>.45:illegal+=1;badarea+=ny/2
        for a,b in zip(face,face[1:]+face[:1]):direct[a,b]+=1
    need(max(direct.values())==1,'repeated directed edge')
    boundary={(rim[a],rim[b])for a,b in direct if (b,a)not in direct}
    expected={tuple(sorted(v))for v in s['edges']}
    need({tuple(sorted(v))for v in boundary}==expected and len(boundary)==22,'non-native boundary')
    for i,ix in enumerate(rim):
        if ix<0:continue
        need(weights[i]==0 and tuple(s['corners'][str(ix)])==p[i], 'old native rim mismatch')
    return {'vertices':len(p),'triangles':len(e),'unsplitOriginalEdges':len(boundary),'worldPlanAreaM2':area,'maximumTriangleSlopeMPerM':maxs,'facesAbove0p45':illegal,'areaAboveCeilingM2':badarea}
def main():
    arg=argparse.ArgumentParser(description=__doc__);arg.add_argument('--extract',type=Path,help='optional fresh empty directory for all seven channels of each variant');args=arg.parse_args()
    s,versions=unpack();result={v:geometry(s,d)for v,d in versions.items()}
    need([result[v]['facesAbove0p45'] for v in versions]==[19,0,0],'changed geometric verdict')
    need(abs(result['v1']['maximumTriangleSlopeMPerM']-.48288593939486885)<1e-12 and abs(result['v3']['maximumTriangleSlopeMPerM']-.4490001221433867)<1e-12,'native slope')
    d0,d1,d2=(versions[v]for v in ('v1','v2','v3'))
    fixed=('faces','parents','rim-addresses')
    need(all(d0[n]==d1[n]==d2[n]for n in fixed),'topology changed')
    def affected(name,fmt,x,y):
        return {i for i,(a,b)in enumerate(zip(words(fmt,x[name]),words(fmt,y[name])))if a!=b}
    r0,r1,r2=[words('fff',d['position'])for d in (d0,d1,d2)]
    w0,w1=[words('f',d['weight'])for d in (d0,d1)]
    raised=affected('position','fff',d0,d1);normals=affected('normal','fff',d0,d1)
    need(len(raised)==14 and len(normals)==37 and len(affected('weight','f',d0,d1))==14,'V2 scope')
    need(all(r0[j][::2]==r1[j][::2] and 0<w0[j][0]<1 and 0<w1[j][0]<1 for j in raised),'only transition heights move')
    need(all(0<w0[j][0]<1 for j in normals) and d0['uv']==d1['uv'],'old and full normal/UV duty')
    need(max(abs(r0[i][1]-r1[i][1])for i in raised)<.056357,'V2 adjustment')
    near={2499,2771}
    need(affected('position','fff',d1,d2)==affected('uv','ff',d1,d2)==near and d1['normal']==d2['normal'] and d1['weight']==d2['weight'],'V3 scope')
    need(all(w1[i][0]==0 and math.hypot(r1[i][0]-r2[i][0],r1[i][2]-r2[i][2])<=.0061 for i in near),'V3 displacement limit')
    if args.extract:
        dest=args.extract;dest.mkdir(parents=True,exist_ok=True);need(not any(dest.iterdir()),'use an empty output directory')
        for key,buf in versions.items():
            d=dest/key;d.mkdir()
            for name,b in buf.items():(d/(name+'.bin')).write_bytes(b)
    print(json.dumps({'scope':'outcome remains HOLD; game not modified','mesh':result},indent=2))
if __name__=='__main__':main()
