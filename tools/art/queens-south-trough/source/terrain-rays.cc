// Data-only signed analytic projected surface test. No renderer, shader, color or GL.
#include <cmath>
#include <algorithm>
#include <cstdint>
#include <vector>
struct V {double x,y,z,w;};
struct XY {double x,y,z;};
static double edge(double x,double y,double X,double Y){return x*Y-y*X;}
extern "C" long tri_ray(int w,int h,int vc,int fc,const float* pos,const uint16_t* idx,const int32_t* role,const double* vp,double tx,double tz,double ox,double oy,int32_t* ids,double* depth){
 std::vector<V> c(vc);std::fill(ids,ids+w*h,-1);std::fill(depth,depth+w*h,1e100);
 for(int i=0;i<vc;++i){double p[4]={pos[i*3]+tx,pos[i*3+1],pos[i*3+2]+tz,1};double q[4]={};for(int a=0;a<4;a++)for(int b=0;b<4;b++)q[a]+=vp[a+4*b]*p[b];c[i]={q[0],q[1],q[2],q[3]};}
 long counted=0;
 for(int i=0;i<fc;++i){V vg[8],after[8];for(int a=0;a<3;a++)vg[a]=c[idx[i*3+a]];int n=0;
  for(int j=0;j<3;j++){auto a=vg[(j+2)%3],b=vg[j];bool ai=a.w>=.080000001,bi=b.w>=.080000001;
   if(ai!=bi){double p=(.080000001-a.w)/(b.w-a.w);after[n++]={a.x+p*(b.x-a.x),a.y+p*(b.y-a.y),a.z+p*(b.z-a.z),.080000001};}if(bi)after[n++]=b;}
  if(n<3)continue;
  for(int t=0;t<n-2;t++){XY p[3];int group[3]={0,t+1,t+2};for(int k=0;k<3;k++){V q=after[group[k]];p[k]={(q.x/q.w+1)*w*.5,(1-q.y/q.w)*h*.5,q.z/q.w};}
   const XY a=p[0],b=p[1],d=p[2];double den=edge(b.x-a.x,b.y-a.y,d.x-a.x,d.y-a.y);if(den>=-1e-14)continue;
   int x0=std::max(24.,std::ceil(std::min({a.x,b.x,d.x})-ox)),x1=std::min(w-25.,std::floor(std::max({a.x,b.x,d.x})-ox));
   int y0=std::max(24.,std::ceil(std::min({a.y,b.y,d.y})-oy)),y1=std::min(h-25.,std::floor(std::max({a.y,b.y,d.y})-oy));
   if(x0>x1||y0>y1)continue;counted++;
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){const double u=edge(x+ox-a.x,y+oy-a.y,d.x-a.x,d.y-a.y)/den,v=edge(b.x-a.x,b.y-a.y,x+ox-a.x,y+oy-a.y)/den;
    if(u<0||v<0||u+v>1.)continue;double z=a.z+(b.z-a.z)*u+(d.z-a.z)*v;int k=y*w+x;if(z>=-1&&z<=1&&z<depth[k]){depth[k]=z;ids[k]=role[i];}
   }
  }
 }
 return counted;
}
