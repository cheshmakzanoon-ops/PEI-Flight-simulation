/** Scoped source-qualified recipe, not an in-app QA recorder. */
import {Vector3} from 'three';
import {sidewalkMaterial} from '../sidewalk-material.ts';
import {composeMutedWalk,sourceWalkReceipt} from './matte-source.ts';
import {qualifyWalk} from './qualify-walk.ts';
const raw={"vertex":{"bytes":316,"sha":"0ed8339d0bcc55df61b77e4bb9cb0d416db8c061329b389371525a60514d7d5a"},"fragment":{"bytes":3084,"sha":"dc2ac5f92730df3082db773de97e59eab7d11e14f631beae059b6f30928b4efb"}} as const;
const attached={"vertex":{"bytes":4618,"sha":"29fb73cbf1f344e26bfb08036c48979b3e3445056002ea58356fd3671bba9b57"},"fragment":{"bytes":11509,"sha":"16125950144cb48851e0f22c2ddf35f11ed635cd520cdaa5ed5d7ec0e62c534b"}} as const;
type Authority=Omit<Parameters<typeof qualifyWalk>[0],'raw'|'attached'|'makeMaterial'>;
export async function prepareKensingtonWalk(room:Authority){
 return qualifyWalk({...room,raw,attached,async makeMaterial(){
  const material=sidewalkMaterial(new Vector3(-.5988930463790894,.7386347651481628,-.3094280958175659),undefined,true);
  const m=await composeMutedWalk({vertex:material.vertexShader,fragment:material.fragmentShader},sourceWalkReceipt);
  if(!m){material.dispose();throw Error('The mapped walkway material did not match the source');}
  material.vertexShader=m.vertex;material.fragmentShader=m.fragment;
  return material;
 }});
}
