#version 300 es
#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
#define gl_FragDepthEXT gl_FragDepth
#define texture2D texture
#define textureCube texture
#define texture2DProj textureProj
#define texture2DLodEXT textureLod
#define texture2DProjLodEXT textureProjLod
#define textureCubeLodEXT textureLod
#define texture2DGradEXT textureGrad
#define texture2DProjGradEXT textureProjGrad
#define textureCubeGradEXT textureGrad
precision highp float;
	precision highp int;
	precision highp sampler2D;
	precision highp samplerCube;
	precision highp sampler3D;
	precision highp sampler2DArray;
	precision highp sampler2DShadow;
	precision highp samplerCubeShadow;
	precision highp sampler2DArrayShadow;
	precision highp isampler2D;
	precision highp isampler3D;
	precision highp isamplerCube;
	precision highp isampler2DArray;
	precision highp usampler2D;
	precision highp usampler3D;
	precision highp usamplerCube;
	precision highp usampler2DArray;
	
#define HIGH_PRECISION
#define SHADER_TYPE ShaderMaterial
#define SHADER_NAME 
#define USE_LOGARITHMIC_DEPTH_BUFFER
uniform mat4 viewMatrix;
uniform vec3 cameraPosition;
uniform bool isOrthographic;
#define TONE_MAPPING
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }
vec3 toneMapping( vec3 color ) { return ACESFilmicToneMapping( color ); }
#define OPAQUE
vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}
vec4 linearToOutputTexel( vec4 value ) {
	return sRGBTransferOETF( vec4( mat3( 1.0000,0.0000,-0.0000,-0.0000,1.0000,-0.0000,-0.0000,0.0000,1.0000 ) * value.rgb, value.a ) );
}
float luminance( const in vec3 rgb ) {
	const vec3 weights = vec3( 0.2126, 0.7152, 0.0722 );
	return dot( weights, rgb );
}


 precision highp float;
