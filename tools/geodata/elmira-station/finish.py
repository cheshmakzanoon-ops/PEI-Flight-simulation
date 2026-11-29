#!/usr/bin/env python3
"""Reproduce the two original, photo-free 256px physical finish inputs from the roof studio's deterministic texels."""
from pathlib import Path
import argparse,hashlib
from PIL import Image
ap=argparse.ArgumentParser();ap.add_argument('output',type=Path,help='output from bake.mjs');a=ap.parse_args();d=a.output.resolve();sha=lambda b:hashlib.sha256(b).hexdigest()
for name,mode,digest in [('shingle-coat','RGB','2a752ea381961e7ac82fd36bd7811cabfa91ffcc74b1d04e43a541c17ec411d1'),('shingle-nr','RGBA','2138c29ca83660ce21ffc8c5a9cea42877679c894401e16711dff37de7678bef')]:
 raw=(d/(name+'.raw')).read_bytes();assert sha(raw)==digest;dst=d/(name+'.webp');Image.frombytes(mode,(256,256),raw).save(dst,lossless=True,method=6,exact=True);assert Image.open(dst).convert(mode).tobytes()==raw;print(name,':',len(raw),'raw bytes',digest,'lossless file',sha(dst.read_bytes()))
