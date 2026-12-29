// Offline cook for pasta-data.js: anneals 4,000 nucleons from random starts, T 2 -> 1 MeV.
// gcc -Ofast -march=native cook-pasta.c -o cook -lm && ./cook 0.050 100000 2.0 1.0   (density per fm^3, steps, T start, T end)
// semi-classical nucleon MD, Horowitz potential (Schneider+2013 Table I)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define N 4000
#define NP 1600
static const float M=938.9f,LAM=1.25f,LC=10.f,ALP=1.44f,RC=4.5f,SK=1.8f;
static float x[N],y[N],z[N],vx[N],vy[N],vz[N],fx[N],fy[N],fz[N],cx[NP],cy[NP],cz[NP],rx[N],ry[N],rz[N];
static float px_[NP],py_[NP],pz_[NP];static int *nb,*st;static float L;static unsigned long long s=88172645463325252ULL;
static double R(){s^=s<<13;s^=s>>7;s^=s<<17;return (s>>11)*(1.0/9007199254740992.0);}
static double G(){return sqrt(-2*log(R()+1e-300))*cos(6.283185307*R());}
static int *head,*nxt;
static int ord[N],cs[40000];static float sx[N],sy[N],sz[N];
static void build(){float rl=RC+SK,r2=rl*rl;int nc=(int)(L/rl);if(nc<3)nc=3;if(nc>30)nc=30;float w=L/nc;int C=nc*nc*nc;
 static int ci[N];memset(cs,0,4*(C+1));
 for(int i=0;i<N;i++){x[i]-=L*floorf(x[i]/L);y[i]-=L*floorf(y[i]/L);z[i]-=L*floorf(z[i]/L);int a=x[i]/w,b=y[i]/w,c=z[i]/w;if(a>=nc)a=nc-1;if(b>=nc)b=nc-1;if(c>=nc)c=nc-1;ci[i]=(a*nc+b)*nc+c;cs[ci[i]+1]++;rx[i]=x[i];ry[i]=y[i];rz[i]=z[i];}
 for(int k=0;k<C;k++)cs[k+1]+=cs[k];static int fil[40000];memcpy(fil,cs,4*C);
 for(int i=0;i<N;i++){int k=fil[ci[i]]++;ord[k]=i;sx[k]=x[i];sy[k]=y[i];sz[k]=z[i];}
 int m=0;for(int a=0;a<nc;a++)for(int b=0;b<nc;b++)for(int c=0;c<nc;c++){int k0=(a*nc+b)*nc+c;
  for(int I=cs[k0];I<cs[k0+1];I++){int i=ord[I];st[I]=m;float X=sx[I],Y=sy[I],Z=sz[I];
   for(int J=I+1;J<cs[k0+1];J++){float dx=X-sx[J],dy=Y-sy[J],dz=Z-sz[J];nb[m]=ord[J];m+=(dx*dx+dy*dy+dz*dz<r2);}
   for(int p=0;p<2;p++)for(int q=-1;q<2;q++)for(int r=-1;r<2;r++){if(p==0&&(q<0||(q==0&&r<=0)))continue;
    int A=a+p,B=b+q,D=c+r;float ox=0,oy=0,oz=0;if(A>=nc){A-=nc;ox=-L;}if(B<0){B+=nc;oy=L;}else if(B>=nc){B-=nc;oy=-L;}if(D<0){D+=nc;oz=L;}else if(D>=nc){D-=nc;oz=-L;}
    int k=(A*nc+B)*nc+D;float XX=X+ox,YY=Y+oy,ZZ=Z+oz;for(int J=cs[k];J<cs[k+1];J++){float dx=XX-sx[J],dy=YY-sy[J],dz=ZZ-sz[J];nb[m]=ord[J];m+=(dx*dx+dy*dy+dz*dz<r2);}}}}
 st[N]=m;}
#define TB 4096
static float tf[2][TB+2],tu[2][TB+2];static void tab(){for(int i=0;i<TB+2;i++){float r2=RC*RC*i/TB,e=expf(-r2/(2*LAM));for(int k=0;k<2;k++){float B=k?-2.f:-50.f,u=110*e*e,v=B*e;tu[k][i]=u+v;tf[k][i]=(2*u+v)/LAM;}}}
static double nuc(){float ts=TB/(RC*RC),h=L/2;memset(fx,0,sizeof fx);memset(fy,0,sizeof fy);memset(fz,0,sizeof fz);double E=0;float r2c=RC*RC,iL=1/L;
 for(int I=0;I<N;I++){int i=ord[I];float X=x[i],Y=y[i],Z=z[i],ax=0,ay=0,az=0;for(int k=st[I];k<st[I+1];k++){int j=nb[k];float dx=X-x[j],dy=Y-y[j],dz=Z-z[j];
  dx+=dx>h?-L:0;dx+=dx<-h?L:0;dy+=dy>h?-L:0;dy+=dy<-h?L:0;dz+=dz>h?-L:0;dz+=dz<-h?L:0;float r2=dx*dx+dy*dy+dz*dz;if(r2>=r2c)continue;
  int b=(i<NP)==(j<NP);float w=r2*ts;int o=w;w-=o;E+=tu[b][o]+w*(tu[b][o+1]-tu[b][o]);float f=tf[b][o]+w*(tf[b][o+1]-tf[b][o]);
  ax+=f*dx;ay+=f*dy;az+=f*dz;fx[j]-=f*dx;fy[j]-=f*dy;fz[j]-=f*dz;}fx[i]+=ax;fy[i]+=ay;fz[i]+=az;}return E;}
