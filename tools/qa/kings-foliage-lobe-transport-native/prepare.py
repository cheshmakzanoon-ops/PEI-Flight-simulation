"""Rebuild only; does not open any browser or network connection."""
from pathlib import Path
import argparse,hashlib,shutil,subprocess,json,sys,os
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2];sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main(repo,d,out):
 out.mkdir(parents=True,exist_ok=False);(out/'public').mkdir();(out/'src/contract').mkdir(parents=True);(out/'src/literal-f32').mkdir();Q=repo/'tools/qa/kings-foliage-lobe-transport';e={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'}
 provenance=json.loads((d/'q625-source-and-bundle.json').read_bytes())
 for n in['contract/data-textures.mts','contract/no-raster-probe.mts','literal-f32/role-address.ts']:shutil.copyfile(Q/n,out/'src'/n)
 for src,dst in [(HERE/'capture.py','capture.py'),(HERE/'oracle.py','oracle.py'),(HERE/'main.ts','src/main.ts'),(HERE/'fixture.html','public/index.html'),(d/'protocol.md','PROTOCOL.md')]:shutil.copyfile(src,out/dst)
 subprocess.run([sys.executable,str(Q/'replay.py'),'--repo',str(repo),'--docs',str(repo/'docs/qa/kings-foliage-lobe-transport'),'--emit-table',str(out/'public/directions.bin')],check=True,env=e,stdout=subprocess.DEVNULL)
 (out/'node_modules').symlink_to((repo/'node_modules').resolve(),target_is_directory=True);subprocess.run([str(out/'node_modules/.bin/esbuild'),'src/main.ts','--bundle','--format=iife','--platform=browser','--target=chrome120','--minify','--outfile=public/probe.js'],cwd=out,check=True,env=e)
 (out/'expected.json').write_bytes(subprocess.check_output([sys.executable,str(out/'oracle.py')],cwd=out,env=e));assert sha(out/'expected.json')==sha(d/'expected.json')
 shutil.copyfile(d/'FROZEN.sha256',out/'FROZEN.sha256')
 for line in(out/'FROZEN.sha256').read_text().splitlines():
  v,n=line.split(None,1);assert sha(out/n)==v,n
 r=json.loads((d/'native-words.json').read_bytes());n=r['native'];p=json.loads((out/'expected.json').read_bytes());assert r['manifest']==sha(out/'FROZEN.sha256') and r['complete']and r['errors']==[] and r['native']['forbidden']==[]
 assert sha(d/'native-words.json')==provenance['nativeRawReceipt']and n['before']==n['after']==provenance['inputTable']
 assert len(n['draws'])==len(n['allReads'])==len(n['snapshots'])==8 and n['allReads']==[3330048]*8
 for a,b,c,s in zip(n['draws'],n['snapshots'],p['cases'],n['result']['cases'],strict=True):
  assert a['args']==[0,0,69376]and a['target']==0 and a['rasterDiscard'] and a['feedbackActive']and a['color']==[False]*4 and not a['depth']
  assert b['case']==c['case']==s['case']and b['sha']==c['rawSHA256']and b['n']==c['sizeBytes']and s['accepted']==c['accepted']
 independent=json.loads((d/'independent-words.json').read_bytes());assert sha(d/'independent-words.json')=='f014f10f5e4b2f8048e8902dacc177e21212ff2a0b4aaea806cf49cd87fb96f6'and independent['receipt']==sha(d/'native-words.json')
 assert all(k['sha']==v['rawSHA256']and k['nATIVEValid']==v['accepted']for k,v in zip(independent['checks'],p['cases'],strict=True))
 assert n['uploads'][0]['sha']==n['before']and n['uploads'][1]['sha']==p['wordAndRoleBytesSHA']and n['store']==[[1,3553,1,34836,256,271],[2,3553,1,33334,256,271]]
 print('Verified exact historical eight raw digests against regenerated original data and precomputed outcomes. No fresh WebGL run. Runnable fixture:',out)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--repo',type=Path,default=ROOT);p.add_argument('--docs',type=Path,default=ROOT/'docs/qa/kings-foliage-lobe-transport/native');p.add_argument('--out',type=Path,required=True);a=p.parse_args();main(a.repo.resolve(),a.docs.resolve(),a.out.resolve())
