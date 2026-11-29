"""Resolve original OSM Way.refs packed sint64s to OGR's geometry; ID equality, never nearest geometry."""
import json,struct,zlib
from pathlib import Path

def uv(b,i):
    r=0;s=0
    while i<len(b):
        v=b[i];i+=1;r|=(v&127)<<s
        if v<128:return r,i
        s+=7
        if s>63:raise ValueError('unbounded varint')
    raise ValueError('truncated field')
def fields(b):
    i=0
    while i<len(b):
        k,i=uv(b,i);n,w=divmod(k,8)
        if w==0:v,i=uv(b,i)
        elif w==2:
            m,i=uv(b,i);v=b[i:i+m];i+=m
        elif w in (1,5):
            m=8 if w==1 else 4;v=b[i:i+m];i+=m
        else:raise ValueError(w)
        yield n,v
def collect(src,wanted):
    out={}
    with src.open('rb')as f:
      while (length:=f.read(4)):
        h=dict(fields(f.read(struct.unpack('>I',length)[0])));b=f.read(h[3])
        if h[1]!=b'OSMData':continue
        blob=dict(fields(b));flat=blob.get(1)or zlib.decompress(blob[3]);assert len(flat)==blob.get(2,len(flat))
        for tag,grp in fields(flat):
            if tag!=2:continue
            for kind,way in fields(grp):
                if kind!=3:continue
                wf=iter(fields(way));key,idx=next(wf);assert key==1
                if idx not in wanted:continue
                seq=next(v for t,v in wf if t==8);i=0;last=0;ids=[]
                while i<len(seq):
                    k,i=uv(seq,i);last+=(k>>1)^-(k&1);ids.append(last)
                out[idx]=ids
    assert set(out)==wanted
    return out
if __name__=='__main__':
    p=Path('.');d=collect(p/'source.osm.pbf',{int(w['id']) for w in json.loads((p/'lines.json').read_text())})
    (p/'way-refs.json').write_text(json.dumps(d,separators=(',',':')));print('verified ways',len(d))
