"""Replay the original-only proposal and its strict rejection in a new private workspace. Never writes into the game."""
from pathlib import Path
import argparse,hashlib,json,tempfile,shutil,subprocess,sys,os
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2];H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main(root,document,older):
 pins=json.loads((HERE/'expected.json').read_bytes());esc={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'}
 for rel,sha in pins['docs'].items():assert H(document/rel)==sha,rel
 for rel,sha in pins['source'].items():assert H(HERE/rel)==sha,rel
 for rel,sha in json.loads((document/'published-kings-corpus.json').read_bytes()).items():assert H(older/rel)==sha,rel
 with tempfile.TemporaryDirectory()as tmp:
  d=Path(tmp)
  for rel in pins['docs']:shutil.copyfile(document/rel,d/rel)
  for rel in pins['source']:shutil.copyfile(HERE/rel,d/rel)
  def run(name,*args):subprocess.run([sys.executable,str(d/name),*[str(x)for x in args]],cwd=d,check=True,env=esc)
  run('verify-original.py',root);assert H(d/'CANONICAL-SOURCE-RESULT.json')==pins['docs']['CANONICAL-SOURCE-RESULT.json']
  native=d/'poses';native.mkdir()
  for q in json.loads((older/'native-meta.json').read_bytes()):
   (native/(q['name']+'.json')).write_text(json.dumps(q,separators=(',',':'),allow_nan=False))
  run('geometry-and-classes.py',root,native);assert H(d/'SOURCE-SEMANTICS-AND-PLACEMENT.json')==pins['docs']['SOURCE-SEMANTICS-AND-PLACEMENT.json']
  run('old-material-qualification.py',root,older);assert H(d/'OLD-NATIVE-MATERIAL-RESULT.json')==pins['docs']['OLD-NATIVE-MATERIAL-RESULT.json'];print('Verified exact original painter, fixed registered positions, bound old masks and historical HOLD. Nothing installed.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--project',type=Path,default=ROOT);p.add_argument('--docs',type=Path,default=ROOT/'docs/qa/kings-woodland-source-material');p.add_argument('--old',type=Path,default=ROOT/'docs/qa/kings-woodland-old-roles');v=p.parse_args();main(v.project.resolve(),v.docs.resolve(),v.old.resolve())