static double coul(){for(int i=0;i<NP;i++){px_[i]=x[i]-L*floorf(x[i]/L);py_[i]=y[i]-L*floorf(y[i]/L);pz_[i]=z[i]-L*floorf(z[i]/L);}float h=L/2,h2=h*h,iL=1/L;double E=0;
 for(int i=0;i<NP;i++){float X=px_[i],Y=py_[i],Z=pz_[i],ax=0,ay=0,az=0,e=0;
  #pragma GCC ivdep
  for(int j=0;j<NP;j++){float dx=X-px_[j],dy=Y-py_[j],dz=Z-pz_[j];dx+=dx>h?-L:0;dx+=dx<-h?L:0;dy+=dy>h?-L:0;dy+=dy<-h?L:0;dz+=dz>h?-L:0;dz+=dz<-h?L:0;
   float r2=dx*dx+dy*dy+dz*dz,m=(r2<h2&&r2>1e-6f)?1.f:0.f;r2+=1e-6f;float r=sqrtf(r2),u=ALP*expf(-r/LC)/r*m;e+=u;float f=u*(1/r+1/LC)/r;ax+=f*dx;ay+=f*dy;az+=f*dz;}
  cx[i]=ax;cy[i]=ay;cz[i]=az;E+=e;}return E/2;}
int main(int c,char**v){double n=atof(v[1]);long steps=atol(v[2]);double T0=atof(v[3]),T1=atof(v[4]);s^=(unsigned long long)(n*1e6)*2654435761ULL;for(int i=0;i<50;i++)R();
 L=cbrt(N/n);nb=malloc(4*N*900);st=malloc(4*(N+1));nxt=malloc(4*N);float dt=2;
 int g=ceil(cbrt(N));int k=0;int perm[N];for(int i=0;i<N;i++)perm[i]=i;for(int i=N-1;i>0;i--){int j=R()*(i+1);int t=perm[i];perm[i]=perm[j];perm[j]=t;}
 for(int a=0;a<g;a++)for(int b=0;b<g;b++)for(int d=0;d<g&&k<N;d++,k++){int i=perm[k];x[i]=(a+.5+.1*G())*L/g;y[i]=(b+.5+.1*G())*L/g;z[i]=(d+.5+.1*G())*L/g;}
 for(int i=0;i<N;i++){double q=sqrt(T0/M);vx[i]=q*G();vy[i]=q*G();vz[i]=q*G();}
 tab();build();double En=nuc(),Ec=coul();float q=dt/2/M;const int K=4;
 for(long t=0;t<steps;t++){double T=T0+(T1-T0)*fmin(1,1.25*t/(double)steps);
  if(t%K==0)for(int i=0;i<NP;i++){vx[i]+=q*K*cx[i];vy[i]+=q*K*cy[i];vz[i]+=q*K*cz[i];}
  float md=0;for(int i=0;i<N;i++){vx[i]+=q*fx[i];vy[i]+=q*fy[i];vz[i]+=q*fz[i];x[i]+=dt*vx[i];y[i]+=dt*vy[i];z[i]+=dt*vz[i];float a=x[i]-rx[i],b=y[i]-ry[i],d=z[i]-rz[i];float r=a*a+b*b+d*d;if(r>md)md=r;}
  if(md>SK*SK/4)build();En=nuc();for(int i=0;i<N;i++){vx[i]+=q*fx[i];vy[i]+=q*fy[i];vz[i]+=q*fz[i];}
  if(t%K==K-1){Ec=coul();for(int i=0;i<NP;i++){vx[i]+=q*K*cx[i];vy[i]+=q*K*cy[i];vz[i]+=q*K*cz[i];}}
  if(t%20==0||t%20000==0){double ke=0,px=0,py=0,pz=0;for(int i=0;i<N;i++){px+=vx[i];py+=vy[i];pz+=vz[i];}px/=N;py/=N;pz/=N;for(int i=0;i<N;i++){vx[i]-=px;vy[i]-=py;vz[i]-=pz;ke+=vx[i]*vx[i]+vy[i]*vy[i]+vz[i]*vz[i];}
   double Tn=M*ke/(3*N);float f=sqrt(1+.05*(T/Tn-1));for(int i=0;i<N;i++){vx[i]*=f;vy[i]*=f;vz[i]*=f;}
   if(t%20000==0){fprintf(stderr,"n=%.3f t=%ld T=%.3f V/N=%.4f (nuc %.3f coul %.3f)\n",n,t,Tn,(En+Ec)/N,En/N,Ec/N);
    char nm[64];sprintf(nm,"s_%.3f.bin",n);FILE*o=fopen(nm,"wb");for(int i=0;i<N;i++){float p[3]={x[i]-L*floorf(x[i]/L),y[i]-L*floorf(y[i]/L),z[i]-L*floorf(z[i]/L)};fwrite(p,4,3,o);}fclose(o);}}}
 char nm[64];sprintf(nm,"s_%.3f.bin",n);FILE*o=fopen(nm,"wb");for(int i=0;i<N;i++){float p[3]={x[i]-L*floorf(x[i]/L),y[i]-L*floorf(y[i]/L),z[i]-L*floorf(z[i]/L)};fwrite(p,4,3,o);}fclose(o);fprintf(stderr,"DONE %.3f\n",n);}
