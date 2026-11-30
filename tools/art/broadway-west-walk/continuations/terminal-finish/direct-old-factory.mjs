/** Compiles material hooks on the actual exact factory output in the CPU fixture.
 * Generated driver still never adds setup.group to its Three World. */
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const D=dirname(fileURLToPath(import.meta.url)),T=read(join(D,'capture-issued.mjs'),'utf8');
const at='const dst=process.argv[4];';
assert.equal(T.indexOf(at),T.lastIndexOf(at));assert(T.includes(at));
const U=T.replace(at,`
const {certifyTerminalFinish}=await import('./terminal-finish.ts');
const air=await certifyTerminalFinish(study);
assert(air&&air.still()&&study.group.parent===null);
for(let index=0;index<3;index++)for(const gain of [0,1]){
 const a=air.material(index,gain), m=study.meshes[index];
 assert(a&&m.material!==a.material&&a.material.side===T.FrontSide&&a.material.vertexColors);
 const program={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
 a.material.onBeforeCompile(program,null);
 assert.equal(program.uniforms.bwyTerminalFinishGain.value,gain);
 assert(program.vertexShader.includes('bwyTermShape(uv.y)'));
}
air.dispose();
assert(!air.still()&&study.group.parent===null&&study.group.children.length===3);
const dst=process.argv[4];`);
const file=process.argv[2];assert(file&&process.argv[3]&&process.argv[4]);
const cfg={cwd:D,encoding:'utf8'};
const child=spawnSync(process.execPath,['--no-warnings','--experimental-transform-types','--input-type=module','-',file,process.argv[3],process.argv[4]],{...cfg,input:U});
if(child.status!==0)throw Error(child.stderr||'child failed '+child.status);
assert.equal(createHash('sha256').update(child.stdout).digest('hex'),'3638aff1fc5a898f0caa07537a635869ded3ec99c43db04cd820c37aca684e86');
console.log(JSON.stringify({actualExactCPUFactory:true,actualR187MaterialHooks:6,candidateInstalled:false,
 sceneParentTouched:false,renderer:false,oldReplay:'3638aff1fc5a898f0caa07537a635869ded3ec99c43db04cd820c37aca684e86'},null,2));
