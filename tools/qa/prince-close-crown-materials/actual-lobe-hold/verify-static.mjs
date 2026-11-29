import A from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const [old,study]=process.argv.slice(2),b='app/src';
const H=(v)=>crypto.createHash('sha256').update(v).digest('hex'),walk=(x)=>fs.readdirSync(x,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(x,e.name)):path.join(x,e.name));
for(const p of walk(old+'/'+b)){
 const n=p.slice(old.length+1);
 if(n.endsWith('/prince-low-woodland-stock-frame-witness.ts'))continue;
 A.deepEqual(fs.readFileSync(p),fs.readFileSync(n),n);
}
A.equal(H(fs.readFileSync(study+'/STUDY.sha256')),'3cc59d970d941de74d9de0e6688da3537d55628ce2c17af1a8293a98a15003ff');
for(const f of ['src/lobe-medium.ts','src/physics.ts','upstream/stock-crown-program.ts','upstream/crown-leaf-finish.ts','upstream/woodland-volume-geometry.ts','upstream/woodland-volume.generated.ts','upstream/bounded-crown.mts'])
 A.deepEqual(fs.readFileSync(study+'/'+f),fs.readFileSync(b+'/render/prince-lobe-recipe/'+f),f);
A.equal(H(fs.readFileSync('approved.json')),'efbfe0a9529e03e42f0d09878dbcd3f1d799bbdf0c2a38ba37976b1ffdafa0fd');
A.equal(fs.realpathSync('app/public'),fs.realpathSync(old+'/app/public'));
A.equal(fs.realpathSync('app/tools'),fs.realpathSync(old+'/app/tools'));
console.log('Exact old source, route, cohort; 7 original lobe recipe/geometry files byte-identical; shared paths readonly by fixture.');
