
 varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;
 attribute float topFlag, facadeStyle;
 #include <common>
 #include <logdepthbuf_pars_vertex>
 void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;normalW=normal;uv2d=uv;tint=color;roof=topFlag;facade=facadeStyle;gl_Position=projectionMatrix*viewMatrix*p;
 #include <logdepthbuf_vertex>
 }