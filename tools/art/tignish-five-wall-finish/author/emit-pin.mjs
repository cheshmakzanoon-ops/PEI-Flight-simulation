import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const raw=readFileSync('inputs/OLD-WALL-WORDS.json');
const receipt='1a267100a1a030d30fe971943c21e52fe508ea54d9bbf295dcce5e0af8ab36a2';
assert.equal(createHash('sha256').update(raw).digest('hex'),receipt);
const p=JSON.parse(raw);
const i={receipt,pin:p.signedTile,atlas:p.signedAtlas,native:p.originalExpanded,roles:p.roles.map(({ordinal,eaveY,shape,faces})=>
 ({ordinal,eaveY,shape,spans:faces.map(f=>f.span)}))};
assert.deepEqual(i.roles.map(r=>r.ordinal),[48,237,262,354,573]);
const text='/** Exact generated emitted old Tignish primitive/UV custody. */\nexport const SOURCE = '+JSON.stringify(i,null,1)+' as const;\n';
writeFileSync(process.argv[2],text,{flag:'wx'});
