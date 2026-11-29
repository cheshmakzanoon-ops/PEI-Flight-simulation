#!/usr/bin/env python3
"""Materialize verified derived geometry in a fresh directory. No network unless --online-author."""
from pathlib import Path
import argparse,gzip,hashlib,json,shutil,subprocess,sys
root=Path(__file__).resolve().parent;src=root/'source';geom=root/'geometry'
seal='24d1fcb1c2835fb79378d66ab60a5e59c53f7a763514e182519983d3879fb500'
sha=lambda b:hashlib.sha256(b).hexdigest()
def need(test,msg):
 if not test: raise ValueError(msg)
pa=argparse.ArgumentParser(description=__doc__);pa.add_argument('output',type=Path);pa.add_argument('--online-author',action='store_true',help='fetch signed author-only source via original conditional ranges and rebake every surface byte');a=pa.parse_args()
out=a.output.resolve();out.mkdir(exist_ok=True,parents=True);need(not any(out.iterdir()),'use an empty output directory')
m=(src/'CANDIDATE-SHA256SUMS').read_bytes();need(sha(m)==seal,'original pre-unblind source and mesh seal');(out/'CANDIDATE-SHA256SUMS').write_bytes(m)
allow={n:k for k,n in [x.split(maxsplit=1) for x in m.decode().splitlines()]};need(len(allow)==22,'complete signed manifest')
for n in allow:
 need(Path(n).name==n,'expected flat filenames')
 if (src/n).exists():
  v=(src/n).read_bytes();need(sha(v)==allow[n],'signed source '+n);(out/n).write_bytes(v)
wire=json.loads((geom/'wire.json').read_bytes());packed=(geom/'farm-v2.bin.gz').read_bytes();need(len(packed)==68699 and sha(packed)==wire['compressedSHA256']=='eb19bd79ace4d910eeafb9fc7edd260674768628fc104485e43b5ca9351c0092','derived compressed mesh')
raw=gzip.decompress(packed);need(len(raw)==145100 and sha(raw)==wire['runtimeWireSHA256']=='53fab1405dd628470c5fa12689787de077745911b01f2a78011805095c6aa996','uncompressed mesh')
sections={'position':'position.bin','normal':'normal.bin','uv':'uv.bin','faces':'faces.bin','rimOriginalI32':'rim-addresses.bin','weight':'weight.bin'};end=0
for x in wire['sections']:
 b=raw[x['offset']:x['offset']+x['bytes']];need(end==x['offset'] and len(b)==x['bytes'] and sha(b)==x['sha256'],'section '+x['name']);end+=len(b)
 if x['name'] in sections:(out/sections[x['name']]).write_bytes(b)
need(end==len(raw),'section coverage');(out/'parents.bin').write_bytes(gzip.decompress((geom/'parents.bin.gz').read_bytes()))
if a.online_author:
 subprocess.run([sys.executable,str(src/'custodian.py'),str(out/'author-cells.json'),str(out)],check=True)
 subprocess.run([sys.executable,str(out/'build.py'),str(out)],check=True)
 subprocess.run([sys.executable,str(src/'core-area.py'),str(out)],check=True)
for name,stamp in allow.items():
 if name=='author-dtm.json' and not a.online_author:continue
 need(sha((out/name).read_bytes())==stamp,'exact signed '+name)
print(f"{'All 22 inputs and outputs' if a.online_author else 'All 21 non-raw entries'} match {seal}.")
