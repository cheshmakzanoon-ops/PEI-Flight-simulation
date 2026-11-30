
 varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;
 attribute float topFlag, facadeStyle;
 flat out int tignishFinishRole;

 #include <common>
 #include <logdepthbuf_pars_vertex>
 void main(){vec4 p=modelMatrix*vec4(position,1.);
 tignishFinishRole=0;
 if((gl_VertexID>=3030&&gl_VertexID<3048)||(gl_VertexID>=3054&&gl_VertexID<3066))tignishFinishRole=1;
 if((gl_VertexID>=14466&&gl_VertexID<14502))tignishFinishRole=2;
 if((gl_VertexID>=16095&&gl_VertexID<16113)||(gl_VertexID>=16119&&gl_VertexID<16137))tignishFinishRole=3;
 if((gl_VertexID>=21204&&gl_VertexID<21228))tignishFinishRole=4;
 if((gl_VertexID>=32064&&gl_VertexID<32088))tignishFinishRole=5;
wp=p.xyz;normalW=normal;uv2d=uv;tint=color;roof=topFlag;facade=facadeStyle;gl_Position=projectionMatrix*viewMatrix*p;
 #include <logdepthbuf_vertex>
 }