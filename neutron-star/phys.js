// ---------- Stellar structure: TOV + SLy equation of state (Douchin & Haensel 2001; analytic fit Haensel & Potekhin 2004)
const PH=(()=>{
const G=6.674e-8,c=2.998e10,Ms=1.989e33;
const a=[0,6.22,6.121,.005925,.16326,6.48,11.4971,19.105,.8938,6.54,11.4950,-22.775,1.5707,4.3,14.08,27.80,-1.653,1.50,14.67];
const f0=x=>1/(Math.exp(x)+1);
const lP=x=>(a[1]+a[2]*x+a[3]*x**3)/(1+a[4]*x)*f0(a[5]*(x-a[6]))+(a[7]+a[8]*x)*f0(a[9]*(a[10]-x))+(a[11]+a[12]*x)*f0(a[13]*(a[14]-x))+(a[15]+a[16]*x)*f0(a[17]*(a[18]-x));
// inverse table log rho (log P)
const X=[],Y=[];for(let x=5;x<=16.2;x+=.01){X.push(x);Y.push(lP(x))}
const rhoOf=p=>{let l=0,h=Y.length-1;if(p<=Y[0])return X[0]+(p-Y[0])/1.5;while(h-l>1){const m=l+h>>1;Y[m]>p?h=m:l=m}return X[l]+(X[h]-X[l])*(p-Y[l])/(Y[h]-Y[l])};
function tov(lrc,keep){let r=1e3,rho=10**lrc,P=10**lP(lrc),m=4/3*Math.PI*r**3*rho;const out=keep?[[0,rho,P,0]]:null;
 const Pend=10**lP(5.2);const dP=(r,P,m,rho)=>-G*(rho+P/c/c)*(m+4*Math.PI*r**3*P/c/c)/(r*(r-2*G*m/c/c));
 for(let i=0;i<60000&&P>Pend;i++){rho=10**rhoOf(Math.log10(P));const g=dP(r,P,m,rho);let h=Math.min(5e3,.03*P/-g);h=Math.max(h,1);
  const P2=P+g*h/2,m2=m+4*Math.PI*r*r*rho*h/2,r2=r+h/2,rh2=10**rhoOf(Math.log10(Math.max(P2,Pend/10)));
  P+=dP(r2,P2,m2,rh2)*h;m+=4*Math.PI*r2*r2*rh2*h;r+=h;if(keep)out.push([r,rho,P,m])}
 return {R:r,M:m/Ms,prof:out}}
function star(M){let l=14.6,h=15.44;for(let i=0;i<34;i++){const q=(l+h)/2;tov(q).M<M?l=q:h=q}return Object.assign(tov((l+h)/2,true),{lrc:(l+h)/2})}
// ---- crust matter
const DRIP=4.3e11,PASTA=7.5e13,CC=1.28e14,n0=2.7e14;
const nucl=[[7.96e6,26,56,'Fe'],[2.71e8,28,62,'Ni'],[1.3e9,28,64,'Ni'],[1.48e9,28,66,'Ni'],[3.12e9,36,86,'Kr'],[1.1e10,34,84,'Se'],[2.8e10,32,82,'Ge'],[5.44e10,30,80,'Zn'],[9.64e10,28,78,'Ni'],[1.29e11,44,126,'Ru'],[1.88e11,42,124,'Mo'],[2.67e11,40,122,'Zr'],[3.79e11,38,120,'Sr'],[4.33e11,36,118,'Kr']];
// inner crust: Z~40 cells (SLy-like), A_cell grows with density
function ion(rho){if(rho<DRIP){for(const q of nucl)if(rho<=q[0])return{Z:q[1],A:q[2],Ac:q[2],s:q[3]};return{Z:36,A:118,Ac:118,s:'Kr'}}
 const t=Math.min(1,Math.log(rho/DRIP)/Math.log(CC/DRIP));const Ac=130+ (t<.5?t/.5*770:770+(t-.5)/.5*200);return{Z:40,A:Math.round(118+t*170),Ac:Math.round(Ac),s:'Zr'}}
function mu(rho,T=1e8){if(rho>CC||rho<1e5)return 0;const q=ion(Math.min(rho,PASTA)),nr=rho/(q.Ac*1.66e-24),ai=(3/(4*Math.PI*nr))**(1/3),e2=2.307e-19,U=q.Z*q.Z*e2/ai,Ga=U/(1.38e-16*T);if(Ga<175)return 0;return Math.max(0,.1106-28.7/Ga**1.3)*nr*U}
return{G,c,Ms,lP,rhoOf,tov,star,ion,mu,DRIP,PASTA,CC,n0,nucl}})();
