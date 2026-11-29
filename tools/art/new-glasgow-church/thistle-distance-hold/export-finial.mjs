/** Portable local view mesh only; canonical material/body test remains the Three factory. */
import {makeChurchFlightSilhouette} from './src/flight-silhouette.ts';
const obj=makeChurchFlightSilhouette(),p=obj.geometry.getAttribute('position');
const dict=new Map(),vertices=[],parts=[];
let i=obj.retained;
for(const [label,num]of Object.entries(obj.parts)){
 const name=label.replace(/[^a-zA-Z0-9]+/g,'_'),faces=[];
 for(const end=i+num*3;i<end;i+=3){
  faces.push('f '+[0,1,2].map(k=>{
   const q=[p.getX(i+k),p.getY(i+k),p.getZ(i+k)].join(' ');
   if(!dict.has(q)){vertices.push('v '+q);dict.set(q,vertices.length);}
   return dict.get(q);
  }).join(' '));
 }
 parts.push('g '+name,...faces);
}
const comment=['# Independent geometry-only far silhouette for original historical New Glasgow church artwork.',
 '# Illustrative local coordinates, connected nine parts, no church body or real-world placement.',
 '# Canonical full model keeps its exact original socket/shaft attributes, intact church and original opaque shader.',
 '# This file alone is not a complete flight or measured asset. Coverage HOLD, no model in the game.'];
console.log([...comment,'o wrought_thistle_far_study',...vertices,...parts].join('\n'));
obj.dispose();
