import {test}from'node:test';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {admitCell,screen,type Cell,type Window} from '../tools/geodata/cover-evidence/screen.ts';
const win:Window={earlyId:'May source',lateId:'September source',earlyDate:'2025-05-27',lateDate:'2025-09-04',
 redNirMetres:10,sceneClassMetres:20,terrainMetres:1,earlyBoaAlreadyApplied:true,lateBoaAlreadyApplied:true,reflectanceGain:.0001,remainingOffsetDN:0};
const row:Cell={x:-34500.5,z:7066.5,surfaceM:43.524,terrainM:43.14,landClassSupported:true,protect:false,
 early:{red:742,nir:2552,sceneClass:4},late:{red:589,nir:2841,sceneClass:4}};
test('holds guarded infrastructure, unclear scene classes, missing data or inconsistent seasons',()=>{
 assert.equal(admitCell(row).kind,'low-vegetation-context');
 for(const x of [
  {...row,protect:true},{...row,landClassSupported:false},
  {...row,early:{...row.early,red:0}},{...row,early:{...row.early,nir:1000}},
  {...row,early:{...row.early,sceneClass:5}},{...row,late:{...row.late,nir:1200,red:1120}},
  {...row,terrainM:-1},{...row,surfaceM:43.71},
 ])assert.equal(admitCell(x).kind,'retained');
});
test('uses already-calibrated red values below 1000 without double subtraction',()=>{
 const n=admitCell(row).opticalIndices!;
 assert.deepEqual(n,[(2552-742)/(2552+742),(2841-589)/(2841+589)]);
 assert.throws(()=>screen({...win,earlyBoaAlreadyApplied:false}as never,[row]),/window/);
});
test('raised structure is never labelled vegetation without ground and separate return-source thresholds',()=>{
 const raised={...row,surfaceM:51.2};
 assert.equal(admitCell(raised).kind,'retained');
 const points={firstHigh:27,secondHigh:32,multiHigh:17,ground:15};
 assert.equal(admitCell({...raised,points}).kind,'potential-vegetation-mass');
 for(const p of [{...points,firstHigh:0},{...points,secondHigh:7},{...points,multiHigh:7},
  {...points,ground:9},{...points,multiHigh:100}])
  assert.equal(admitCell({...raised,points:p}).kind,'retained');
});
test('requires separate chronological optical dates, native grid scales, finite geometry and ordered centres',()=>{
 assert.equal(screen(win,[row,{...row,x:row.x+1},{...row,z:row.z+1}]).length,3);
 assert.throws(()=>screen(win,[row,row]),/duplicate/);
 assert.throws(()=>screen({...win,lateId:' '+win.earlyId+' '},[row]),/window/);
 assert.throws(()=>screen({...win,lateDate:'2025-09-31'},[row]),/window/);
 assert.throws(()=>screen({...win,lateDate:'2025-05-29'},[row]),/window/);
 assert.throws(()=>screen({...win,remainingOffsetDN:-1000}as never,[row]),/window/);
 assert.throws(()=>screen({...win,reflectanceGain:1}as never,[row]),/window/);
 assert.throws(()=>screen({...win,redNirMetres:1}as never,[row]),/window/);
 assert.throws(()=>screen(win,[{...row,x:NaN}]),/geometric/);
 assert.throws(()=>admitCell({...row,late:{...row.late,red:65536}}),/optical cell/);
});
test('CLI writes complete calibration provenance and never duplicates links or overwrites a report',()=>{
 const root=mkdtempSync(join(tmpdir(),'pei-cover-report-'));
 try{
  const entry=fileURLToPath(new URL('../tools/geodata/cover-evidence/report.ts',import.meta.url));
  const input=join(root,'input.json'),result=join(root,'output.json'),never=join(root,'missing.json');
  const citations=['https://earth.example.test/first','https://earth.example.test/second','https://elevation.example.test/canada'];
  const snap={window:win,inputCitations:citations,rows:[row]};
  writeFileSync(input,JSON.stringify(snap));
  const call=(o:string)=>spawnSync(process.execPath,['--experimental-strip-types',entry,input,o],{encoding:'utf8'});
  assert.equal(call(result).status,0);
  const resultText=readFileSync(result,'utf8'),report=JSON.parse(resultText);
  assert.deepEqual(report.window,win);assert.deepEqual(report.observationDates,[win.earlyDate,win.lateDate]);
  assert.deepEqual(report.sourceCitations,citations);assert.equal(report.counts['low-vegetation-context'],1);
  assert.notEqual(call(result).status,0);assert.equal(readFileSync(result,'utf8'),resultText);
  writeFileSync(input,JSON.stringify({...snap,inputCitations:[...citations,citations[0]+'#extra']}));
  assert.match(call(never).stderr,/Duplicate source citations/);
  writeFileSync(input,JSON.stringify({...snap,inputCitations:[...citations,'https:/bad.example.test']}));
  assert.match(call(never).stderr,/Invalid source citation/);
 }finally{rmSync(root,{recursive:true,force:true});}
});
