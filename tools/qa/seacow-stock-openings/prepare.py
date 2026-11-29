from pathlib import Path
import subprocess,sys
src=Path(__file__).resolve().parents[3]
here=Path(__file__).resolve().parent
out=Path(sys.argv[1]);out.mkdir();app=out/'app';app.mkdir();qa=out/'qa';qa.mkdir()
tracked = [
    'src', 'index.html', 'package.json', 'tsconfig.json', 'vite.config.ts',
    'tools/art/hangar9-nw-finish', 'tools/art/basin-head-cannery-finish',
    'tools/art/north-cape-lighthouse', 'tools/art/summerside-station/roof-finish',
    'tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz',
]
with subprocess.Popen([
        'git', '-C', str(src), 'archive', 'a8aba43331ae4896141bf29d40e45763929571ae', *tracked
], stdout=subprocess.PIPE) as tree:
    assert tree.stdout is not None
    subprocess.run(['tar', '-x', '-C', str(app)], stdin=tree.stdout,check=True)
    tree.stdout.close()
    if tree.wait(): raise RuntimeError('could not extract the pinned player tree')

(app/'node_modules').symlink_to(src/'node_modules',target_is_directory=True)
(app/'public').symlink_to(src/'public',target_is_directory=True)
main=app/'src/main.ts';s=main.read_text()
needle='    else if(seacowClay)seacowClay.render(()=>renderer.render(scene,camera));\n    else renderer.render(scene,camera);'
assert s.count(needle)==1
s=s.replace(needle,'''    else if(seacowClay)seacowClay.render(()=>renderer.render(scene,camera));
    else{
     const ordinary=()=>renderer.render(scene,camera);
     if(!stockOpeningWitness.take(renderer,scene,camera,buildings,SITES[activeSite].id,ui.mode,view,f,ordinary))ordinary();
    }''')
main.write_text("import {stockOpeningWitness} from './render/stock-opening-witness.ts';\n"+s)
(app/'src/render/stock-opening-witness.ts').write_bytes((here/'witness.ts').read_bytes())
(app/'src/render/stock-opening-fit.ts').write_bytes((here/'material.ts').read_bytes())
(qa/'capture.py').write_bytes((here/'capture.py').read_bytes())
(qa/'serve.py').write_bytes((here/'serve.py').read_bytes())
(out/'build.mjs').write_text("import{build}from'./app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});\n")
