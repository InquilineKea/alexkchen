// Live semi-classical molecular dynamics of nuclear pasta.
// Two-body potential and parameters: Schneider et al. 2013 (arXiv:1307.1678), Table I
//   v = a e^(-r2/Lam) + (b +/- c) e^(-r2/2Lam) + (alpha/r) e^(-r/lam) for proton pairs
// 4,000 nucleons, 40% protons, periodic box that can be squeezed or sheared.
const N=4000,NP=1600,M=938.9,LAM=1.25,LC=10,ALP=1.44,RC=4.5,SK=1.8,G=40,DT=2,KC=8;
const mk=n=>new Float64Array(n);
const x=mk(N),y=mk(N),z=mk(N),vx=mk(N),vy=mk(N),vz=mk(N),fx=mk(N),fy=mk(N),fz=mk(N),cx=mk(NP),cy=mk(NP),cz=mk(NP),rx=mk(N),ry=mk(N),rz=mk(N);
let L=43,Lt=43,g=0,flips=0,T=1,shear=false,on=false,busy=false,t=0,En=0,Ec=0,Tn=1,nb=new Int32Array(9e5),st=new Int32Array(N+1),ord=new Int32Array(N),sx=mk(N),sy=mk(N),sz=mk(N),ci=new Int32Array(N),ready=false,budget=20,rest=12,W=0,Wn=0,step=0;
const TB=2048,tf=[mk(TB+2),mk(TB+2)],tu=[mk(TB+2),mk(TB+2)],ts=TB/(RC*RC);
for(let i=0;i<TB+2;i++){const e=Math.exp(-i/ts/(2*LAM));for(let k=0;k<2;k++){const u=110*e*e,v=(k?-2:-50)*e;tu[k][i]=u+v;tf[k][i]=(2*u+v)/LAM}}
const CB=2400,CR=60,cf=mk(CB+2),cu=mk(CB+2);for(let i=1;i<CB+2;i++){const r=i*CR/CB,u=ALP*Math.exp(-r/LC)/r;cu[i]=u;cf[i]=u*(1/r+1/LC)/r}cu[0]=cu[1];cf[0]=cf[1];
const gs=()=>Math.sqrt(-2*Math.log(Math.random()+1e-300))*Math.cos(6.2831853*Math.random());
function wrap(i){let k=Math.floor(y[i]/L);y[i]-=k*L;x[i]-=k*g*L;x[i]-=L*Math.floor((x[i]-g*y[i])/L);z[i]-=L*Math.floor(z[i]/L)}
function build(){const rl=RC+SK,r2=rl*rl,nc=Math.max(3,Math.min(16,Math.floor(L/(rl*Math.sqrt(1+g*g))))),C=nc**3,cs=new Int32Array(C+1);
 for(let i=0;i<N;i++){wrap(i);rx[i]=x[i];ry[i]=y[i];rz[i]=z[i];const a=Math.min(nc-1,(x[i]-g*y[i])/L*nc|0),b=Math.min(nc-1,y[i]/L*nc|0),c=Math.min(nc-1,z[i]/L*nc|0);ci[i]=(a*nc+b)*nc+c;cs[ci[i]+1]++}
 for(let k=0;k<C;k++)cs[k+1]+=cs[k];const f=cs.slice(0,C);for(let i=0;i<N;i++){const k=f[ci[i]]++;ord[k]=i;sx[k]=x[i];sy[k]=y[i];sz[k]=z[i]}
 let m=0;for(let a=0;a<nc;a++)for(let b=0;b<nc;b++)for(let c=0;c<nc;c++){const k0=(a*nc+b)*nc+c;for(let I=cs[k0];I<cs[k0+1];I++){st[I]=m;const X=sx[I],Y=sy[I],Z=sz[I];
  for(let J=I+1;J<cs[k0+1];J++){const dx=X-sx[J],dy=Y-sy[J],dz=Z-sz[J];if(dx*dx+dy*dy+dz*dz<r2)nb[m++]=ord[J]}
  for(let p=0;p<2;p++)for(let q=-1;q<2;q++)for(let r=-1;r<2;r++){if(!p&&(q<0||(!q&&r<=0)))continue;let A=a+p,B=b+q,D=c+r,ox=0,oy=0,oz=0;if(A>=nc){A-=nc;ox=-L}if(B<0){B+=nc;oy=L}else if(B>=nc){B-=nc;oy=-L}if(D<0){D+=nc;oz=L}else if(D>=nc){D-=nc;oz=-L}
   const XX=X+ox+g*oy,YY=Y+oy,ZZ=Z+oz,k=(A*nc+B)*nc+D;for(let J=cs[k];J<cs[k+1];J++){const dx=XX-sx[J],dy=YY-sy[J],dz=ZZ-sz[J];if(dx*dx+dy*dy+dz*dz<r2)nb[m++]=ord[J]}}}}
 st[N]=m}
