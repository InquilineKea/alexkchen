
(function(root){
"use strict";
const P=Math.PI;
const finite=(n)=>Number.isFinite(n);
function geometryMetrics(A,V){if(!finite(A)||!finite(V)||A<=0||V<=0)throw new Error("Positive surface area and volume required");const rootM=A**1.5/(4*P*V);return {area:A,volume:V,sv:A/V,mci:rootM*rootM,rootM,psi:P**(1/3)*(6*V)**(2/3)/A,sphereNorm:A**3/(36*P*V**2)};}
function analytic(p,scale=1){const r=p.r*scale,L=p.L*scale,R=p.R*scale;if(p.kind==="sphere")return geometryMetrics(4*P*r*r,4*P*r**3/3);
if(p.kind==="capsule")return geometryMetrics(2*P*r*L+4*P*r*r,P*r*r*L+4*P*r**3/3);
if(p.kind==="torus")return geometryMetrics(4*P*P*R*r,2*P*P*R*r*r);
return null}
function scenario(k,el,rad){const r=(k==="sphere"?.43:k==="ring"?.17:k==="fragments"?.29:.24)*rad,L=1.25*el,R=.62*el;
if(k==="sphere")return {kind:"sphere",r,L:0,R:0,segments:[[[0,0,0],[0,0,0]]]};
if(k==="rod")return {kind:"capsule",r,L,R:0,segments:[[[-L/2,0,0],[L/2,0,0]]]};
if(k==="ring")return {kind:"torus",r,L:0,R:Math.max(R,r*1.15),segments:[]};
if(k==="fragments")return {kind:"fragments",r,L:0,R:0,segments:[[-.84,-.02,.03],[.04,.42,.12],[.79,-.21,-.10]].map(p=>{const c=p.map(x=>x*el*rad);return[c,c]})};
return {kind:"branch",r,L,R:0,segments:[[[0,0,0],[-L*.8,0,0]],[[0,0,0],[L*.73,L*.46,.16*el]],[[0,0,0],[L*.63,-L*.56,-.33*el]],[[L*.28,L*.18,.06*el],[L*.22,L*.56,-.48*el]]]};
}
function inside(p,x,y,z){if(p.kind==="torus")return (Math.hypot(x,y)-p.R)**2+z*z<=p.r*p.r;
for(const [a,b] of p.segments){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],wx=x-a[0],wy=y-a[1],wz=z-a[2],d=dx*dx+dy*dy+dz*dz,t=d?Math.max(0,Math.min(1,(wx*dx+wy*dy+wz*dz)/d)):0;if((wx-t*dx)**2+(wy-t*dy)**2+(wz-t*dz)**2<=p.r*p.r)return true}return false}
function voxelize(p,n){const ex=p.kind==="torus"?p.R+p.r:Math.max(...p.segments.flat(1).flatMap(a=>a.map(Math.abs)))+p.r;const width=2*(ex+.15),h=width/n,tot=n*n*n,a=new Uint8Array(tot),surf=[],perm=new Int32Array(tot),q=new Int32Array(tot),parts=[];
const idx=(x,y,z)=>x+n*y+n*n*z;
for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(inside(p,(x+.5)*h-width/2,(y+.5)*h-width/2,(z+.5)*h-width/2))a[idx(x,y,z)]=1;
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
let vox=0,faces=0,component=0;
for(let i=0;i<tot;i++)if(a[i]&&!perm[i]){
component++;let head=0,tail=1,cv=0,cf=0;q[0]=i;perm[i]=component;
while(head<tail){const ii=q[head++],z=Math.floor(ii/(n*n)),y=Math.floor(ii/n)%n,x=ii%n;cv++;let mask=0;
for(let d=0;d<6;d++){const [dx,dy,dz]=dirs[d],X=x+dx,Y=y+dy,Z=z+dz;if(X<0||Y<0||Z<0||X>=n||Y>=n||Z>=n||!a[idx(X,Y,Z)]){cf++;mask|=1<<d;continue}const j=idx(X,Y,Z);if(!perm[j]){perm[j]=component;q[tail++]=j}}
if(mask)surf.push({x:(x+.5)*h-width/2,y:(y+.5)*h-width/2,z:(z+.5)*h-width/2,mask,c:component-1});
}parts.push({vox:cv,faces:cf,A:cf*h*h,V:cv*h*h*h});vox+=cv;faces+=cf;}
return {n,h,width,surf,parts,A:faces*h*h,V:vox*h*h*h};}
function graphStats(n,edges){const adj=Array.from({length:n},()=>[]),keys=new Set();for(const e of edges){let [a,b]=e;if(a<0||b<0||a>=n||b>=n||a===b)throw new Error("Invalid edge");let k=[a,b].sort((x,y)=>x-y).join(",");if(keys.has(k))continue;keys.add(k);adj[a].push(b);adj[b].push(a)}
const visited=new Set(),groups=[];for(let i=0;i<n;i++)if(!visited.has(i)){const g=[],q=[i];visited.add(i);while(q.length){const j=q.pop();g.push(j);for(const k of adj[j])if(!visited.has(k)){visited.add(k);q.push(k)}}groups.push(g)}
const degree=adj.map(x=>x.length),E=keys.size,C=groups.length;return {n,E,C,cycle:E-n+C,degree,groups,largest:Math.max(0,...groups.map(x=>x.length)),branches:degree.filter(x=>x>=3).length,endpoints:degree.filter(x=>x===1).length,mean:2*E/n};}
function cristaMetrics(n,r,t,R,L){const max=Math.floor(L/t);if(n>max||r>R)throw new Error("Invalid geometry");const V=P*R*R*L+4*P*R**3/3,A=2*n*P*r*r,vol=n*P*r*r*t;return{V,A,density:A/V,fraction:vol/V,spacing:n?L/n:0};}
function popMetrics(extent,spread,mix,n=64){let values=[],A=0,V=0;for(let i=0;i<n;i++){let u=(i+.5)/n,which=i<Math.round(n*mix),r=(.18+.28*((i*37%n)+.5)/n)*(1+spread*(u-.5)),L=which?extent*(.55+.95*((i*19%n)+.5)/n):0;const p={kind:which?"capsule":"sphere",r,L,R:0},v=analytic(p);values.push({...v,kind:which?"rod":"sphere",r,L});A+=v.area;V+=v.volume;}
let m=values.map(x=>x.mci).sort((a,b)=>a-b),mean=m.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(m.reduce((a,b)=>a+(b-mean)**2,0)/n);return{values,mean,median:(m[n/2-1]+m[n/2])/2,cv:sd/mean,aggregate:geometryMetrics(A,V).mci};}
root.MitoComplexity={geometryMetrics,analytic,scenario,voxelize,graphStats,cristaMetrics,popMetrics};
})(typeof window==="undefined"?globalThis:window);
