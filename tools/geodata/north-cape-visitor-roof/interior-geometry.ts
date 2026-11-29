import {BufferGeometry,Float32BufferAttribute} from 'three';
import survey from './interior-support.json' with {type:'json'};

/** Reference mesh for geometric authoring, not a closed roof, a stock
 * replacement or a placeable region. No ground/engine datum bridge exists. */
export function northCapeVisitorSurveyReference(){
 const p:number[]=[],index:number[]=[];
 for(const {xyz} of survey.rings){
  const base=p.length/3;
  for(const v of xyz)p.push(...v);
  for(let j=2;j<xyz.length;j++)index.push(base,base+j-1,base+j);
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(p,3));
 g.setIndex(index);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 return {geometry:g,originEastNorth:survey.originEastNorth as readonly number[],
  referenceSystem:survey.sourceEPSG,verticalSceneOffset:survey.verticalSceneOffset,
  supportAreaM2:survey.metresSquaredOfNonoverlappingAuthorConvexSupport};
}
