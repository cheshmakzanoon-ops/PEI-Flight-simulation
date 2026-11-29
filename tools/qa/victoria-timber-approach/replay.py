"""Render only the added timber approach on/off in genuine Victoria Chase flight."""
import argparse
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys

if sys.flags.optimize:
    raise SystemExit('Run without Python optimization so the witness assertions run.')
here = Path(__file__).resolve().parent
p = argparse.ArgumentParser()
p.add_argument('--root', type=Path, default=here.parents[2])
p.add_argument('--out', type=Path, required=True)
p.add_argument('--chromium', type=Path, required=True)
a = p.parse_args()
src, workspace, chrome = a.root.resolve(), a.out.resolve(), a.chromium.resolve()
if workspace.exists() or workspace.is_relative_to(src):
    raise SystemExit('Use a new working directory outside the input checkout.')
if not chrome.is_file() or not (src/'node_modules/vite/dist/node/index.js').is_file():
    raise SystemExit('Install the locked dependencies and specify Chromium.')

app, qa = (workspace/item for item in ('app', 'qa'))
app.mkdir(parents=True)
qa.mkdir()
for folder in ['src', 'tools']:
    shutil.copytree(src/folder, app/folder)
for folder in ['public', 'node_modules']:
    (app/folder).symlink_to(src/folder, target_is_directory=True)
for file in ['index.html', 'package.json', 'tsconfig.json', 'vite.config.ts']:
    shutil.copy2(src/file, app/file)
for file in ['serve.py', 'capture.py']:
    shutil.copy2(here.parent/'victoria-seaport'/file, qa/file)
capture = qa/'capture.py'
old = capture.read_text()
assert old.count('enumerate([0,57,105])') == 1
capture.write_text(old.replace('enumerate([0,57,105])', 'enumerate([0,57])'))

main = app/'src/main.ts'
source = main.read_text()
insertion = '  if(diagnostic&&capeLightPreview)'
assert source.count(insertion) == 1 and '__victoriaFrame' not in source
main.write_text(source.replace(insertion, (here/'snippet.txt').read_text()+'\n'+insertion))
build = ("import{build}from'./node_modules/vite/dist/node/index.js';"
         "await build({root:'.',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});")
with (workspace/'build.log').open('wb') as log:
    subprocess.run(['node', '--input-type=module', '-e', build], cwd=app, check=True, stdout=log, stderr=subprocess.STDOUT)
with socket.socket() as local:
    local.bind(('127.0.0.1', 0))
    port = local.getsockname()[1]
subprocess.run([sys.executable, str(capture), str(workspace), str(port), 'frames'],
               check=True, env={**os.environ, 'PEI_CHROME': str(chrome)})
receipt = json.loads((workspace/'frames/receipt.json').read_text())
assert not receipt['errors'] and len(receipt['poses']) == 2
for pose in receipt['poses']:
    quality = pose['score']
    frame, stock = (pose['frames'][n] for n in ('ordinary', 'stock'))
    assert frame['calls'] == stock['calls'] + 1 and frame['triangles'] == stock['triangles'] + 420
    assert quality['restore'] and quality['pixels'] >= 25
    assert quality['alphaDiff'] == quality['beyondMask'] == quality['beyondPrism'] == 0
    assert pose['pose']['mode'] == 'flight' and pose['live']['vacancy']
print('PASS: two real Victoria player poses, single unchanged source scene and 420-triangle board draw.')
