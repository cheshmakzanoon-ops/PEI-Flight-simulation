import * as THREE from 'three';

/** Original, shallow instrument covers. All four use one static draw. */
const R=.0692, EDGE=-1.1790, RISE=.0126, N=32;
export const cockpitGlassDimensions=Object.freeze({radiusM:R,sagM:RISE,rimZ:EDGE,dialHeightM:.416,dialSpacingM:.175});
export function cockpitDialGlassGeometry(){
 const p:number[]=[],n:number[]=[],ids:number[]=[];
 const put=(dx:number,dy:number,cx:number)=>{
  p.push(cx+R*dx,.416+R*dy,EDGE+RISE*(1-dx*dx-dy*dy));
  n.push(2*RISE/R*dx,2*RISE/R*dy,1);
 };
 for(let dial=0;dial<4;dial++){
  const start=p.length/3,x=(dial-1.5)*.175;
  put(0,0,x);
  for(const ring of [.54,1]){
   for(let j=0;j<N;j++){const a=j/N*Math.PI*2;put(ring*Math.cos(a),ring*Math.sin(a),x);}
  }
  for(let j=0;j<N;j++){
   const k=(j+1)%N,a=start+1+j,b=start+1+k,c=a+N,d=b+N;
   ids.push(start,a,b,a,c,b,b,c,d);
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
 g.setIndex(ids);g.computeBoundingSphere();
 return g;
}

export function makeCockpitDialGlass(sky:THREE.Texture){
 const m=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
  uniforms:{dialSky:{value:sky}},
  vertexShader:`
   varying vec3 p,n;
   #include <common>
   #include <logdepthbuf_pars_vertex>
   void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    n=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   varying vec3 p,n;
   uniform sampler2D dialSky;
   #include <common>
   #include <logdepthbuf_pars_fragment>
   void main(){
    vec3 N=normalize(n),V=normalize(cameraPosition-p);
    float nv=clamp(dot(N,V),0.,1.);
    vec3 ray=reflect(-V,N);
    float skyAmount=smoothstep(-.04,.34,ray.y);
    vec2 uv=vec2(fract(1.012+atan(ray.z,ray.x)*.159154943),.5+asin(clamp(ray.y,.012,1.))*.3183099);
    vec3 panorama=textureLod(dialSky,uv,4.).rgb;
    float om=1.-nv,om2=om*om;
    float fresnel=.040+(1.-.040)*om2*om2*om;
    // The dark instrument hood occludes most of the surrounding window.
    // Limit reflected strength before blending so engraved ticks stay legible.
    vec3 h=mix(vec3(.12,.14,.135),clamp(panorama,0.,1.),.73*skyAmount);
    float weight=min(.092,fresnel*(.62+.56*skyAmount));
    gl_FragColor=vec4(h,weight);
    #include <logdepthbuf_fragment>
    #include <colorspace_fragment>
   }`
 });
 const window=new THREE.Mesh(cockpitDialGlassGeometry(),m);
 window.name='Survey cockpit instrument glass';
 window.renderOrder=5;
 return window;
}
