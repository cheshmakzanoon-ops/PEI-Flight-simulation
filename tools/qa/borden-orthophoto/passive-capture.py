import functools,hashlib,http.server,json,re,sys,threading
from pathlib import Path
from playwright.sync_api import sync_playwright

if sys.flags.optimize:
    raise SystemExit('Run without optimizing away the native evidence checks.')

d=Path(sys.argv[1]); chrome=sys.argv[2]; dst=d/'resident.json'; s=json.loads((d/'SOURCES.json').read_text())
run_flush=False; product=True; stop=185
r={'source':s,'rows':[],'errors':[],'external':[],'privateCoalescedFlush':run_flush,'passiveCandidateTrace':product}
def save(): dst.write_text(json.dumps(r,separators=(',',':'))+'\n')

class Local(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Local,directory=str(d/'dist'))) as srv, sync_playwright() as p:
    threading.Thread(target=srv.serve_forever,daemon=True).start(); origin=f'http://127.0.0.1:{srv.server_port}'; save()
    try:
        b=p.chromium.launch(executable_path=chrome,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        t=b.new_page(viewport={'width':840,'height':540},device_scale_factor=1,service_workers='block')
        def err(e):r['errors'].append(str(e));save()
        t.on('pageerror',err);t.on('console',lambda m:err(m.text)if m.type=='error'else None)
        t.route(re.compile(r'^(?!'+re.escape(origin)+r'/)https?://'),lambda q:(r['external'].append(q.request.url),q.abort()))
        if run_flush:t.add_init_script('window.__bordenFlushTrial=true;')
        site=s['route']['id']; assert t.goto(origin+'/?diagnostics&departure='+site,wait_until='domcontentloaded').ok
        t.wait_for_function("site=>window.islandAirDiagnostics?.site===site&&window.islandAirDiagnostics.mode==='dispatch'",arg=site,timeout=95000)
        seed=t.evaluate('[islandAirDiagnostics.x,islandAirDiagnostics.z]'); r['dispatchStart']=seed; save()
        t.evaluate('''([seed,trial,limit])=>{window.__bordenFlushTrial=trial;window.__bordenResidentCapture=true;window.__bordenResidentRows=[];let lastFrame=-1;
         requestAnimationFrame(function collect(){
          const row=window.__bordenResidentNormal?.();
          if(row?.mode==='flight'&&row.view==='Chase'&&row.frame!==lastFrame){
           lastFrame=row.frame;row.distance=Math.hypot(row.x-seed[0],row.z-seed[1]);
           row.prop=row.prop.filter(q=>q.frame===row.frame);
           if(row.early?.frame!==row.frame)delete row.early;
           if(row.later?.frame!==row.frame)delete row.later;
           window.__bordenResidentRows.push(row);
           if(row.distance>=limit){window.__bordenResidentCapture=false;window.__bordenFlushTrial=false;return;}
          }
          requestAnimationFrame(collect);
         });}''',[seed,run_flush,stop])
        t.get_by_role('button',name='Begin flight',exact=True).click(timeout=90000)
        for band in [15,45,130]+([stop] if stop>130 else []):
            t.wait_for_function('band=>(window.__bordenResidentRows?.at(-1)?.distance??0)>=band',arg=band,timeout=145000,polling=210)
            r['rows']=t.evaluate('window.__bordenResidentRows'); r['progressM']=band; save(); print('reached',band, len(r['rows']),flush=True)
        assert not r['errors'] and not r['external']
        def jobs(x):return [q for q in x['prop'] if q['object']=='Survey propeller • shutter sweep']
        rows=r['rows']; assert len(rows)>12 and all(x['renderer']=='187' for x in rows)
        first45=next(x for x in rows if x['distance']>=45)
        calls=[(x,q)for x in rows for q in jobs(x)]; assert calls
        hit=[(x,q)for x,q in calls if not q['ok'] and q['owner']]
        ok=[(x,q)for x,q in calls if q['ok'] and q['owner']]
        r['early45MExact']={'frame':first45['frame'],'travelM':first45['distance'],'prop':jobs(first45),'earlier':first45.get('early'),
                            'later':first45.get('later'),'draws':first45['counts']}
        r['lastCheckedRejected']=[{'travelM':x['distance'],'probe':q,'later':x.get('later')} for x,q in hit if x['distance']<75]
        r['firstCheckedPass']=None if not ok else {'travelM':ok[0][0]['distance'],'probe':ok[0][1],'later':ok[0][0].get('later')}
        refresh=sorted({x.get('queuedFlushFrame')for x in rows if x.get('queuedFlushFrame')is not None});r['observedFlushFrames']=refresh
        r['activeNativeFrames']=[{'travelM':x['distance'],'frame':x['frame'],'counts':x['counts']}for x in rows if x['counts'][2]>0 and x.get('later',{}).get('ok')]
        if product:
            r['microtaskFlushTimes']=t.evaluate('window.__bordenProductFlushTimes??[]')
            r['microtaskFlushCount']=t.evaluate('window.__bordenProductFlushCount??0')
        assert r['activeNativeFrames'], 'No later ordinary repair submitted in this run.'
        assert rows[-1]['distance']>=185 and rows[-1]['counts'][2]==0
        assert r['microtaskFlushCount']==0
        r['status']='LATER ORDINARY COVERAGE VERIFIED; EARLY LIVENESS IS A SEPARATE CHECK'
        b.close();save();print(r['status'],flush=True)
        for x,q in calls:
            print(round(x['distance'],5),x['frame'],q['ok'],q['owner'],q['position']['qaProbe']['reason'],q['index']['qaProbe']['reason'],x.get('later'),flush=True)
    except BaseException as e:
        r['status']='HOLD '+repr(e)
        try:r['rows']=t.evaluate('window.__bordenResidentRows')or[]
        except Exception:pass
        save();raise
    finally:srv.shutdown()
