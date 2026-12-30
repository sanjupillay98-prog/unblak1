#include <cmath>
#include <algorithm>
#include <cstdio>
using namespace std;
const int W=1080,N=240;
unsigned char a[1254][1254],b[1254][1254],out[W][W][3];
float sq(float f){return f*f;}
float G(float a){return expf(-a*a);}
struct Data{float bg,base,mask,angle,n,rim,sweep,fy,by;};
Data d[W][W];
float sample(unsigned char src[][1254],float x,float y){
 int u=x,v=y;float i=x-u,j=y-v;
 return (1-j)*((1-i)*src[v][u]+i*src[v][u+1])+j*((1-i)*src[v+1][u]+i*src[v+1][u+1]);
}
float clip(float v){return clamp(v,0.f,1.f);}
int main(int argc,char**argv){
 fread(a,1,sizeof a,stdin);fread(b,1,sizeof b,stdin);
 for(int j=0;j<W;j++){
 float y=(j-540)*1.16+627;
 int row=round(y),l=300,r=949;
 while(l<624&&a[row][l]>105)l++;
 while(r>624&&a[row][r]>105)r--;
 for(int i=0;i<W;i++){
 auto &p=d[j][i];float x=(i-540)*1.16+624,u=(x-624)/309;
 p.bg=5+26*G((x-648)/441)*G((y-590)/574)+18*G((y-1126)/87)*G(u/1.4)-29*G((y-1143)/17)*G(u/.85);
 float edge=min(x-l,r-x)-1;
 if(y>1024){float bottom=308-63*clip((y-1036)/66);edge=min(edge,bottom-abs(x-624));}
 if(y<106||y>1147||edge<-.7)continue;
 if(y>1097&&y<1148){
 float h=1146-22*pow(abs((x-624)/242),3.5);
 edge=min(edge,h-y); if(y>1104)edge=min(241.f-abs(x-624),h-y);
 }
 if(y<133)edge=min(edge,y-106-12*sq((x-624)/267));
 if(edge<-.7)continue;
 p.mask=clip(edge+.7);
 p.base=sample(a,x,y); if(y>1100){float ring=1127-18*pow(abs((x-624)/242),3.5);p.base=(y>ring?142+50*G((u-.32)/.4)-75*abs(u)+25*G((y-ring-2)/2):10);}
 if(y>450&&y<780){
 float f=clip((y-450)/48)*clip((780-y)/57);
 float ref=sample(a,x,435+36*sinf((y-435)/36))*(1-clip((y-480)/270))+sample(a,x,780+42*sinf((y-780)/42))*clip((y-480)/270);
 p.base=p.base*(1-f)+ref*f;
 }
 p.angle=asinf(clamp(u,-1.f,1.f));p.n=cosf(p.angle);
 p.fy=y;p.by=607+(y-624)*.88;
 p.rim=G((edge-2)/2.8)*(14+24*G((y-270)/74))+5*G(edge/13);
 p.sweep=G((y-425)/462);
 }}
 const bool proof=argc>1;
 for(int t=0;t<N;t+=proof?30:1){
 float theta=2*M_PI*t/N,angle=theta-.33f*sinf(2*theta);
 float k=.66f*sinf(theta-.7f);
 #pragma omp parallel for
 for(int i=0;i<W;i++){
 float phi=d[540][i].angle-angle;
 float cf=cosf(phi),s=sinf(phi),fx=624+309*s,bx=921-262*s;
 float shine=12*G((d[540][i].angle-k)/.25);
 for(int j=0;j<W;j++){
 auto p=d[j][i];float v=p.bg;
 if(p.mask){
 float body=p.base+p.rim+shine*p.sweep;
 float ink=0;
 if(cf>.325&&p.fy>503&&p.fy<702&&fx>350&&fx<920)ink=sample(a,fx,p.fy);
 if(cf<-.68&&p.by>437&&p.by<779&&bx>740&&bx<1104)ink=sample(b,bx,p.by);
 float coverage=clip((ink-47)/181);
 body+=coverage*((199+34*p.n)*clip(p.n*4)-body);
 v+=(body-v)*p.mask;
 }
 for(int c=0;c<3;c++)out[j][i][c]=clamp(v*(.99f+.011f*c),0.f,255.f);
 }}
 fwrite(out,1,sizeof out,stdout);
 }}
