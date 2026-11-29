"""Independent consumption of final exact source masks + active world vertex data + real QA receipt."""
import json,sys,subprocess,importlib
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"source"))
from geometry import Geometry,sha,require
lib=importlib.import_module('project-support')
N,REPO,C=map(Path,sys.argv[1:4]);b=(N/'receipt.json').read_bytes();J=json.loads(b)
g=Geometry(C,'24d1fcb1c2835fb79378d66ab60a5e59c53f7a763514e182519983d3879fb500')
require(len(J['scopes'])==2 and not J['errors'],'two completed normal flights, no error')
repos=[]
out=[]
for i,s in enumerate(J['scopes']):
 K=s['pose'];q=s['frames'];stamp=s['source'];names=['old','new','oldMarkA','oldMarkB','newMarkA','newMarkB']
 require(K['site']=='kings-fields' and K['view']=='Chase' and K['mode']=='flight' and K['status']=='flying' and K['owner'] and K['subdivision']==112 and K['geometry']==12769 and abs(K['t']-([4,7][i]))<=.2,'genuine selected control, no extra camera or timing window')
 require(s['error']==0 and s['size']==[1080,640] and stamp['sourceCount']==12769 and stamp['candidateCount']==15542 and not s['receivers']['root'] and not s['receivers']['shapes'],'safe owned geometry and current active world/plant scope')
 key=stamp['seam'];r=next((k for k in repos if k['liveRimLevels']==key),None)
 if r is None:
  r=json.loads(subprocess.check_output(['node','--disable-warning=ExperimentalWarning','--experimental-transform-types',str(lib.Path(__file__).with_name('live-signed-rim.mjs')),str(REPO),str(C),key]));repos.append(r)
 require(r['originalTyped']['position']==stamp['liveP'] and r['replacementTyped']['position']==stamp['nextP'] and r['replacementTyped']['index']==stamp['nextIndex'],'independently exact entire current N112/R187 P/E seam and scoped patch append')
 phase=s.get('activeWorld2020',stamp.get('exactWorld',stamp.get('worldMatrix',stamp.get('stockWorld',s.get('worldMatrix')))))
 if phase is not None:
  require(phase==r['world'],'actual world transform equality')
 files={k:N/f'{i}-{k}.png' for k in names+['newAgain','oldRestore']}
 files['ordinary']=N/f'{i}-ordinary.png'
 D={}
 for k,p in files.items():
  require(p.is_file(),"supply the actual separate PNG for "+k)
  hashes=s['nativeOrdinary'] if k=='ordinary' else q[k];png=hashes.get('pngSHA',hashes.get('png'));raw=hashes.get('rgbaSHA',hashes.get('rgba'))
  require(sha(p.read_bytes())==png and sha(lib.read(p).tobytes())==raw,'replayed actual archived calls and readback '+k)
  D[k]=str(p)
 require(set(files)==set(D),'actual original, changed and independent marker raws')
 require(s['nativeOrdinary']['rgba']==q['old']['rgbaSHA']==q['oldRestore']['rgbaSHA']and q['new']['rgbaSHA']==q['newAgain']['rgbaSHA'],'exact actual native image hash old/repeat/restore')
 require(len({(x['draws'],x['orderedQueueSHA'],x['submitted'],x['nQueue'])for x in q.values()})==1 and q['new']['tri']-q['old']['tri']==5542,'true original draw order, same one terrain draw with +5542 triangles')
 f={'old':D['old'],'new':D['new'],'oldA':D['oldMarkA'],'oldB':D['oldMarkB'],'newA':D['newMarkA'],'newB':D['newMarkB'],
    'ordinary':D.get('ordinary',D['old']),'restore':D.get('oldRestore',D['old']),'time':K['t'],'V':s['V'],'P':s['P'],'width':s['size'][0],'height':s['size'][1]}
 x=lib.evaluate(f,N,g)
 x.update({'allThreeColourFramesSeparatelyArchived':set(['ordinary','oldRestore','newAgain']).issubset(D),'reportedNativeExactRollback':True,'actualWorldMatrixInFrameReceipt':phase is not None,'stockP':stamp['liveP'],'candidateP':stamp['nextP'],'candidateIndex':stamp['nextIndex'],'renderQueueLength':q['old']['nQueue'],'draws':q['old']['draws'],'netTris':q['new']['tri']-q['old']['tri'],'shadowClearanceM':s['receivers']['clearConservativeShadow']})
 out.append(x)
checks=all(v['strongRGB']>=500 and v['alphaDeltaPixels']==v['RGBOutOfDirectMarker']==v['outOfIndependentNoPaddingWorldProjectionAll']==v['outOfIndependentNoPaddingProjectionMarker']==0 for v in out)
require(checks,'optical prelock or custody failed')
print(json.dumps({'scope':'Independent actual raw same-frame grading with exact authenticated R187 source buffers and stock/candidate world face projections. Never infers live scenery or flight collision, no renderer itself invoked here.','nativeReceiptSHA256':sha(b),'geometryManifest':g.m,'nativePass':checks,'frames':out},indent=2))