function nuc(){fx.fill(0);fy.fill(0);fz.fill(0);const h=L/2,r2c=RC*RC,gL=g*L;let E=0,w=0;
 for(let I=0;I<N;I++){const i=ord[I],X=x[i],Y=y[i],Z=z[i],pi=i<NP;let ax=0,ay=0,az=0;for(let k=st[I],e=st[I+1];k<e;k++){const j=nb[k];let dx=X-x[j],dy=Y-y[j],dz=Z-z[j];
  if(dy>h){dy-=L;dx-=gL}else if(dy<-h){dy+=L;dx+=gL}if(dx>h)dx-=L;else if(dx<-h)dx+=L;if(dz>h)dz-=L;else if(dz<-h)dz+=L;const r2=dx*dx+dy*dy+dz*dz;if(r2>=r2c)continue;
  const b=pi===(j<NP)?1:0,q=r2*ts,o=q|0,u=q-o,F=tf[b],U=tu[b],f=F[o]+u*(F[o+1]-F[o]);E+=U[o]+u*(U[o+1]-U[o]);w+=f*dx*dy;ax+=f*dx;ay+=f*dy;az+=f*dz;fx[j]-=f*dx;fy[j]-=f*dy;fz[j]-=f*dz}
  fx[i]+=ax;fy[i]+=ay;fz[i]+=az}W+=w;Wn++;return E}
let Wc=0;function coul(){const h=L/2,h2=Math.min(h*h,CR*CR*.99),gL=g*L,s=CB/CR;let E=0;Wc=0;cx.fill(0);cy.fill(0);cz.fill(0);
 for(let i=0;i<NP;i++){const X=x[i],Y=y[i],Z=z[i];let ax=0,ay=0,az=0;for(let j=i+1;j<NP;j++){let dx=X-x[j],dy=Y-y[j],dz=Z-z[j];
  if(dy>h){dy-=L;dx-=gL}else if(dy<-h){dy+=L;dx+=gL}if(dx>h)dx-=L;else if(dx<-h)dx+=L;if(dz>h)dz-=L;else if(dz<-h)dz+=L;const r2=dx*dx+dy*dy+dz*dz;if(r2>=h2)continue;
  const q=Math.sqrt(r2)*s,o=q|0,u=q-o,f=cf[o]+u*(cf[o+1]-cf[o]);E+=cu[o]+u*(cu[o+1]-cu[o]);Wc+=f*dx*dy;ax+=f*dx;ay+=f*dy;az+=f*dz;cx[j]-=f*dx;cy[j]-=f*dy;cz[j]-=f*dz}
  cx[i]+=ax;cy[i]+=ay;cz[i]+=az}return E}
