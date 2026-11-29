"""Test ordinary player views with a disposable, instrumented copy of the sim."""
import argparse, shutil, subprocess, sys
from pathlib import Path

if sys.flags.optimize:
    raise SystemExit('Run without Python optimization: the replay uses assertion gates.')
here = Path(__file__).resolve().parent
p = argparse.ArgumentParser()
p.add_argument('--root', type=Path, default=here.parents[2])
p.add_argument('--out', type=Path, required=True)
p.add_argument('--chromium', type=Path, required=True)
a = p.parse_args()
root, out, chrome = a.root.resolve(), a.out.resolve(), a.chromium.resolve()
if out.exists() or out.is_relative_to(root):
    raise SystemExit('Use a new directory outside the source checkout.')
if not (root/'node_modules/vite/dist/node/index.js').is_file() or not chrome.is_file():
    raise SystemExit('Install the locked dependencies and specify a Chromium executable.')
app = out/'ordinary-src'
app.mkdir(parents=True)
for folder in ['src', 'tools']:
    shutil.copytree(root/folder, app/folder)
for folder in ['node_modules', 'public']:
    (app/folder).symlink_to(root/folder, target_is_directory=True)
for file in ['package.json', 'tsconfig.json', 'vite.config.ts', 'index.html']:
    shutil.copy2(root/file, app/file)
main = app/'src/main.ts'
s = main.read_text()
start = ' const drawWorld=()=>{\n'
assert s.count(start) == 1 and 'qaPropCapture' not in s and 'aircraft.setProp(propSpeed);' in s
main.write_text(s.replace(start, start+(here/'snippet.txt').read_text()))
build = ("import{build}from'./node_modules/vite/dist/node/index.js';"
         "await build({root:'.',build:{outDir:'dist',emptyOutDir:true,copyPublicDir:false}});")
with (out/'build.log').open('wb') as log:
    subprocess.run(['node','--input-type=module','-e',build], cwd=app, check=True,
                   stdout=log, stderr=subprocess.STDOUT)
subprocess.run([sys.executable,str(here/'capture.py'),str(out),str(chrome),str(root/'public')], check=True)
