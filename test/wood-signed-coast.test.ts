import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
test('real signed shoreline produces the original authenticated Float32 payload',()=>{
 const module=fileURLToPath(new URL('./wood-shore-source-proof.mts',import.meta.url));
 const q=spawnSync(process.execPath,['--experimental-transform-types','--test',module],
  {encoding:'utf8',timeout:15000,env:{...process.env,NODE_TEST_CONTEXT:''}});
 assert.equal(q.status,0,q.stdout+'\n'+q.stderr);
});
