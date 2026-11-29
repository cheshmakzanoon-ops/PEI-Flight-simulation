#!/usr/bin/env python3
"""Build the two measured Georgetown HiDPI copies, never editing the checkout."""
from pathlib import Path
import argparse
import shutil
import subprocess
import sys

HERE = Path(__file__).resolve().parent
p = argparse.ArgumentParser(description=__doc__)
p.add_argument('out', type=Path)
p.add_argument('mode', choices=('optical', 'product'))
p.add_argument('--repo', type=Path, default=HERE.parents[2])
a = p.parse_args()
out, repo = a.out.resolve(), a.repo.resolve()
old = repo / 'tools/qa/georgetown-air-option/prepare.py'
subprocess.run([sys.executable, str(old), str(out), a.mode], check=True)
app = out / 'app'
subprocess.run(['patch', '--batch', '--fuzz=0', '-p1', '-i', str(HERE / (a.mode + '.patch'))],
               cwd=app, check=True)
shutil.copyfile(HERE / 'source/viewport.ts', app / 'src/render/georgetown-woodland-air/viewport.ts')
name = 'capture.py' if a.mode == 'optical' else 'viewport-controls.py'
shutil.copyfile(HERE / 'qa' / name, out / 'qa' / name)
subprocess.run([str(app / 'node_modules/.bin/tsc'), '-p', 'app/tsconfig.json', '--noEmit'],
               cwd=out, check=True)
subprocess.run(['node', 'build.mjs'], cwd=out, check=True)
subprocess.run(['sha256sum', '-c', str(HERE / (a.mode + '-dist.sha256'))], cwd=out, check=True)
