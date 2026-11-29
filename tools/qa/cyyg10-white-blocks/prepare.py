#!/usr/bin/env python3
"""Build a scratch copy of the real player, with readback instrumentation that never ships."""
from pathlib import Path
import argparse,shutil,subprocess
parser=argparse.ArgumentParser();parser.add_argument('work',type=Path);parser.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[3]);parser.add_argument('--stock-program',action='store_true',help='compare the original linked terrain program, not the shipping uniform veto');parser.add_argument('--no-build',action='store_true');args=parser.parse_args();r=args.repo.resolve();d=args.work.resolve();d.mkdir(parents=True,exist_ok=True)
if any(d.iterdir()):raise SystemExit('Use an empty scratch directory.')
q=Path(__file__).resolve().parent;a=d/'app';a.mkdir();shutil.copytree(r/'src',a/'src')
for s in ['index.html','vite.config.ts','package.json','package-lock.json','tsconfig.json']:shutil.copy2(r/s,a/s)
for s in ['node_modules','public']:(a/s).symlink_to(r/s,target_is_directory=True)
for s in ['tools/art/north-cape-lighthouse/north-cape-lens-draft.ts','tools/art/hangar9-nw-finish/hangar9-nw-cladding.ts','tools/art/summerside-station/roof-finish/rail-roof-finish.ts','tools/art/basin-head-cannery-finish/basin-waterfront-finish.ts']:
 dest=a/s;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(r/s,dest)
m=a/'src/main.ts';s=m.read_text();needle=' const names=options.has(';assert s.count(needle)==1;i=s.index('\n',s.index(needle));hook=(q/('stock-material.txt'if args.stock_program else 'snippet.txt')).read_text();prefix=''if args.stock_program else "import {runwayAtlas as QAAtlas} from './render/runway-paint.ts';\n";m.write_text(prefix+s[:i+1]+hook+s[i+1:])
if args.stock_program:
 w=a/'src/render/world.ts';s=w.read_text();f=[v for v in s.splitlines()if 'const landFragment=landFrag('in v];assert len(f)==1 and f[0].endswith(',datedCyyg10Here);');old=f[0].split('=landFrag(',1)[1].rsplit(',datedCyyg10Here);',1)[0];n='vertexShader:vertex,fragmentShader:smoothShoreTone(landFragment,tone)});';assert s.count(n)==1;w.write_text(s.replace(n,n+'\n    if(datedCyyg10Here)local.userData.qaExactOld=smoothShoreTone(landFrag('+old+'),tone);'))
else:
 g=a/'src/render/cyyg10-white-blocks.ts';s=g.read_text();n=' float heal=max(c10Heal(';assert s.count(n)==1;g.write_text(s.replace(n,(q/'signed-marker.glsl').read_text()+n))
(d/'qa').mkdir()
for s in ['compare.py'if args.stock_program else 'capture.py','serve.py','old-camera.json']:shutil.copy2(q/s,d/'qa'/s)
b=d/'build.mjs';b.write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});")
if not args.no_build:subprocess.run(['node',str(b)],cwd=d,check=True)
