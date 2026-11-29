"""Prepare a disposable test build without modifying the actual checkout."""
import argparse,shutil,subprocess
from pathlib import Path
P=argparse.ArgumentParser();P.add_argument('work',type=Path);A=P.parse_args();work=A.work.resolve();repo=Path(__file__).resolve().parents[3];root=Path(__file__).resolve().parent;app=work/'app'
if not (repo/'node_modules/vite').exists():raise SystemExit('Run npm ci in the same source checkout first.')
if app.exists():raise SystemExit('Use a new work directory, not the source checkout.')
work.mkdir(parents=True,exist_ok=True);shutil.copytree(repo/'src',app/'src')
for name in ['index.html','package.json','package-lock.json','vite.config.ts','tsconfig.json']:shutil.copy2(repo/name,app/name)
for name in ['node_modules','tools','public']:(app/name).symlink_to(repo/name,target_is_directory=True)
# This is diagnostic-only instrumentation; start and advance the real ordinary flight.
p=app/'src/main.ts';s=p.read_text();before="""import {visualBridgeAt as QAnewAt,bridgeAt as QAoldAt,BRIDGE_LENGTH as QAlen} from './sim/confederation.ts';
const QAoldBridge=(scene:THREE.Scene)=>addConfederationBridge(scene,'legacy');
""";s=before+s;where=s.index(" const names=options.has(");stop=s.index('\n',where);p.write_text(s[:stop+1]+(root/'snippet.txt').read_text()+s[stop+1:])
(work/'qa').mkdir(exist_ok=True)
for name in ['serve.py','capture.py'] :shutil.copy2(root/name,work/'qa'/name)
shutil.copy2(root/'geometry-check.mjs',app/'grade-mesh-check.mjs')
b=work/'build-native.mjs';b.write_text("import {build} from './app/node_modules/vite/dist/node/index.js'; await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
subprocess.run(['node',str(b)],cwd=work,check=True)
