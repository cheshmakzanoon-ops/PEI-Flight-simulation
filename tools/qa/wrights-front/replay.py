"""Matched normal-flight render of the actual registered Paul’s Bluff actor."""
import argparse
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys

if sys.flags.optimize:
    raise SystemExit('Run without Python optimization so identity and scene gates execute.')
here = Path(__file__).resolve().parent
p = argparse.ArgumentParser()
p.add_argument('--root', type=Path, default=here.parents[2])
p.add_argument('--out', type=Path, required=True)
p.add_argument('--chromium', type=Path, required=True)
p.add_argument('--shadow', action='store_true', help='Compare only the projected ground shadow')
a = p.parse_args()
src, workspace, chrome = a.root.resolve(), a.out.resolve(), a.chromium.resolve()
if workspace.exists() or workspace.is_relative_to(src):
    raise SystemExit('Choose an unused output directory outside the project checkout.')
if not chrome.is_file() or not (src/'node_modules/vite/dist/node/index.js').is_file():
    raise SystemExit('Install the locked npm dependencies and specify Chromium.')
app, qa = (workspace/item for item in ('app', 'qa'))
app.mkdir(parents=True)
qa.mkdir()
for folder in ['src', 'tools']:
    shutil.copytree(src/folder, app/folder)
for folder in ['public', 'node_modules']:
    (app/folder).symlink_to(src/folder, target_is_directory=True)
for file in ['index.html', 'package.json', 'tsconfig.json', 'vite.config.ts']:
    shutil.copy2(src/file, app/file)
old_qa = here.parent/'victoria-seaport'
shutil.copy2(old_qa/'serve.py', qa/'serve.py')
capture = qa/'capture.py'
old = (old_qa/'capture.py').read_text()
assert old.count('enumerate([0,57,105])') == 1
capture.write_text(old.replace('victoria-seaport', 'wrights-front-bluff')
                        .replace('enumerate([0,57,105])', 'enumerate([0,38])'))
main = app/'src/main.ts'
source = main.read_text()
insertion = '  if(diagnostic&&capeLightPreview)'
assert source.count(insertion) == 1 and '__victoriaFrame' not in source
probe = 'shadow-snippet.txt' if a.shadow else 'snippet.txt'
main.write_text(source.replace(insertion, (here/probe).read_text()+'\n'+insertion))
build = ("import{build}from'./node_modules/vite/dist/node/index.js';"
         "await build({root:'.',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});")
with (workspace/'build.log').open('wb') as log:
    subprocess.run(['node', '--input-type=module', '-e', build], cwd=app, check=True, stdout=log, stderr=subprocess.STDOUT)
def run_capture(name):
    with socket.socket() as loc:
        loc.bind(('127.0.0.1', 0))
        port = loc.getsockname()[1]
    subprocess.run([sys.executable, str(capture), str(workspace), str(port), name],
                   check=True, env={**os.environ, 'PEI_CHROME': str(chrome)})
    directory=workspace/name
    report=json.loads((directory/'receipt.json').read_text())
    assert not report['errors']
    return [(directory,i,pose) for i,pose in enumerate(report['poses'])]

if a.shadow:
    script=capture.read_text()
    assert script.count('  first=None\n  for i,distance in enumerate([0,38]):')==1
    records=[]
    for i,n in enumerate((0,38)):
        # A fresh software-browser process per set of seven full PNGs
        # keeps the readback fixture bounded on memory-limited machines.
        term=f'  for i,distance in enumerate([{n}]):'
        prefix="  live=p.evaluate('window.__victoriaReady()');first=[live['x'],live['z']]\n" if n else '  first=None\n'
        capture.write_text(script.replace('  first=None\n  for i,distance in enumerate([0,38]):',prefix+term))
        records+=run_capture(f'shadow-{i}')
else:
    records=run_capture('frames')
assert len(records)==2
for directory,i,pose in records:
    quality=pose['score']
    new, stock=(pose['frames'][k] for k in ('ordinary','stock'))
    assert pose['live']['vacancy'] and pose['live']['interested']=='12-16'
    assert pose['pose']['site']=='wrights-front-bluff' and pose['pose']['mode']=='flight'
    assert abs(pose['base']['base']-2.0412647637)<1e-5
    triangles = 24 if a.shadow else 220
    assert new['calls']==stock['calls']+1 and new['triangles']==stock['triangles']+triangles
    assert quality['restore'] and quality['pixels'] >= (30 if a.shadow else 125)
    assert quality['alphaDiff']==quality['beyondMask']==quality['beyondPrism']==quality['guardOutside']==0
    if a.shadow:
        import numpy as np
        from PIL import Image
        def rgba(name):
            return np.asarray(Image.open(directory/f'{i}-{name}.png').convert('RGBA')).astype(np.int16)
        shaded, base, dark, light = (rgba(n) for n in ('ordinary','stock','towerBlack','towerWhite'))
        opaque = np.min(light[:,:,:3]-dark[:,:,:3], axis=2)>=250
        touched = np.any(shaded[:,:,:3]!=base[:,:,:3], axis=2)
        assert np.count_nonzero(opaque)>100 and not np.any(opaque & touched)
        print(f'Pose {i}: {np.count_nonzero(opaque)} fully opaque tower pixels unchanged.')
print(f'PASS: two normal flight poses and one {triangles}-triangle added draw.')
