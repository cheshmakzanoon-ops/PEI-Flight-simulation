#!/usr/bin/env python3
"""Rebuild the final 16:9 player or detached optical observer without editing the checkout."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess

here = Path(__file__).resolve().parent
p = argparse.ArgumentParser(description=__doc__)
p.add_argument('out', type=Path)
p.add_argument('mode', choices=('product', 'optical'))
p.add_argument('--repo', type=Path, default=here.parents[2])
a = p.parse_args()
root, out = a.repo.resolve(), a.out.resolve()
app, qa = out / 'app', out / 'qa'
def verify(where, manifest):
    for line in (here / manifest).read_text().splitlines():
        digest, name = line.split('  ', 1)
        if sha256((where / name).read_bytes()).hexdigest() != digest:
            raise RuntimeError('Source does not match the released view: ' + name)
verify(root, 'PLAYER.sha256')
out.mkdir()
qa.mkdir()
app.mkdir()
shutil.copytree(root / 'src', app / 'src')
for name in ('index.html', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts'):
    shutil.copy2(root / name, app / name)
for name in ('node_modules', 'public', 'tools'):
    (app / name).symlink_to(root / name, target_is_directory=True)
shutil.copy2(here / 'build.mjs', out)
for name in ('serve.py', 'capture.py', 'viewport-controls.py'):
    shutil.copy2(here / name, qa)
if a.mode == 'optical':
    subprocess.run(['git', 'apply', '--unidiff-zero', str(here / 'optical-main.patch')], cwd=app, check=True)
    shutil.copy2(here / 'woodland-air-witness.ts', app / 'src/render')
    shutil.copy2(root / 'tools/qa/georgetown-woodland-air/air.ts', app / 'src/render/woodland-air-study.ts')
    raw = subprocess.check_output(['node', '--experimental-transform-types',
        str(root / 'tools/qa/georgetown-woodland-air/source.mjs'), str(app),
        str(root / 'docs/qa/regional-roof-screen/georgetown-stock-native.json')])
    (out / 'source.json').write_bytes(raw)
    roots = json.loads(raw)['records']
    if len(roots) != 1281:
        raise RuntimeError('Original streamed roster does not match the compiled study')
    (app / 'src/render/woodland-air-keys.ts').write_text(
        'export const stockRoster:number[][]=' + json.dumps(roots, separators=(',', ':')) + ';\n')
    verify(app, 'OPTICS.sha256')
subprocess.run(['node', 'app/node_modules/typescript/bin/tsc', '-p', 'app/tsconfig.json'], cwd=out, check=True)
subprocess.run(['node', 'build.mjs'], cwd=out, check=True)
