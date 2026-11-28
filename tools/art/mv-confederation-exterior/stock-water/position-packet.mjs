/** Extract the already-sealed, exact closed-version positions; no rendering. */
import * as T from 'three';
import {makeConfederationDetached} from '../confederation.ts';
import {createHash} from 'node:crypto';
const item=makeConfederationDetached(),mesh=item.mesh;
mesh.position.set(34999.093580109395,-.055,61390.67344975911);
mesh.rotation.y=Math.PI/2;
mesh.updateMatrixWorld();
const a=mesh.geometry.getAttribute('position').array;
if(!(a instanceof Float32Array)||a.length!==32316*3)throw Error('not exact closed geometry');
const raw=Buffer.from(a.buffer,a.byteOffset,a.byteLength),stamp=createHash('sha256').update(raw).digest('hex');
if(stamp!=='8190bc961d05f22152e3c441ac14d73136d0c66075f141eca72f9fcc8565354d')throw Error('changed practice model');
console.log(JSON.stringify({packedBodyPositions:raw.toString('base64'),sha256:stamp,modelMatrix:Array.from(Float32Array.from(mesh.matrixWorld.elements))}));
item.dispose();
