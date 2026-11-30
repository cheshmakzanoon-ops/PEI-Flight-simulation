import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const path=process.argv[2],H=b=>createHash('sha256').update(b).digest('hex');
const atlas=JSON.parse(read(join(path,'ROWS.json'))),data=read(join(path,'old.position'));
assert.equal(H(data),'c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf');
const inputSHA=Object.fromEntries(Object.entries(atlas.oldLanes).map(([k,v])=>[k,v.sha]));
const samples=[[85,2,66],[85,3,82],[132,3,34]];
const owners=samples.map(([id,side,count])=>{
 const row=atlas.rows[id];
 assert.equal(row.id,id);assert.equal(row.flags.facade,0);
 assert(!Object.values(row.flags).some(v=>v===true)&&!row.home&&!row.farm&&!row.namedStation&&!row.observed);
 const ring=row.rawPlan.map((_,i)=>{
  const j=(row.range[0]+6*i)*12;
  return [data.readFloatLE(j),data.readFloatLE(j+4),data.readFloatLE(j+8)];
 });
 return {id,side,begin:row.range[0]+side*6,ring,count};
});
console.log(JSON.stringify({owners,inputSHA}));
