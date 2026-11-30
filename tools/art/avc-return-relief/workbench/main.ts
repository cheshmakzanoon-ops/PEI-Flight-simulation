import * as T from 'three';
import old from './assets/old.json';
import source from '../author-output/RELIEF.json';
const scope=window as typeof window & {readonlyReady?:unknown};
const O=new T.Vector3(0,25,0);
const bx=new T.Box3().setFromPoints(old.P.map(p=>new T.Vector3(...(p as [number,number,number]))));
bx.getCenter(O);O.y=21;
const centered=old.P.flatMap(p=>[p[0]-O.x,p[1]-O.y,p[2]-O.z]);
const ox=source.originXZ[0]-O.x,oz=source.originXZ[1]-O.z;
const native=Float32Array.from(source.vertices.map((a,i)=>a+(i%3===0?ox:(i%3===1?-O.y:oz))));
const base=()=>new T.MeshStandardMaterial({color:0x94a6a2,roughness:.88,metalness:0,side:T.DoubleSide});
function make(P:Float32Array,I?:Uint16Array){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));
 if(I)g.setIndex(new T.BufferAttribute(I,1));g.computeVertexNormals();
 return new T.Mesh(g,base());
}
const before=make(Float32Array.from(centered));
const after=make(native,Uint16Array.from(source.indices));
const grid=new T.GridHelper(100,10,0x59696f,0x293f4b);
const outline=old.P.map(p=>new T.Vector3(p[0]-O.x,.05,p[2]-O.z));
const trig=new T.BufferGeometry().setFromPoints(outline);
const wire=new T.LineSegments(new T.WireframeGeometry(trig),new T.LineBasicMaterial({color:0x556d75,transparent:true,opacity:.6}));
const camTarget=new T.Vector3(0,9,0);
const output=[];
for(const [dom,actor] of [['old',before],['new',after]] as const){
 const H=document.getElementById(dom)!;const w=H.clientWidth,h=H.clientHeight;
 const r=new T.WebGLRenderer({antialias:true,alpha:false});r.setSize(w,h);r.setPixelRatio(1);
 r.setClearColor(0x17252f);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;
 const s=new T.Scene();s.add(grid.clone(),wire.clone());
 const ambient=new T.HemisphereLight(0xd1e4ed,0x51604f,2.25);s.add(ambient);
 const light=new T.DirectionalLight(0xffecd6,2.2);light.position.set(-76,125,38);s.add(light);
 const scale=52;
 const c=new T.OrthographicCamera(-scale*w/h,scale*w/h,scale,-scale,.1,500);
 c.position.set(-73,84,98);c.lookAt(camTarget);
 H.append(r.domElement);s.add(actor);r.render(s,c);
 const gl=r.getContext();
 output.push({dom,w,h,triangles:r.info.render.triangles,actualSamples:gl.getParameter(gl.SAMPLES)});
}
scope.readonlyReady=output;
