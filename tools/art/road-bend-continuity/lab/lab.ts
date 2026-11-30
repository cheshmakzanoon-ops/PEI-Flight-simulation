import * as T from 'three';
import {addRoadSurface,roadRibbonMaterial} from '@stock-road-surface';
import cases from './corners.json';
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true,logarithmicDepthBuffer:true});
r.setPixelRatio(1);r.setSize(960,640);r.outputColorSpace=T.SRGBColorSpace;
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1;
document.body.append(r.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x879db6);
const sun=new T.DirectionalLight(0xfff2dc,2.3);sun.position.set(20,35,-12);scene.add(sun);
scene.add(new T.HemisphereLight(0xc9defc,0x928065,1.35));
const c=new T.PerspectiveCamera(53,960/640,.08,350000);
const material=roadRibbonMaterial(false);addRoadSurface(material);
const ground=new T.Mesh(new T.PlaneGeometry(95,95),new T.MeshStandardMaterial({color:0x6f7750,roughness:.99}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
const terrainEdge=new T.Mesh(new T.PlaneGeometry(31,22),new T.MeshStandardMaterial({color:0x71604b,roughness:.99}));
terrainEdge.rotation.x=-Math.PI/2;scene.add(terrainEdge);
let stock:T.Mesh|undefined,newCorner:T.Mesh|undefined;
const g=(p:number[],colors:number[],surface:number[])=>{
 const b=new T.BufferGeometry();
 b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 b.setAttribute('roadSurface',new T.Int8BufferAttribute(surface,2,true));b.computeVertexNormals();return b;
};
const clear=()=>{for(const m of [stock,newCorner])if(m){m.geometry.dispose();m.removeFromParent();}};
function inspect(row:number,point:number,eye:'near'|'pass',repair:boolean){
 const f=cases.cases.find(q=>q.row===row&&q.point===point);if(!f)throw new Error('unknown signed road corner');
 clear();
 stock=new T.Mesh(g([...f.stockLast.positions,...f.stockFirst.positions],[...f.stockLast.colors,...f.stockFirst.colors],
                    [...f.stockLast.roadSurface,...f.stockFirst.roadSurface]),material);
 const rgb=f.stockLast.colors.slice(0,3);
 newCorner=new T.Mesh(g(f.threeVertices,[...rgb,...rgb,...rgb],f.edgeAndMaterial),material);
 const [tx,tz]=f.tile.map(q=>(q+.5)*5000);
 stock.position.set(tx,0,tz);newCorner.position.copy(stock.position);scene.add(stock,newCorner);newCorner.visible=repair;
 const [x,z]=f.sourceShapeXZ.map((v,i)=>v+(i?tz:tx));
 const y=f.illustrativeY;
 ground.position.set(x,y-.55,z);terrainEdge.position.set(x+7,y-.548,z+8);
 const s=eye==='near'?[12,16,-14]:[65,57,-71];
 c.position.set(x+s[0],y+s[1],z+s[2]);c.lookAt(x,y,z);
 r.render(scene,c);
 const footprint=[0,3,6].map(i=>{
  const q=new T.Vector3(f.threeVertices[i]+tx,f.threeVertices[i+1],f.threeVertices[i+2]+tz).project(c);
  return [(q.x+1)*480,(1-q.y)*320];
 });
 const gl=r.getContext() as WebGL2RenderingContext;
 return {width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,samples:gl.getParameter(gl.SAMPLES),
   footprint,triangles:r.info.render.triangles,calls:r.info.render.calls,sourceArea:f.areaM2,worldX:x,worldZ:z,
   position:c.position.toArray(),orientation:c.quaternion.toArray(),repair,ground:'neutral fixed grade stand-in'};
}
Object.defineProperty(window,'detachedRoadBench',{value:inspect});
