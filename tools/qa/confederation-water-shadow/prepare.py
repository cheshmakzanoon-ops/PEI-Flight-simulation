"""Build an isolated instrumentation copy of the usual simulator."""
import argparse
import shutil
import subprocess
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument('work', type=Path)
work = p.parse_args().work.resolve()
tool = Path(__file__).resolve().parent
repo = tool.parents[2]
app = work/'app'
if app.exists() or not (repo/'node_modules/vite').exists():
    raise SystemExit('Use a new work directory and run npm ci at the repository root first.')
shutil.copytree(repo/'src', app/'src')
for name in ('index.html','package.json','package-lock.json','vite.config.ts','tsconfig.json'):
    shutil.copy2(repo/name, app/name)
for name in ('node_modules','tools','public'):
    (app/name).symlink_to(repo/name, target_is_directory=True)
main = app/'src/main.ts'
source = "import {visualBridgeAt as QAsunAt,BRIDGE_LENGTH as QAsunLen} from './sim/confederation.ts';\n"+main.read_text()
end = source.index('\n',source.index(' const names=options.has('))
main.write_text(source[:end+1]+(tool/'snippet.txt').read_text()+source[end+1:])
material = app/'src/render/bridge-water-sun.ts'
source = material.read_text()
base = 'const use=!!crop&&crop.z>0'
if source.count(base)!=1:
    raise SystemExit('Unexpected water receiver revision')
material.write_text(source.replace(base, "const use=!Reflect.get(window,'__qaNoShadeCrop')&&!!crop&&crop.z>0"))
qa = work/'qa'
qa.mkdir()
shutil.copy2(tool/'../confederation-east-grade/serve.py',qa/'serve.py')
shutil.copy2(tool/'capture.py',qa/'capture.py')
build = work/'build.mjs'
build.write_text("import {build} from './app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
subprocess.run(['node',str(build)],cwd=work,check=True)
