"""Map exact signed old footprint ranges to possible original survey naming cells only."""
import json,gzip,hashlib,subprocess,os,sys
from pathlib import Path
C,D=map(Path,sys.argv[1:]); src=C/'public/world/buildings'
s=json.loads((D/'screen.json').read_text()); index=json.loads((src/'index.json').read_text()); byid={r['id']:r for r in index['tiles']}
pack=(src/index['file']).read_bytes(); H=lambda q:hashlib.sha256(q).hexdigest();assert H(pack)==index['sha256']
def pad(v,padding=3):
 lo,hi=int(min(v)-padding),int(max(v)+padding)
 return [k*1000 for k in range(lo//1000,hi//1000+1)]
out=[]
for lane in s['routes']:
 for b in lane['firstEight']:
  m=byid[b['tile']];q=pack[m['offset']:m['offset']+m['bytes']];assert H(q)==m['sha256']
  f=json.loads(gzip.decompress(q))['features'][b['ordinal']]
  resp=subprocess.run(['gdaltransform','-s_srs','EPSG:4326','-t_srs','EPSG:2954'],
   input=''.join(f'{x} {y}\n' for x,y in f['footprint']),check=True,text=True,capture_output=True,env={**os.environ,'PROJ_NETWORK':'OFF'})
  rows=[list(map(float,l.split()[:2])) for l in resp.stdout.strip().splitlines()]
  assert len(rows)==len(f['footprint']);east,north=zip(*rows)
  out.append({'route':lane['route'],'stockTile':b['tile'],'row':b['ordinal'],'signedRow':b['sourceRowSha256'],
    'epsg2954Centre':[round(sum(a)/len(a),2) for a in (east,north)],
    'candidate1kmNamingCells':[[i,j] for i in pad(east) for j in pad(north)],
    'minMaxXY':[round(v,2)for v in [min(east),min(north),max(east),max(north)]]})
(D/'candidate-tile-locators.json').write_text(json.dumps({'warning':'Coordinate estimate for possible provider names only. Not a positive catalog check, read authorization, or acquired source data. Use original exact project record and independent prelock before any range access. No residents or civic records.', 'rows':out},indent=2)+'\n')
for k in s['routes']:
 for r in [r for r in out if r['route']==k['route']][:4]:print(r['route'],r['stockTile'],r['row'],r['candidate1kmNamingCells'])