#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated
#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif
 varying vec3 p; varying vec2 vuv; uniform vec3 sun; uniform float clock;
 float hash(vec2 f){vec3 p3=fract(vec3(f.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 f){vec2 i=floor(f),u=fract(f);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
 float fbm(vec2 p){return .53*noise(p)+.264*noise(p*2.03+vec2(8.,1.))+.132*noise(p*4.09+vec2(3.,17.))+.067*noise(p*8.3)+.032*noise(p*16.4);}
 vec3 mist(vec3 col,float d,float h){float ext=(1.-exp(-d*(.000013+.000008*exp(-max(h,0.)/1100.))));return mix(col,vec3(.56,.68,.72),clamp(ext,0.,.91));}
 
 uniform float atmosphericLabGain;
 vec3 peiairHorizon(vec3 direction){
  // Low azimuth harmonics, fitted to the linear scene-referred horizon of
  // the existing panorama path. No per-surface sky map fetch.
  vec2 u=direction.xz*inversesqrt(max(dot(direction.xz,direction.xz),1.e-9));
  return vec3(0.437170734,0.530189150,0.630355558)+vec3(-0.039462614,-0.042574080,-0.042460775)*u.x+vec3(-0.016088445,-0.019251099,-0.019028546)*u.y+
         vec3(0.005301168,0.006725224,0.007534891)*(u.x*u.x-u.y*u.y)+vec3(0.013145470,0.014141476,0.014851387)*(2.*u.x*u.y);
 }
 vec3 peiairSky(vec3 stock,vec3 direction){
  float y=abs(direction.y);
  if(atmosphericLabGain<=0.||y>=0.024)return stock;
  return mix(stock,peiairHorizon(direction),atmosphericLabGain*(1.-smoothstep(.0025,0.024,y)));
 }

 float peiairMeanDensity(float lo,float delta,float invScale){
  float q=delta*invScale;
  // Analytic average exponential, evaluated by a near-equal-altitude
  // expansion to avoid loss of precision on low, near-horizontal rays.
  float average=q<.04?1.-q*(.5-q*(.16666667-q*.04166667)):(1.-exp(-q))/q;
  return exp(-lo*invScale)*average;
 }
 // Near-horizontal far water is on the roughness-filtered, flat-normal
 // branch of the existing ocean. Match airlight from the same azimuth to
 // its nearly pure grazing reflection before applying the ray column.
 vec3 peiairGrazingSea(vec3 col,vec3 fragment,vec3 eye,float distanceM){
  if(atmosphericLabGain<=0.||distanceM<=5200.)return col;
  // Use incident mean slope after optical filtering, not one unresolved
  // perturbed ripple normal; retain specular wave detail in stock colour.
  float incidence=clamp((eye.y-fragment.y)/distanceM,0.,1.);
  if(incidence>=.018)return col;
  float allow=smoothstep(5200.,39000.,distanceM)*(1.-smoothstep(.004,.018,incidence));
  float f=.020+.98*pow(1.-incidence,5.);
  return mix(col,peiairHorizon((fragment-eye)/distanceM),allow*f);
 }
 vec3 peiairSurface(vec3 stock,vec3 sceneColor,vec3 fragment,vec3 eye,float meters){
  if(atmosphericLabGain<=0.||meters<=2200.)return stock;
  float lo=min(max(fragment.y,0.),max(eye.y,0.));
  float dh=abs(max(fragment.y,0.)-max(eye.y,0.));
  float wa=peiairMeanDensity(lo,dh,.000833333333);
  float wr=peiairMeanDensity(lo,dh,.000125);
  vec3 T=exp(-meters*(vec3(.0000145)*wa+vec3(.000012345,.0000135,.00001644)*wr));
  vec3 air=peiairHorizon((fragment-eye)/meters);
  vec3 response=air+(sceneColor-air)*T;
  return mix(stock,response,atmosphericLabGain*smoothstep(2200.,7200.,meters));
 }


vec3 cyygPaving(vec3 paint,vec2 metres,float footprint,float d){
 // The synthetic atlas's solid asphalt is #414546 (sRGB). Preserve
 // every pixel receiving detectable marking colour, including mip edges.
 if(max(paint.r,max(paint.g,paint.b))>.0620||footprint>=2.7||d>600.)return paint;
 float fade=(1.-smoothstep(.38,2.7,footprint))*(1.-smoothstep(250.,600.,d));
 float siteWear=noise(metres*vec2(.039,.16)+vec2(15.18,3.17))-.5;
 float subtleStipple=0.,smallAggregate=0.;
 float mid=1.-smoothstep(.073,.47,footprint);
 float tight=1.-smoothstep(.015,.088,footprint);
 if(mid>.001)subtleStipple=(noise(metres*vec2(4.01,4.56)+11.2)-.5)*mid;
 if(tight>.001)smallAggregate=(noise(metres*27.4+11.9)-.5)*tight;
 // Turn an opaque plain colour into a mineral surface without inventing
 // cured joints, measured friction, stains or a different threshold.
 float quiet=fade*(siteWear*.11+subtleStipple*.16+smallAggregate*.18);
 return paint*(1.+quiet);
}

 uniform float meadowStrength;
 uniform vec4 meadowTileBounds;
 uniform int meadowTileGuard;
 float meadowTileSupport(vec2 q){
  int guard=meadowTileGuard;
  if(guard==0)return 1.;
  vec2 a=max(vec2(0.),q-meadowTileBounds.xy),b=max(vec2(0.),meadowTileBounds.zw-q);
  float span=42.;
  if((guard&1)!=0)span=min(span,a.y);
  if((guard&2)!=0)span=min(span,b.x);
  if((guard&4)!=0)span=min(span,b.y);
  if((guard&8)!=0)span=min(span,a.x);
  if((guard&16)!=0)span=min(span,length(a));
  if((guard&32)!=0)span=min(span,length(vec2(b.x,a.y)));
  if((guard&64)!=0)span=min(span,length(b));
  if((guard&128)!=0)span=min(span,length(vec2(a.x,b.y)));
  return smoothstep(0.,42.,span);
 }
 float grassClass(sampler2D map,ivec2 q,ivec2 size){
  return float(abs(texelFetch(map,clamp(q,ivec2(0),size-1),0).r*255.-30.)<.1);
 }
 float grassInterior(sampler2D map,vec2 uv){
  ivec2 dims=textureSize(map,0);
  vec2 px=clamp(uv,vec2(0.),vec2(.99999))*vec2(dims),f=fract(px);
  ivec2 q=ivec2(px);
  if(grassClass(map,q,dims)<.5)return 0.;
  vec4 sides=vec4(grassClass(map,q+ivec2(-1,0),dims),grassClass(map,q+ivec2(1,0),dims),
                  grassClass(map,q+ivec2(0,-1),dims),grassClass(map,q+ivec2(0,1),dims));
  vec4 fade=smoothstep(vec4(0.),vec4(.67),vec4(f.x,1.-f.x,f.y,1.-f.y));
  vec4 w=mix(fade,vec4(1.),sides);
  float inside=min(min(w.x,w.y),min(w.z,w.w));
  // Every corner contributes continuously; selecting the nearest
  // categorical neighbour would create an artificial mid-texel seam.
  float nw=mix(smoothstep(0.,.67,length(f)),1.,grassClass(map,q+ivec2(-1,-1),dims));
  float ne=mix(smoothstep(0.,.67,length(vec2(1.-f.x,f.y))),1.,grassClass(map,q+ivec2(1,-1),dims));
  float sw=mix(smoothstep(0.,.67,length(vec2(f.x,1.-f.y))),1.,grassClass(map,q+ivec2(-1,1),dims));
  float se=mix(smoothstep(0.,.67,length(1.-f)),1.,grassClass(map,q+ivec2(1,1),dims));
  return min(inside,min(min(nw,ne),min(sw,se)));
 }
 void decorateMeadow(inout vec3 ground,inout vec3 normal,vec3 local,vec2 uv,sampler2D cover,float coast,float distanceM,float footprint){
  if(meadowStrength<.001||coast<185.||distanceM>180.||normal.y<.79)return;
  float weight=meadowStrength*grassInterior(cover,uv)*meadowTileSupport(local.xz)*smoothstep(185.,242.,coast)*
      (1.-smoothstep(45.,180.,distanceM))*(1.-smoothstep(.19,1.18,footprint))*smoothstep(.79,.93,normal.y);
  if(weight<.002)return;
  vec2 p=local.xz;
  vec2 warp=vec2(noise(p*.108+vec2(11.,-31.)),noise(p*.131+vec2(51.,7.)))-.5;
  vec2 bladeP=p+warp*.74;
  float aggregate=noise((p+warp*3.7)*.24+vec2(-25.,91.));
  float growth=smoothstep(.26,.76,aggregate*.73+noise(bladeP*.62)*.27);
  float fine=1.-smoothstep(.032,.27,footprint),mid=1.-smoothstep(.16,.82,footprint);
  float blade=mix(.5,noise(vec2(bladeP.x*.96+bladeP.y*.32,bladeP.y*.38-bladeP.x*.25)*9.3),fine);
  float stem=mix(.5,noise((p+warp*.4)*2.87+4.2),mid);
  float grassWeight=(.36+.38*growth)*weight;
  float Y=dot(ground,vec3(.2126,.7152,.0722));
  // Keep the source's actual broad colour. A grass-family land-cover
  // label does not justify turning a brown Sentinel tile green.
  float sourceGreen=smoothstep(.018,.21,(ground.g-ground.r)/max(Y,.014));
  float variedShade=.86+.29*growth+.35*(blade-.5)+.20*(stem-.5);
  vec3 natural=ground*variedShade;
  vec3 warmer=ground*mix(vec3(1.07,1.02,.92),vec3(.93,1.06,.93),growth);
  ground=mix(ground,mix(natural,warmer*variedShade,.37*sourceGreen),grassWeight);
  if(fine>.004){
   vec2 nudge=(vec2(noise(bladeP*9.78+7.3),noise(bladeP*10.24-13.1))-.5)*(.16*weight*fine);
   vec3 tangent=vec3(nudge.x,0.,nudge.y);normal=normalize(normal+tangent-normal*dot(normal,tangent));
  }
 }

float stationSegment(vec2 p,vec2 a,vec2 b) {
 vec2 e=b-a;return length(p-a-e*clamp(dot(p-a,e)/dot(e,e),0.,1.));
}
float stationBox(vec2 p,vec2 b) {
 vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);
}
vec3 stationGround(vec3 original,vec2 p,float coast){
 vec2 east=p-vec2(94277.2582,5277.0637);
 vec2 west=p-vec2(-91098.0075,-13373.2959);
 // Two cheap station bounds; ordinary PEI pixels return before any procedural work.
 bool E=abs(east.x+22.)<109.&&abs(east.y-1.)<83.;
 bool W=abs(west.x+4.)<87.&&abs(west.y+13.)<79.;
 if(!E&&!W)return original;
 vec2 q=E?east:west;
 float px=max(length(dFdx(p)),length(dFdy(p)));
 float broad=noise(q*.063),grain=mix(.50,noise(q*3.7),1.-smoothstep(.15,.69,px));
 float blade=mix(.50,noise(q*18.),1.-smoothstep(.025,.16,px));
 float edge=E?stationBox(q-vec2(-22.,1.),vec2(83.,56.)):stationBox(q-vec2(-4.,-13.),vec2(56.,49.));
 float amt=(1.-smoothstep(-3.,19.,edge)) * smoothstep(E?1.5:.5,E?9.:5.,coast);
 if(amt<=0.)return original;
 vec3 outcol;float houseShadow=0.;float contact=0.;
 if(E){
   // The 2023 aerial shows a clear mown point, radial walk, and gravel loop off
   // Lighthouse Road. The National Road Network centreline ends at (+19,-39)m.
   float dir=dot(q,vec2(.34,.94))*.77;
   float cut=sin(dir)*(1.-smoothstep(.45,2.1,fwidth(dir)));
   vec3 turf=mix(vec3(.108,.143,.049),vec3(.189,.216,.080),broad);
   turf*=.94+.095*grain+.064*blade+.026*cut;
   float drive=min(stationSegment(q,vec2(18.,-39.),vec2(31.,-30.)),
               min(stationSegment(q,vec2(31.,-30.),vec2(38.,-15.)),stationSegment(q,vec2(38.,-15.),vec2(34.,-1.))));
   // Local east/north axes parallel the surveyed long edge of the museum.
   vec2 st=vec2(dot(q-vec2(17.,-6.),vec2(.950,-.313)),dot(q-vec2(17.,-6.),vec2(.313,.950)));
   vec2 sh=vec2(dot(vec2(.60,.31),vec2(.950,-.313)),dot(vec2(.60,.31),vec2(.313,.950)))*6.2/.74;
   float hb=stationBox(st,vec2(6.65,4.05)), lb=stationBox(st-vec2(8.7,-.2),vec2(2.95));
   contact=1.-smoothstep(-.13,.98+px*.35,min(hb,lb));
   float footprint=min(min(hb,lb),min(stationBox(st-sh*.5,vec2(6.6,4.0)),
                  min(stationBox(st-sh,vec2(6.55,3.5)),stationBox(st-vec2(8.7,-.2)-sh*.55,vec2(2.93)))));
   houseShadow=1.-smoothstep(-.2,1.12+px*.45,footprint);
   float court=stationBox(st-vec2(4.,-8.),vec2(14.,3.3));
   float apron=min(drive-3.65,court);
   float path=min(abs(length(q)-4.5)-.83,
        min(stationSegment(q,vec2(-1.6,4.3),vec2(1.,9.1))-1.05,
            min(stationSegment(q,vec2(1.,9.1),vec2(31.,-.5))-.91,stationSegment(q,vec2(1.,9.1),vec2(-28.,17.))-.99)));
   vec3 gravel=vec3(.285,.248,.211)*(.80+.34*grain+.10*broad);
   vec3 concrete=vec3(.345,.328,.282)*(.92+.12*grain);
   outcol=mix(turf,gravel,1.-smoothstep(-.30,.42+px*.4,apron+(broad-.5)*.66));
   outcol=mix(outcol,concrete,1.-smoothstep(-.17,.23+px*.45,path));
 }else{
   // The evidenced West site is on a sandy shore, not an inland grass field.
   // Render beach/dune transition and gravel access, retaining native woods inland.
   float coastal=1.-smoothstep(13.,70.,coast+5.*(broad-.5));
   float tussock=smoothstep(.39,.64,broad+.13*(grain-.5))*smoothstep(11.,36.,coast);
   vec3 sand=mix(vec3(.335,.220,.125),vec3(.418,.306,.184),broad)*(.90+.17*grain+.05*blade);
   vec3 grass=mix(vec3(.114,.131,.046),vec3(.22,.21,.082),broad)*(.92+.14*grain);
   outcol=mix(mix(original,grass,.59),sand,coastal);
   outcol=mix(outcol,grass,tussock*coastal*.87);
   vec2 site=vec2(dot(q,vec2(-.874,.485)),dot(q,vec2(-.485,-.874)));
   vec2 inn=site-vec2(-5.45,12.),sh=vec2(dot(vec2(.60,.31),vec2(-.874,.485)),dot(vec2(.60,.31),vec2(-.485,-.874)))*6.5/.74;
   float bounds=stationBox(inn,vec2(5.28,14.)),annex=min(stationBox(site-vec2(-6.4,27.2),vec2(3.7,3.3)),stationBox(site-vec2(-11.7,9.5),vec2(4.15,2.28)));
   contact=1.-smoothstep(-.14,1.05+px*.35,min(bounds,annex));
   float shadowDistance=min(min(bounds,annex),min(stationBox(inn-sh*.5,vec2(5.28,14.)),stationBox(inn-sh,vec2(4.6,13.65))));
   houseShadow=1.-smoothstep(-.20,1.22+px*.4,shadowDistance);
   float apron=min(stationSegment(q,vec2(8.,15.),vec2(5.,5.))-3.1,stationSegment(q,vec2(8.,15.),vec2(16.,-4.))-2.5);
   outcol=mix(outcol,vec3(.355,.30,.227)*(.88+.21*grain),1.-smoothstep(-.32,.58+px*.4,apron));
 }
 // A fixed outdoor shadow follows the same lighting direction as the world sun.
 // Project the tapered tower onto the actual land surface; never draw it over water.
 vec2 tip=vec2(.60,.31)*(E?19.5:20.62)/.74;
 float along=clamp(dot(q,tip)/dot(tip,tip),0.,1.);
 float penumbra=.22+1.6*along;
 float shade=1.-smoothstep(-penumbra,penumbra+px*.45,length(q-tip*along)-mix(E?3.45:4.2,1.50,along));
 outcol*=1.-max(shade,houseShadow)*.33;
 outcol*=1.-contact*.23;
 return mix(original,outcol,amt*.96);
}

uniform float detailClock,detailReady;
uniform vec4 detailCardinal,detailDiagonal;
uniform vec2 detailSize;
float arrival(float t){if(t>1.e7)return 0.;return smoothstep(t,t+0.38,detailClock);}
float acrossDetail(float t,float metres){
 return mix(arrival(t),1.,smoothstep(0.,72.00,max(0.,metres)));
}
float detailAmount(vec2 uv){
 float own=arrival(detailReady);
 vec2 distances=min(uv,1.-uv)*detailSize;
 if(own==0.||min(distances.x,distances.y)>=72.00)return own;
 bool north=uv.y<.5,east=uv.x>=.5;
 float horizontal=acrossDetail(east?detailCardinal.y:detailCardinal.w,distances.x);
 float vertical=acrossDetail(north?detailCardinal.x:detailCardinal.z,distances.y);
 float corner=north?(east?detailDiagonal.x:detailDiagonal.w):(east?detailDiagonal.y:detailDiagonal.z);
 // A neighbour blends towards 1, then the minimum clips to the owner.
 // Blending towards the owner would make shared sides disagree during fades.
 // Use distance to the diagonal rectangle, not min of edge distances.
 // At a shared side this equals the relevant distance on the next owner.
 float diagonal=acrossDetail(corner,length(distances));
 return min(own,min(min(horizontal,vertical),diagonal));
}

 #ifdef SURVEY_LIGHT
 varying float vSurveyWeight; varying vec3 vSurveyNormal;
 #endif
 uniform sampler2D imageMap,coverMap,detailMap,paintMap; uniform float hasDetail;uniform vec4 detailBox;
 uniform vec4 airport[3];uniform vec2 stripSize[3];
 
 
 void main(){
 
#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif
 
 vec2 cover=texture2D(coverMap,vuv).rg;float coast=(cover.g*255.-128.)*2.;
 
 
 
 if(coast<0.)discard;
 
 vec2 uv=vec2(vuv.x,1.-vuv.y);
 vec2 q=(vuv-detailBox.xy)*detailBox.zw;
 float amount=hasDetail>.5?detailAmount(q):0.;
 // Use original unwrapped derivatives so crossing a feather boundary cannot
 // switch mip levels on either image. Settled tiles take one texture sample.
 vec2 detailUV=vec2(q.x,1.-q.y),du=dFdx(detailUV),dv=dFdy(detailUV);
 vec2 bu=dFdx(uv),bv=dFdy(uv);
 vec3 col;
 if(amount<=0.)col=textureGrad(imageMap,uv,bu,bv).rgb;
 else{
  col=textureGrad(detailMap,detailUV,du,dv).rgb;
  if(amount<1.)col=mix(textureGrad(imageMap,uv,bu,bv).rgb,col,amount);
 }
 // The Sentinel-2 TCI product linearly maps 0–25% BOA reflectance
 // to display bytes. Interpret the same scale for both texture LODs
 // before applying the scene's light and tone mapping.
 col*=.25;
 
 
 vec3 terrainDx=dFdx(p),terrainDy=dFdy(p);
 vec3 n=normalize(cross(terrainDx,terrainDy));if(n.y<0.)n=-n;
 
 
 
 
 #ifdef SURVEY_LIGHT
 n=normalize(mix(n,normalize(vSurveyNormal),vSurveyWeight));
 #endif
 float d=distance(cameraPosition,p);
 
 
 
 
 // Also protect the inputs to the existing runway paint/light shader:
 // exact cover class alone does not prove a grass pixel is off-runway.
 float meadowFootprint=max(length(dFdx(p.xz)),length(dFdy(p.xz)));
 bool awayFromRunway=true;
 if(abs(meadowStrength)>.001&&d<180.&&coast>185.){
  for(int i=0;i<3;i++){
   vec2 off=p.xz-airport[i].xy,axis=airport[i].zw;
   float along=dot(off,axis),across=abs(dot(off,vec2(-axis.y,axis.x)));
   if(along>=-42.&&along<=stripSize[i].x+42.&&across<=stripSize[i].y*.5+30.)awayFromRunway=false;
  }
  if(awayFromRunway)decorateMeadow(col,n,p,vuv,coverMap,coast,d,meadowFootprint);
 }
 
 
 
 
 
 
 
 
 
 float light=clamp(dot(n,sun),0.,1.);
 // Inferred low beach substrate vs higher headlands; not a survey of coastal geology.
 float beach=(1.-smoothstep(4.,25.,coast))*(1.-smoothstep(4.,14.,p.y));
 float cliff=(1.-smoothstep(3.,15.,coast))*smoothstep(3.,16.,p.y);
 
 col=mix(col,vec3(.47,.34,.20)*(.89+.16*noise(p.xz*.057)),beach*.79);
 col=mix(col,vec3(.23,.091,.054),cliff*.7);
 float detailFade=1.-smoothstep(290.,1900.,d);
 // The cover category alone cannot establish a crop or a row bearing.
 // Leave field patterns to the georeferenced imagery. The existing neutral
 // surface grain is unchanged so unclassified land has no new styling.
 col*=1.+detailFade*(.13*(noise(p.xz*.46)-.5));
 
 
 col=stationGround(col,p.xz,coast);
 
 
 
 col*=.90+.31*light;
 
 
 for(int i=0;i<3;i++){
  vec2 delta=p.xz-airport[i].xy,axis=airport[i].zw;float along=dot(delta,axis)/stripSize[i].x;
  float across=dot(delta,vec2(-axis.y,axis.x))/stripSize[i].y+.5;
  if(along>=0.&&along<=1.&&across>=0.&&across<=1.){
   vec2 u=vec2((float(i)+clamp(across,.005,.995))/3.,1.-along);
   vec3 paint=texture2D(paintMap,u).rgb;
   if(i==1){
    vec2 metric=vec2(along*stripSize[i].x,(across-.5)*stripSize[i].y);
    float pix=max(length(terrainDx.xz),length(terrainDy.xz));
    paint=cyygPaving(paint,metric,pix,d);
   }
   col=paint*(.90+.17*light);

   break;
  }
 }
 
 gl_FragColor=vec4(peiairSurface(mist(col,d,p.y),col,p,cameraPosition,d),1.);
#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif
gl_FragColor = linearToOutputTexel( gl_FragColor );
}