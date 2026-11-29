"""Regenerate the stored model geometry and both analytical decisions; optionally recheck the complete source framebuffer."""
from pathlib import Path
import argparse, subprocess, json, hashlib, tempfile, shutil, sys
p=argparse.ArgumentParser(); p.add_argument('repository', type=Path); p.add_argument('--raw',type=Path,help='Optional exact stock capture directory containing receipt.json + 0-real/A/B/NA/NB.png and 1-*') ; a=p.parse_args()
repo=a.repository.resolve(); tool=Path(__file__).resolve().parent; docs=repo/'docs/qa/seacow-sky-gap'; expect=json.loads((docs/'source-receipt.json').read_text()); sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
def run(*args,**kwargs):return subprocess.run([str(v) for v in args],check=True,**kwargs)
with tempfile.TemporaryDirectory() as scratch:
 base=Path(scratch); ray=base/'ray'; ray.mkdir()
 with open(ray/'pins.json','w') as outf:run('node','--experimental-transform-types','--disable-warning=ExperimentalWarning',tool/'emit.mjs',repo,ray,stdout=outf)
 run(sys.executable,tool/'stock-rim.py',ray,stdout=subprocess.DEVNULL)
 for script,target in [('old-crest.py','old.py'),('inward.py','inward.py')]:shutil.copyfile(tool/script,base/target)
 shutil.copyfile(docs/'old-crest-prelock.json',base/'LOCK.json');shutil.copyfile(docs/'inward-prelock.json',base/'ONE-POSITIVE-PRELOCK.json')
 run(sys.executable,base/'old.py',ray,repo,stdout=subprocess.DEVNULL);run(sys.executable,base/'inward.py',ray,repo,stdout=subprocess.DEVNULL)
 assert sha(base/'DRY-RECEIVER.json')==expect['sha256']['dry'] and sha(base/'SEALED-TOPOLOGY.json')==sha(docs/'inward-hold.json')
 if a.raw:
  raw=a.raw.resolve(); assert sha(raw/'receipt.json')==expect['sha256']['nativeReceipt']
  for v,hashval in expect['pngSha256'].items():assert sha(raw/v)==hashval
  (base/'raw').symlink_to(raw,target_is_directory=True)
  run(sys.executable,tool/'sky-rays.py',base,repo,stdout=subprocess.DEVNULL)
  assert sha(ray/'sky-rim-score.json')==expect['sha256']['rays']
 print('HOLD: old crest and strictly positive connection; no geometry submitted.'+(' Full original native-ray checksum matched.' if a.raw else ' Optical census not rerun (no signed raw supplied).'))
