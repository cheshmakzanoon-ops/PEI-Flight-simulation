/** Detached: evaluate the unchanged scene art locally, without renderer/DOM. */
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
if(T.REVISION!=='187'||process.argv.length!==4)throw Error('Usage: emit-caster.mjs SEALED-REPO OUT');
const {makeNorthCapeDetachedStudy}=await import(pathToFileURL(resolve(process.argv[2],'tools/art/north-cape-lighthouse/north-cape-lens-draft.ts')));
const q=makeNorthCapeDetachedStudy(true),{geometry:g,material:m}=q.exterior;
const p=g.getAttribute('position'),u=p.array;
const b=Buffer.from(u.buffer,u.byteOffset,u.byteLength),sha=createHash('sha256').update(b).digest('hex');
if(!(u instanceof Float32Array)||p.count!==11730||m.transparent||!m.depthWrite||g.index||
   g.drawRange.start!==0||g.drawRange.count!==Infinity||sha!=='432fa94f6ec9ed9909a7d21abc270cb42d4dfca25c078bfa06693dceca4c1545')throw Error('original caster drift');
writeFileSync(process.argv[3],b);
q.dispose();
