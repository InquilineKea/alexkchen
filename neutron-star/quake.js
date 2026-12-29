// Crust of the star as a thin elastic shell on an icosphere.
// 1) stick-slip: every patch stores strain, fails at its breaking strain, hands stress to its neighbours -> avalanche = starquake
// 2) waves: torsional stream function  psi_tt = (v/R)^2 (Lap + 2) psi - g psi_t ,  whose modes are f_l ~ sqrt((l-1)(l+2)) v/(2 pi R)
class Crust{
 constructor(n=5){
  const t=(1+5**.5)/2;let P=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p=>{const l=Math.hypot(...p);return p.map(q=>q/l)});
  let T=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(let k=0;k<n;k++){const M=new Map,mid=(a,b)=>{const key=a<b?a*1e6+b:b*1e6+a;let i=M.get(key);if(i===undefined){const q=[0,1,2].map(c=>P[a][c]+P[b][c]),l=Math.hypot(...q);i=P.push(q.map(c=>c/l))-1;M.set(key,i)}return i};
   const N=[];for(const[a,b,c]of T){const x=mid(a,b),y=mid(b,c),z=mid(c,a);N.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}T=N}
  const V=this.n=P.length;this.P=new Float32Array(P.flat());this.T=new Uint16Array(T.flat());
  const nb=Array.from({length:V},()=>new Map),A=new Float64Array(V);
  for(const t of T)for(let e=0;e<3;e++){const i=t[e],j=t[(e+1)%3],k=t[(e+2)%3],u=[0,1,2].map(c=>P[i][c]-P[k][c]),w=[0,1,2].map(c=>P[j][c]-P[k][c]);
   const d=u[0]*w[0]+u[1]*w[1]+u[2]*w[2],cr=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]),ct=d/cr/2;
   nb[i].set(j,(nb[i].get(j)||0)+ct);nb[j].set(i,(nb[j].get(i)||0)+ct);A[i]+=cr/6;A[j]+=cr/6;A[k]+=cr/6}
  for(let i=0;i<V;i++)A[i]/=1; // each triangle visited 3 times with 1/6 of |cross| = its area/3 per corner per visit /... normalised below
  let S=0;for(const a of A)S+=a;for(let i=0;i<V;i++)A[i]*=4*Math.PI/S;this.A=A;
  this.off=new Uint32Array(V+1);const J=[],W=[];let gm=0;for(let i=0;i<V;i++){this.off[i]=J.length;let s=0;for(const[j,w]of nb[i]){J.push(j);W.push(w/A[i]);s+=w/A[i]}if(s>gm)gm=s}this.off[V]=J.length;
  this.J=new Uint16Array(J);this.W=new Float32Array(W);this.lmax=2*gm;
  this.psi=new Float32Array(V);this.vel=new Float32Array(V);this.s=new Float32Array(V);this.th=new Float32Array(V);this.pat=new Float32Array(V);
  this.glow=new Float32Array(V);this.scar=new Float32Array(V);this.hit=new Uint8Array(V);this.grad=new Float32Array(3*V);
  this.w0=79;this.g=2.2;this.busy=false;this.rec=new Float32Array(12000);this.nrec=0;this.seis=0;this.t=0;this.reseed(7)}
 rnd(){let t=this.r+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
 // tangled loading pattern: a few random plane waves
 reseed(k){this.r=k*7919|0;const w=[];for(let i=0;i<14;i++){const a=this.rnd()*6.283,z=2*this.rnd()-1,q=Math.sqrt(1-z*z),f=2+7*this.rnd();w.push([q*Math.cos(a)*f,q*Math.sin(a)*f,z*f,this.rnd()*6.283,1/Math.sqrt(f)])}
  let mn=1e9,mx=-1e9;const{P,pat}=this;for(let i=0;i<this.n;i++){let s=0;for(const q of w)s+=q[4]*Math.cos(P[3*i]*q[0]+P[3*i+1]*q[1]+P[3*i+2]*q[2]+q[3]);pat[i]=s;mn=Math.min(mn,s);mx=Math.max(mx,s)}
  for(let i=0;i<this.n;i++){pat[i]=(pat[i]-mn)/(mx-mn);this.th[i]=.88+.24*this.rnd()}}
 wind(x){for(let i=0;i<this.n;i++)this.s[i]=Math.min(this.th[i]*.995,this.th[i]*x*(.8+.32*this.pat[i]+.06*(this.rnd()-.5)))}
 heal(){this.psi.fill(0);this.vel.fill(0);this.glow.fill(0);this.scar.fill(0);this.busy=false;this.nrec=0}
 near(x,y,z){let b=-2,k=0;const P=this.P;for(let i=0;i<this.n;i++){const d=P[3*i]*x+P[3*i+1]*y+P[3*i+2]*z;if(d>b){b=d;k=i}}return k}
 // same, but by walking the mesh downhill from a nearby vertex
 walk(k,x,y,z){const{P,off,J}=this;let b=P[3*k]*x+P[3*k+1]*y+P[3*k+2]*z;for(let g=0;g<400;g++){let m=k;for(let o=off[k];o<off[k+1];o++){const j=J[o],d=P[3*j]*x+P[3*j+1]*y+P[3*j+2]*z;if(d>b){b=d;m=j}}if(m===k)break;k=m}return k}
 // slow loading; returns index of the first patch to go, or -1
 load(d){let k=-1,m=1;for(let i=0;i<this.n;i++){this.s[i]+=d*(.25+this.pat[i]);const q=this.s[i]/this.th[i];if(q>=m){m=q;k=i}}return k}
 start(i,force){this.busy=true;this.hit.fill(0);this.t=0;this.nrec=0;this.front=[i];this.gen=0;this.next=0;this.ev={i,area:0,q:0,cells:0,t:0};this.hit[i]=1;if(force)this.s[i]=Math.max(this.s[i],this.th[i]);
  const a=this.rnd()*6.283,z=2*this.rnd()-1,q=Math.sqrt(1-z*z);this.ax=[q*Math.cos(a),q*Math.sin(a),z]}
 rupture(){const F=this.front,N=[],{off,J,s,th,hit,P,A,ev,ax}=this,e=ev.i;
  for(const i of F){const s0=s[i],s1=.12*this.rnd(),d=s0-s1;s[i]=s1;const k=off[i+1]-off[i];
   ev.area+=A[i];ev.q+=A[i]*(s0*s0-s1*s1);ev.cells++;this.glow[i]=1;this.scar[i]=1;
   const sg=Math.tanh(4*((P[3*i]-P[3*e])*ax[0]+(P[3*i+1]-P[3*e+1])*ax[1]+(P[3*i+2]-P[3*e+2])*ax[2])+.35);this.vel[i]+=22*d*sg;
   for(let o=off[i];o<off[i+1];o++){const j=J[o];if(hit[j])continue;s[j]+=.93*d/k;if(s[j]>=th[j]*.985){hit[j]=1;N.push(j)}}}
  this.front=N;if(N.length)ev.t=this.t}
 step(dt){const{n,off,J,W,psi,vel,A,P}=this,w2=this.w0*this.w0*dt,g=1-this.g*dt;
  for(let i=0;i<n;i++){let l=0;const p=psi[i];for(let o=off[i];o<off[i+1];o++)l+=W[o]*(psi[J[o]]-p);vel[i]=vel[i]*g+w2*(l+2*p)}
  // drop l=0 (no meaning for a stream function) and l=1 (rigid rotation)
  let a=0,x=0,y=0,z=0;for(let i=0;i<n;i++){const v=vel[i]*A[i];a+=v;x+=v*P[3*i];y+=v*P[3*i+1];z+=v*P[3*i+2]}a/=12.566;x*=.2387;y*=.2387;z*=.2387;
  for(let i=0;i<n;i++){vel[i]-=a+x*P[3*i]+y*P[3*i+1]+z*P[3*i+2];psi[i]+=dt*vel[i]}
  if((this.k=(this.k|0)+1)%3===0){const u=this.tmp||(this.tmp=new Float32Array(n));for(let i=0;i<n;i++){let m=0;const a=off[i],b=off[i+1];for(let o=a;o<b;o++)m+=vel[J[o]];u[i]=vel[i]+.02*(m/(b-a)-vel[i])}vel.set(u)}
  this.t+=dt;if(this.nrec<this.rec.length)this.rec[this.nrec++]=psi[this.seis]}
 get dt(){return 1.1/(this.w0*Math.sqrt(this.lmax))}
 // advance T seconds of star time
 run(T){const dt=this.dt,k=Math.max(1,Math.round(T/dt)),tg=.036/this.w0/.8;for(let q=0;q<k;q++){while(this.front.length&&this.t>=this.next){this.rupture();this.next+=tg}this.step(dt)}return k*dt}
 fade(d){for(let i=0;i<this.n;i++){this.glow[i]*=1-d;this.scar[i]*=1-d*.12}}
 slopes(){const{n,off,J,psi,P,grad}=this;for(let i=0;i<n;i++){let x=0,y=0,z=0;const p=psi[i];for(let o=off[i];o<off[i+1];o++){const j=J[o],d=psi[j]-p;x+=d*(P[3*j]-P[3*i]);y+=d*(P[3*j+1]-P[3*i+1]);z+=d*(P[3*j+2]-P[3*i+2])}grad[3*i]=x*250;grad[3*i+1]=y*250;grad[3*i+2]=z*250}}
 // amplitude spectrum of the seismogram (Hann window)
 spec(f0,f1,m){const n=this.nrec,dt=this.dt,o=new Float32Array(m);if(n<40)return o;for(let k=0;k<m;k++){const w=6.28318*(f0+(f1-f0)*k/(m-1))*dt,c=Math.cos(w),s=Math.sin(w);let a=1,b=0,re=0,im=0;for(let i=0;i<n;i++){const h=this.rec[i]*(1-Math.cos(6.28318*i/n));re+=h*a;im+=h*b;const t=a*c-b*s;b=a*s+b*c;a=t}o[k]=Math.hypot(re,im)}return o}
}
if(typeof module!=='undefined')module.exports={Crust};
