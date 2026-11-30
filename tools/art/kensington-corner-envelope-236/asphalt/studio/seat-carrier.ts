import {BufferAttribute,BufferGeometry,Float32BufferAttribute,Mesh,Matrix4,type Material} from 'three';
export function originalDetachedSurface(vertices:readonly number[][],road=false){
 const geo=new BufferGeometry();
 const flat=Float32Array.from(vertices.flatMap(p=>p.slice(0,3)));
 geo.setAttribute('position',new BufferAttribute(flat,3));
 if(road)geo.setAttribute('color',new Float32BufferAttribute(vertices.flatMap(p=>p.slice(3)),3));
 else geo.setAttribute('uv',new Float32BufferAttribute(vertices.flatMap(p=>[p[0],p[2]]),2));
 geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 return geo;
}
const THREE_ID=new Matrix4();
export const LANES=['position','normal','color'] as const;
export const ROAD_POSITION_LAYOUT=Object.freeze({vertices:162,triangles:54,version:[0,1,0]});
export function issueSeatedCarrier(geo:BufferGeometry,mesh:Mesh){
 if(mesh.geometry!==geo||geo.index||Object.keys(geo.morphAttributes).length||
    geo.groups.length!==0||geo.drawRange.start!==0||geo.drawRange.count!==Infinity||
    Object.keys(geo.attributes).sort().join(',')!=='color,normal,position')throw Error('unexpected seated road ABI');
 const A=LANES.map(n=>geo.getAttribute(n));
 const data=A.map(a=>a.array),bounds=geo.boundingBox,sphere=geo.boundingSphere,parent=mesh.parent;
 if(A.some((a,i)=>!(a instanceof BufferAttribute)||!(a.array instanceof Float32Array)||
   a.normalized||a.itemSize!==3||a.count!==162||a.version!==ROAD_POSITION_LAYOUT.version[i]||
   a.array.byteLength!==1944||!a.array.every(Number.isFinite))||!bounds||!sphere||!parent||
   !mesh.visible||mesh.castShadow||!mesh.receiveShadow||mesh.renderOrder!==0||!mesh.matrixWorld.equals(THREE_ID))throw Error('unqualified original road storage');
 let alive=true;const drop=()=>{alive=false};geo.addEventListener('dispose',drop);
 return {
  data,
  exact(material:Material){
   return alive&&mesh.geometry===geo&&mesh.material===material&&mesh.parent===parent&&mesh.visible&&
    mesh.matrixWorld.equals(THREE_ID)&&mesh.renderOrder===0&&!mesh.castShadow&&mesh.receiveShadow&&
    !geo.index&&geo.groups.length===0&&Object.keys(geo.morphAttributes).length===0&&
    Object.keys(geo.attributes).sort().join(',')==='color,normal,position'&&geo.boundingBox===bounds&&geo.boundingSphere===sphere&&
    geo.drawRange.start===0&&geo.drawRange.count===Infinity&&A.every((a,i)=>a instanceof BufferAttribute&&a===geo.getAttribute(LANES[i])&&a.array===data[i]&&
     a.version===ROAD_POSITION_LAYOUT.version[i]&&!a.normalized&&a.itemSize===3&&a.count===162);
  },
  release(){alive=false;geo.removeEventListener('dispose',drop);}
 };
}
