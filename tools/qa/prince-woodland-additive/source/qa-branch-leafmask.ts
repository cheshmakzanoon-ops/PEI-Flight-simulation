export const leafMask=` float leaves(vec2 p,bool needle,float seed){
  float mask=0.;
  for(int i=0;i<6;i++){
   float u=float(i),e=2.*mod(u,2.)-1.;
   float variation=fract(sin(u*11.44+seed*91.3)*1237.32);
   float y=-.69+u*.258+(variation-.5)*.093;
   float w=(1.-u*.086)*(.64+.35*variation);
   vec2 a=p-vec2(e*(.195+.098*variation)*w,y);
   float angle=e*(.35+.41*variation);
   float t=sin(angle),s=cos(angle);
   vec2 q=vec2(a.x*s+a.y*t,-a.x*t+a.y*s);
   q/=vec2((needle?.429:.39)*w,needle?.105:.171+variation*.054);
   float d=dot(q,q);
   if(!needle)d+=.015*sin(q.x*21.+q.y*13.+seed*6.)+.021*sin(q.y*16.-q.x*9.);
   mask=max(mask,1.-smoothstep(.69,1.10,d));
  }
  vec2 top=(p-vec2((seed-.5)*.13,.63))/vec2(.16,.29);
  return max(mask,1.-smoothstep(.77,1.12,dot(top,top)));
 }
`;