function one(){const q=DT/2/M;
 if(step%KC===0)for(let i=0;i<NP;i++){vx[i]+=q*KC*cx[i];vy[i]+=q*KC*cy[i];vz[i]+=q*KC*cz[i]}
 // squeeze / shear the box, carrying the matter with it
 let re=false;if(Math.abs(Lt-L)>1e-4){const L2=L+Math.max(-.004,Math.min(.004,Lt-L)),f=L2/L;for(let i=0;i<N;i++){x[i]*=f;y[i]*=f;z[i]*=f}L=L2;re=step%4===0}
 if(shear){const d=2.5e-4;for(let i=0;i<N;i++)x[i]+=d*y[i];g+=d;if(g>.5){g-=1;flips++;re=true}}
 let md=0;for(let i=0;i<N;i++){vx[i]+=q*fx[i];vy[i]+=q*fy[i];vz[i]+=q*fz[i];x[i]+=DT*vx[i];y[i]+=DT*vy[i];z[i]+=DT*vz[i];const a=x[i]-rx[i],b=y[i]-ry[i],c=z[i]-rz[i],r=a*a+b*b+c*c;if(r>md)md=r}
 if(re||md>SK*SK/4)build();En=nuc();for(let i=0;i<N;i++){vx[i]+=q*fx[i];vy[i]+=q*fy[i];vz[i]+=q*fz[i]}
 if(step%KC===KC-1){Ec=coul();for(let i=0;i<NP;i++){vx[i]+=q*KC*cx[i];vy[i]+=q*KC*cy[i];vz[i]+=q*KC*cz[i]}}
 if(step%10===0){let k=0;for(let i=0;i<N;i++)k+=vx[i]*vx[i]+vy[i]*vy[i]+vz[i]*vz[i];Tn=M*k/3/N;const f=Math.sqrt(1+.06*(T/Tn-1));for(let i=0;i<N;i++){vx[i]*=f;vy[i]*=f;vz[i]*=f}}
 step++;t+=DT}
// smooth proton density on a grid that shears with the box
const ex=mk(16);function field(){const O=new Float32Array(G*G*G),h=L/G,s=Math.max(1.35,.85*h),R=Math.min(6,Math.ceil(2.5*s/h)),c=1/((2*Math.PI)**1.5*s**3),i2=1/(2*s*s);
 for(let i=0;i<NP;i++){const v=y[i]/h,u=(x[i]-g*y[i])/h,w=z[i]/h,v0=Math.round(v),w0=Math.round(w);
  for(let a=-R;a<=R;a++){const dv=v0+a-v,ea=Math.exp(-(dv*dv)*h*h*i2)*c,uc=u-g*dv,u0=Math.round(uc),V=((v0+a)%G+G)%G;for(let d=-R;d<=R;d++){const q=u0+d-uc;ex[d+R]=Math.exp(-q*q*h*h*i2)*ea}
   for(let b=-R;b<=R;b++){const dw=w0+b-w,eb=Math.exp(-(dw*dw)*h*h*i2),o=(((w0+b)%G+G)%G)*G*G+V*G;for(let d=-R;d<=R;d++)O[o+((u0+d)%G+G)%G]+=ex[d+R]*eb}}}return O}
function post(){const p=new Float32Array(N*3);for(let i=0;i<N;i++){const v=y[i]/L;p[3*i]=((x[i]-g*y[i])/L%1+1)%1;p[3*i+1]=(v%1+1)%1;p[3*i+2]=(z[i]/L%1+1)%1}
 let k=0;for(let i=0;i<N;i++)k+=vx[i]*vy[i];const S=-(W/Math.max(1,Wn)+Wc+M*k)/L**3;W=0;Wn=0;const f=field();
 postMessage({f,p,L,g,G,strain:g+flips,T:Tn,E:(En+Ec)/N,t,n:N/L**3,S},[f.buffer,p.buffer])}
function loop(){if(!on||!ready){busy=false;return}busy=true;const a=performance.now();do one();while(performance.now()-a<budget);post();setTimeout(loop,rest)}
onmessage=e=>{const m=e.data;
 if(m.pos){L=Lt=Math.cbrt(N/m.n);g=0;flips=0;step=0;t=0;for(let i=0;i<N;i++){x[i]=m.pos[3*i]/65536*L;y[i]=m.pos[3*i+1]/65536*L;z[i]=m.pos[3*i+2]/65536*L;const q=Math.sqrt(T/M);vx[i]=q*gs();vy[i]=q*gs();vz[i]=q*gs()}
  let a=0,b=0,c=0;for(let i=0;i<N;i++){a+=vx[i];b+=vy[i];c+=vz[i]}for(let i=0;i<N;i++){vx[i]-=a/N;vy[i]-=b/N;vz[i]-=c/N}build();En=nuc();Ec=coul();ready=true;post()}
 if(m.n&&!m.pos)Lt=Math.cbrt(N/m.n);if(m.T)T=m.T;if('shear'in m)shear=m.shear;if(m.budget)budget=m.budget;if(m.rest)rest=m.rest;if('on'in m)on=m.on;if(on&&!busy)loop()};
