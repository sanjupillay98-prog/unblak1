// Project the approved artwork onto a rotating cylindrical surface in the actual
// orthographic camera used by the physically rendered can. Both paint passes are
// rendered from identical 3D geometry; there is no 2D can silhouette warp.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cstring>
#include <vector>
#include <string>
using namespace std;
static constexpr int W=3840,H=2160,R=1254,N=240;
static constexpr float pi=3.14159265358979323846f;
static constexpr float dist=4.68f/W, center=.90f, pitch=atanf(1.49f/8.f);
vector<uint8_t> base(W*H*3),white(W*H*3),out(W*H*3),front(R*R),back(R*R),mark(R*R);
void load(const char* f,vector<uint8_t>& b){FILE* p=fopen(f,"rb");if(!p||fread(b.data(),1,b.size(),p)!=b.size()){fprintf(stderr,"Input failed: %s\n",f);exit(2);}fclose(p);}
float sample(const vector<uint8_t>& a,float x,float y){
 if(x<0||x>=R-1||y<0||y>=R-1)return 0;
 int u=x,v=y;float a0=x-u,b0=y-v;
 const uint8_t *p=a.data()+v*R+u;
 float t=(1-b0)*((1-a0)*p[0]+a0*p[1])+b0*((1-a0)*p[R]+a0*p[R+1]);
 return clamp((t-62.f)/135.f,0.f,1.f);
}
struct Col { int i; float phi, zdelta, coverage; };
int main(int argc,char** argv){
 load("base.rgb",base);load("ink.rgb",white);load("front.gray",front);load("back.gray",back);load("mark.gray",mark);
 vector<Col> cols;
 for(int i=0;i<W;i++){
  float x=(i+.5f-W*.5f)*dist;
  if(abs(x)>=.839f+dist*.5f)continue;
  float u=clamp(x/.839f,-.999999f,.999999f),y=-.839f*sqrtf(1-u*u);
  cols.push_back({i,asinf(u),-y*sinf(pitch)/cosf(pitch),clamp((.839f-abs(x))/dist+.5f,0.f,1.f)});
 }
 const bool still=argc>1;int begin=still?atoi(argv[1]):0,end=still?begin+1:N;
 for(int frame=begin;frame<end;frame++){
  memcpy(out.data(),base.data(),base.size());
  // Ease around the front and rear very slightly, with matched loop velocity.
  float phase=0;
  phase=2*pi*frame/N;float angle=phase-.16f*sinf(2*phase);
  #pragma omp parallel for schedule(static)
  for(int ci=0;ci<int(cols.size());ci++){
   auto c=cols[ci];float rel=remainderf(c.phi-angle,2*pi),rev=remainderf(rel-pi,2*pi);
   const bool f=abs(rel)<.84f,b=abs(rev)<.78f;
   if(!f&&!b)continue;
   for(int j=H*.24f;j<H*.87f;j++){
    float v=(H*.5f-(j+.5f))*dist;
    float z=center+v/cosf(pitch)+c.zdelta;
    float alpha=0;
    if(f){
      float sx=633.f+309.f*sinf(rel*1.58f),sy=600.f+(.93f-z)*580.f;
      if(abs(rel)<.76f&&sx>349.f&&sx<917.f&&sy>=501.f&&sy<=709.f)alpha=sample(front,sx,sy);
      if(z>.18f&&z<.43f)alpha=sample(mark,627.f+rel*870.f,627.f+(.309f-z)*1037.f);
    }else{
      alpha=sample(back,627.f+rev*816.f,627.f+(.82f-z)*973.f);
    }
    alpha*=c.coverage;
    if(alpha<=0)continue;
    // Ink illumination from a white coating on the exact same body. Blend only
    // the artwork pixels, leaving powder-coat, profile and lighting intact.
    auto p=(j*W+c.i)*3;
    for(int k=0;k<3;k++)out[p+k]=uint8_t(clamp(base[p+k]+alpha*(float(white[p+k])-base[p+k]),0.f,255.f)+.5f);
   }
  }
  if(fwrite(out.data(),1,out.size(),stdout)!=out.size())return 3;
 }
}
