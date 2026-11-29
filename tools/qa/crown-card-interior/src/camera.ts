import * as T from 'three';
export const WIDTH=1200,HEIGHT=760,FOCAL=600;
export const ROOTS=[{id:1,stem:[0,-5,0],height:10,width:8,family:0,tone:.98},{id:2,stem:[2.5,-5.25,1.2],height:9.2,width:13,family:2,tone:1.04}] as const;
export function cameraAt(eye:readonly number[]){const q=new T.PerspectiveCamera(2*Math.atan(HEIGHT/(2*FOCAL))*180/Math.PI,WIDTH/HEIGHT,.08,100);q.position.set(eye[0],eye[1],eye[2]);q.up.set(0,1,0);q.lookAt(q.position.clone().add(new T.Vector3(0,0,1)));q.updateMatrixWorld(true);return q;}
export function chart(e:T.Vector3,root:typeof ROOTS[number]){const [x,y,z]=Array.from(root.stem,Math.fround),H=Math.fround(root.height),W=Math.fround(root.width);
 const n=e.clone().sub(new T.Vector3(x,y+.5*H,z)).normalize(),rt=new T.Vector3(n.z+.00001,0,-n.x).normalize(),up=new T.Vector3().crossVectors(n,rt).normalize(),k=new T.Vector3().crossVectors(rt,up).normalize(),t=T.MathUtils.smoothstep(n.y,.19,.80),c=new T.Vector3(x,y+H*(.47+.18*t),z),dim=new T.Vector2(W,H*1.04*(1-t)+W*t),d=k.dot(e.clone().sub(c));
 if(!Number.isFinite(d)||d<=.1)throw Error('non-forward chart');return {e:e.clone(),c,rt,up,k,dim,d};
}
export function uvAt(chart_:ReturnType<typeof chart>,point:T.Vector3){const {e,c,rt,up,k,dim,d}=chart_,b=point.clone().sub(e),w=-k.dot(b),p=e.clone().sub(c).addScaledVector(b,d/w);return new T.Vector2(.5+rt.dot(p)/dim.x,.5+up.dot(p)/dim.y);}
