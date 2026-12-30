
(function(root){
"use strict";
const TAU=2*Math.PI,clip=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),range=n=>Array.from({length:n},(_,i)=>i),mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,sd=a=>Math.sqrt(mean(a.map(x=>(x-mean(a))**2)));
function rng(seed=1){let x=seed>>>0;return ()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
const normal=r=>Math.sqrt(-2*Math.log(Math.max(1e-12,r())))*Math.cos(TAU*r());
const gauss=(x,m,s)=>Math.exp(-.5*((x-m)/s)**2);
function poisson(l,r){let p=1,k=0,L=Math.exp(-l);do{k++;p*=r()}while(p>L);return k-1}
function corr(a,b){const x=mean(a),y=mean(b),s1=Math.sqrt(a.reduce((m,v)=>m+(v-x)**2,0)),s2=Math.sqrt(b.reduce((m,v)=>m+(v-y)**2,0));return s1*s2>1e-12?a.reduce((m,v,i)=>m+(v-x)*(b[i]-y),0)/(s1*s2):0}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function normalize(xs){let s=xs.reduce((a,b)=>a+b,0);return s?xs.map(x=>x/s):xs.map(()=>1/xs.length)}
function pick(p,r){let t=r();for(let i=0;i<p.length;i++){t-=p[i];if(t<=0)return i}return p.length-1}
function replay(p,seed){
 const rand=rng(seed),N=40,B=36,dt=.01,duration=p.state==="run"?2.4:2.4/p.compress,T=Math.max(8,Math.round(duration/dt)),step=duration/T,centers=range(N).map(i=>i/(N-1)),bins=range(B).map(j=>j/(B-1)),maps=centers.map(c=>bins.map(x=>.5+17*gauss(x,c,p.width/100))),pos=range(T).map(i=>i/(T-1));
 if(p.state==="reverse")pos.reverse();if(p.state==="shuffle")pos.splice(0,pos.length,...shuffle(pos,rand));
 let spike=[],post=[],dec=[],count=0; // individual spike times generated with Poisson counts; decoder assumes true tuning curves, independent Poisson, flat prior
 const gain=p.state==="run"?1:4,rate=(x,c)=>.5+17*gauss(x,c,p.width/100);
 for(let t=0;t<T;t++){let counts=centers.map((c,i)=>{let lam=(rate(pos[t],c)*gain+p.noise)*step,k=poisson(lam,rand);count+=k;for(let a=0;a<k;a++)spike.push([i,(t+rand())/T]);return k});
 let ll=bins.map((x,j)=>counts.reduce((s,k,i)=>{let lam=(maps[i][j]*gain+p.noise)*step;return s+k*Math.log(Math.max(lam,1e-12))-lam},0));const mx=Math.max(...ll);let pp=normalize(ll.map(v=>Math.exp(v-mx)));post.push(pp);dec.push(pp.reduce((s,v,i)=>s+v*bins[i],0));}
 const score=corr(range(T),dec),mae=mean(dec.map((v,i)=>Math.abs(v-pos[i]))),shuf=range(120).map(()=>Math.abs(corr(range(T),shuffle(dec,rand)))),pv=(1+shuf.filter(v=>v>=Math.abs(score)).length)/(1+shuf.length);
 return {N,B,T,spike,post,dec,pos,centers,duration,count,score,mae,pv,maps,metrics:[["Sequence correlation r",score.toFixed(2)],["Decode error", (mae*100).toFixed(1)+" cm"],["Synthetic spikes",count],["Duration",(duration*1000).toFixed(0)+" ms"],["Shuffle p (illustrative)",pv.toFixed(3)]]};
}
function theta(p,seed){
 const rand=rng(seed),N=20,T=420,duration=2.4,spikes=[],phase=[],pos=range(T).map(i=>i/(T-1));
 for(let t=0;t<T;t++)for(let i=0;i<N;i++){let f=i/(N-1),d=pos[t]-f;let pref=TAU*(.65-p.precession*clip((d+p.width/100)/(2*p.width/100)));let osc=TAU*p.hz*t*duration/T;let rr=20*gauss(pos[t],f,p.width/100)*(.18+.82*(1+Math.cos(osc-pref))/2);if(rand()<rr*duration/T){spikes.push([i,t/T]);phase.push([d,((osc%TAU)+TAU)%TAU,i])}}
 const lambda=p.hz>0?p.speed/p.hz:0;return {spikes,phase,N,T,duration,metrics:[["Theta frequency",p.hz+" Hz"],["Cycle duration",(1000/p.hz).toFixed(0)+" ms"],["Ideal wave wavelength",lambda.toFixed(1)+" mm"],["Phase span over 10 mm",((360*10/lambda)).toFixed(0)+"°"],["Place-field spikes",spikes.length]]}
}
function birth(p,seed){
 const rand=rng(seed),N=36,T=160,cohort=range(N).map(i=>Math.floor((i%18)/6)),centers=range(N).map(()=>rand()),latent=range(T).map(()=>range(3).map(()=>normal(rand))),pos=range(T).map(i=>(i%40)/39),noise=range(N).map(()=>range(T).map(()=>normal(rand))),pv=range(T).map(()=>normal(rand));
 const sample=(learn,region)=>range(18).map(i=>range(T).map(t=>{let j=region*18+i,group=cohort[j],reward=gauss(pos[t],.23,.11)+gauss(pos[t],.78,.11),shared=p.bias*latent[t][group],place=gauss(pos[t],centers[j],.14),rewardShared=learn&&region===1?p.learn*reward*(latent[t][group]+.2*pv[t]):0;return .6*place+shared+rewardShared+(.85+.15*p.inhib)*noise[j][t]-.2*p.inhib*pv[t]}));
 const matrices=[],metrics=[];for(let region=0;region<2;region++){for(let learning=0;learning<2;learning++){const data=sample(learning,region),C=data.map((v,i)=>data.map((w,j)=>corr(v,w))),s=[],d=[];for(let i=0;i<18;i++)for(let j=i+1;j<18;j++){(cohort[i]===cohort[j]?s:d).push(C[i][j])} matrices.push({C,data,s:mean(s),d:mean(d),label:(region?"CA1":"CA3")+" · "+(learning?"after learning":"before learning")});}}
 const d1=matrices[3].s-matrices[3].d,d0=matrices[2].s-matrices[2].d;
 const cross=matrices[1].data.map(a=>matrices[3].data.map(b=>corr(a,b))),cs=[],cd=[];for(let i=0;i<18;i++)for(let j=0;j<18;j++){(cohort[i]===cohort[j]?cs:cd).push(cross[i][j])}const crossDelta=mean(cs)-mean(cd);return {matrices,cohort,centers,pos,cross,crossDelta,metrics:[["CA3 same-group Δr",(matrices[1].s-matrices[1].d).toFixed(2)],["CA1 pre Δr",d0.toFixed(2)],["CA1 post Δr",d1.toFixed(2)],["CA1 change",(d1-d0).toFixed(2)],["CA3–CA1 cohort Δr",crossDelta.toFixed(2)],["Synthetic samples",T]]}
}
function tagging(p,seed){
 const r=rng(seed),N=12,weights=range(N).map(i=>i===p.target?1+p.salience:1),probs=normalize(weights),awake=Array(N).fill(0),sleep=Array(N).fill(0);
 for(let t=0;t<p.events;t++)awake[pick(probs,r)]++;
 const sw=normalize(awake.map(n=>1+p.tag*n));const list=[];
 for(let t=0;t<100;t++){let j=pick(sw,r);sleep[j]++;list.push(j)}
 const frac=sleep[p.target]/100,baseline=1/N;
 return {N,awake,sleep,list,metrics:[["Awake tags",p.events],["Sleep replay target",(frac*100).toFixed(0)+"%"],["Uniform chance",(baseline*100).toFixed(1)+"%"],["Awake–sleep correlation",corr(awake,sleep).toFixed(2)],["Target trial",p.target+1]]}
}
function attractor(p,seed){
 const r=rng(seed),N=64,patterns=range(3).map(k=>range(N).map(i=>{let x=i%8,y=i>>3;return k===0?(Math.abs(x-3.5)<1.2||Math.abs(y-3.5)<1.2?1:-1):k===1?(x===y||x+y===7?1:-1):((x===0||x===7||y===0||y===7)?1:-1)})),target=patterns[p.pattern],cue=target.map(v=>r()<p.damage/100?-v:v),W=range(N).map(i=>range(N).map(j=>i===j?0:patterns.reduce((s,a)=>s+a[i]*a[j],0)/N)),state=cue.slice(),frames=[state.slice()];
 const energy=s=>-.5*s.reduce((a,v,i)=>a+v*W[i].reduce((b,w,j)=>b+w*s[j],0),0),E=[energy(state)];
 for(let t=0;t<10;t++){for(const i of shuffle(range(N),r)){let field=W[i].reduce((a,w,j)=>a+w*state[j],0);if(field)state[i]=Math.sign(field)}frames.push(state.slice());E.push(energy(state))}
 const agree=a=>mean(a.map((v,i)=>v===target[i]?1:0));
 return {N,target,cue,frames,E,metrics:[["Cue match",(100*agree(cue)).toFixed(1)+"%"],["Recall match",(100*agree(state)).toFixed(1)+"%"],["Energy change",(E.at(-1)-E[0]).toFixed(2)],["Stored patterns",3]]}
}
function grid(p,seed){
 const r=rng(seed),T=180,path=range(T).map(i=>{let a=i/(T-1);return [.5+.36*Math.cos(TAU*a*1.3),.5+.36*Math.sin(TAU*a*2.1)]}),angle=p.rotation*Math.PI/180,k=TAU*p.spacing,field=(x,y)=>{const d=range(3).map(i=>Math.cos(k*(x*Math.cos(angle+i*TAU/3)+y*Math.sin(angle+i*TAU/3))));return Math.max(0,mean(d))},phase=path.map(([x,y])=>[((k*(x*Math.cos(angle)+y*Math.sin(angle)))%TAU+TAU)%TAU,((k*(x*Math.cos(angle+TAU/3)+y*Math.sin(angle+TAU/3)))%TAU+TAU)%TAU]),spikes=path.map(([x,y],i)=>r()<field(x,y)*.65?i:-1).filter(i=>i>=0);
 return {path,phase,spikes,field,metrics:[["Spatial cycles (parameter)",p.spacing.toFixed(1)],["Grid orientation",p.rotation+"°"],["Periodic phase coordinates",2],["Synthetic events",spikes.length]]}
}
function manifold(p,seed){
 const r=rng(seed),T=300,N=24,path=range(T).map(i=>{let t=TAU*i/(T-1)*1.8;return [Math.sin(t),Math.sin(t)*Math.cos(t)]}),W=range(N).map(()=>[normal(r),normal(r)]),X=path.map(([x,y])=>W.map(([a,b])=>Math.tanh(a*x+b*y)+p.noise*normal(r))),mu=range(N).map(i=>mean(X.map(x=>x[i]))),Y=X.map(x=>x.map((v,i)=>v-mu[i])),C=range(N).map(i=>range(N).map(j=>mean(Y.map(x=>x[i]*x[j]))));
 function dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0)}
 function mul(M,x){return M.map(row=>dot(row,x))}
 function vnorm(x){let n=Math.sqrt(dot(x,x))||1;return x.map(v=>v/n)}
 function power(M){let v=vnorm(range(N).map(()=>normal(r)));for(let t=0;t<40;t++)v=vnorm(mul(M,v));return [v,dot(v,mul(M,v))]}
 let [v1,l1]=power(C),D=C.map((row,i)=>row.map((v,j)=>v-l1*v1[i]*v1[j])),[v2,l2]=power(D),proj=Y.map(row=>[dot(row,v1),dot(row,v2)]),total=C.reduce((s,row,i)=>s+row[i],0);
 return {path,proj,X,metrics:[["Population dimensions",N],["PC1 variance",(100*l1/total).toFixed(1)+"%"],["PC2 variance",(100*l2/total).toFixed(1)+"%"],["2D captured",(100*(l1+l2)/total).toFixed(1)+"%"],["Synthetic samples",T]]}
}
function lif(p,seed){
 const r=rng(seed),dt=.2,T=2000,tau=p.tau,g=Array(T).fill(0),vol=[],spikes=[],I=[];
 for(let t=0;t<T;t++){let time=t*dt,a=gauss(time,80,23)+gauss(time,200,28)+gauss(time,310,25);I.push(p.current*a+(.2*normal(r)));g[t]=Math.max(0,a*p.current*.9)}
 let V=-65,refr=0;for(let t=0;t<T;t++){if(refr>0){refr-=dt;V=-65}else{V+=dt/tau*(-65-V+I[t]*17);if(V>=-50){spikes.push(t);V=-65;refr=2;}}vol.push(V)}
 const dend=range(T).map(t=>{let a=g[t]*Math.sin(t/66)**2,b=g[t]*Math.sin(t/82+1)**2;return [a,b,p.nonlin?Math.max(0,a*a-1)+Math.max(0,b*b-1):a+b]});
 return {vol,I,spikes,dend,dt,T,metrics:[["Leak time constant",tau+" ms"],["Spike count",spikes.length],["Mean firing rate",(spikes.length/(T*dt/1000)).toFixed(1)+" Hz"],["Threshold","−50 mV"],["Dendritic rule",p.nonlin?"supralinear":"linear"]]}
}
function branching(p,seed){
 const r=rng(seed),T=400,N=400,series=[4],sizes=[];let size=0;
 for(let t=1;t<T;t++){let last=series[t-1],a=Math.min(N,poisson(Math.min(300,p.branch*last+p.drive),r));series.push(a);if(a>0)size+=a;else if(size){sizes.push(size);size=0}}
 if(size)sizes.push(size);const prev=series.slice(0,-1),next=series.slice(1),beta=prev.reduce((s,v,i)=>s+v*next[i],0)/Math.max(1,prev.reduce((s,v)=>s+v*v,0));
 return {series,sizes,metrics:[["Branching parameter",p.branch.toFixed(2)],["Median activity",series.slice().sort((a,b)=>a-b)[T>>1]],["Detected avalanches",sizes.length],["Naive successor ratio",beta.toFixed(2)],["Finite population cap",N]]}
}
function wavelet(p,seed){
 const r=rng(seed),N=420,fs=250,t=range(N).map(x=>x/fs),signal=t.map(x=>Math.sin(TAU*p.hz*x)+p.burst*gauss(x,.85,.1)*Math.sin(TAU*38*x)+.25*normal(r)),freqs=range(30).map(i=>3+2*i),heat=freqs.map(f=>range(N).map(i=>{let s=p.cycles/(TAU*f),w=Math.ceil(s*fs*3),re=0,im=0,norm=0;for(let k=Math.max(0,i-w);k<=Math.min(N-1,i+w);k++){let x=(k-i)/fs,a=Math.exp(-.5*(x/s)**2);re+=signal[k]*a*Math.cos(TAU*f*x);im+=signal[k]*a*Math.sin(TAU*f*x);norm+=a*a}return (re*re+im*im)/Math.max(.001,norm)}));let peak=Math.max(...heat.flat());
 return {signal,heat,freqs,peak,metrics:[["Base frequency",p.hz+" Hz"],["Burst frequency","38 Hz"],["Wavelet cycles",p.cycles],["Width at base f",(p.cycles/(TAU*p.hz)*1000).toFixed(0)+" ms σ"],["Sample rate",fs+" Hz"]]}
}
function searchRL(p,seed){
 const r=rng(seed),N=8,K=N*N,goal=63,start=0,walls=new Set([10,18,26,34,42,37,38,39,46]),Q=range(K).map(()=>Array(4).fill(0)),moves=[[-1,0],[1,0],[0,-1],[0,1]],next=(s,a)=>{let x=s%N,y=s>>3,[dx,dy]=moves[a],xx=x+dx,yy=y+dy,j=yy*N+xx;return xx<0||xx>=N||yy<0||yy>=N||walls.has(j)?s:j},best=s=>Q[s].indexOf(Math.max(...Q[s])),scores=[];
 const update=(s,a,n,reward)=>{Q[s][a]+=.25*(reward+(n===goal?0:p.gamma*Math.max(...Q[n]))-Q[s][a])};
 const memory=[];for(let ep=0;ep<p.episodes;ep++){let s=start,t=0;while(s!==goal&&t++<100){let a=r()<p.epsilon?Math.floor(r()*4):best(s),n=next(s,a),rw=n===goal?1:-.025;update(s,a,n,rw);memory.push([s,a,n,rw]);s=n;for(let z=0;z<p.replays;z++){const [s,a,n,rw]=memory[Math.floor(r()*memory.length)];update(s,a,n,rw)}}scores.push(s===goal?t:100)}
 let s=start,path=[s];for(let k=0;k<70&&s!==goal;k++){s=next(s,best(s));path.push(s);if(path.slice(0,-1).includes(s))break}
 return {N,goal,walls:[...walls],path,scores,Q,metrics:[["Training episodes",p.episodes],["Replay updates / step",p.replays],["Greedy route",s===goal?path.length-1+" steps":"not solved"],["Mean last 10 episodes",mean(scores.slice(-10)).toFixed(1)+" steps"],["Experience samples",memory.length]]}
}
function diffusion(p,seed){
 const r=rng(seed),N=120,T=101,base=range(N).map(i=>i<N/2?-1.6+.35*normal(r):1.6+.35*normal(r)),noise=range(N).map(()=>normal(r)),frames=range(T).map(t=>{let a=Math.exp(-p.beta*t/100);return base.map((x,i)=>Math.sqrt(a)*x+Math.sqrt(1-a)*noise[i])});
 return {frames,base,metrics:[["Initial modes",2],["Terminal α",Math.exp(-p.beta).toFixed(3)],["Terminal mean",mean(frames.at(-1)).toFixed(2)],["Particles",N],["Interpretation","forward noising only"]]}
}
function bayes(p,seed){const r=rng(seed),prior=p.prior,hit=p.hit,falseRate=p.falseRate,T=30,truth=r()<prior,obs=[],post=[prior];let v=prior;for(let i=0;i<T;i++){let ev=r()<(truth?hit:falseRate);obs.push(ev);let a=ev?hit:1-hit,b=ev?falseRate:1-falseRate;v=v*a/(v*a+(1-v)*b);post.push(v)}return {obs,post,truth,metrics:[["Prior",prior.toFixed(2)],["True simulated state",truth?"A":"B"],["Final posterior",post.at(-1).toFixed(3)],["Observations",T]]}}
function recurrent(p,seed){
 const r=rng(seed),N=40,T=200,dt=.05,frames=[],rate=Array(N).fill(0),adapt=Array(N).fill(0);const W=range(N).map(i=>range(N).map(j=>i===j?0:.9*gauss(i-j,p.direction,1.8)+p.sym*.35*gauss(i-j,0,2.4)));
 for(let t=0;t<T;t++){let avg=mean(rate);let old=rate.slice();for(let i=0;i<N;i++){let u=W[i].reduce((s,w,j)=>s+w*old[j],0)-p.inhib*avg*5-adapt[i]+(t<18?1.8*gauss(i,p.direction>0?2:N-3,1.6):0)+.015*normal(r);rate[i]=clip(old[i]+dt*(-old[i]+1/(1+Math.exp(-6*(u-.75)))),0,1);adapt[i]+=dt*(.3*old[i]-adapt[i])*.4}frames.push(rate.slice())}
 const peak=frames.map(a=>a.indexOf(Math.max(...a))),amp=frames.map(a=>Math.max(...a));return {frames,N,peak,amp,metrics:[["Direction (weight offset)",p.direction>0?"forward":"reverse"],["Peak activity",Math.max(...amp).toFixed(2)],["Population units",N],["Peak-index displacement",peak.at(-1)-peak[10]],["Model","rate/adaptation; not LFP"]]}
}

function place(p,seed){
 const r=rng(seed),N=12,T=360,fields=range(N).map(()=>[r(),r()]),fresh=range(N).map(()=>[r(),r()]),centers=fields.map(([x,y],i)=>[(1-p.remap)*x+p.remap*fresh[i][0],(1-p.remap)*y+p.remap*fresh[i][1]]),path=range(T).map(i=>{let a=i/(T-1);return [.5+.43*Math.sin(TAU*a*2.7),.5+.43*Math.cos(TAU*a*1.9)]}),rate=(x,y,i)=>.2+18*Math.exp(-((x-centers[i][0])**2+(y-centers[i][1])**2)/(2*(p.width/100)**2)),spikes=path.flatMap(([x,y],t)=>range(N).filter(i=>r()<rate(x,y,i)*.038).map(i=>[i,t]));
 const displacement=mean(centers.map(([x,y],i)=>Math.hypot(x-fields[i][0],y-fields[i][1])));
 return {N,T,fields,centers,path,spikes,rate,metrics:[["Place cells",N],["Context shift",(p.remap*100).toFixed(0)+"%"],["Mean field center shift",(displacement*100).toFixed(1)+" cm"],["Simulated spikes",spikes.length]]}
}

function plastic(p,seed){
 const r=rng(seed),N=24,dts=range(N).map(i=>-55+i*110/(N-1)),W=Array(N).fill(.5),frames=[W.slice()],curve=dts.map(t=>p.rule==="symmetric"?p.eta*Math.exp(-Math.abs(t)/p.tau):p.eta*(t>=0?Math.exp(-t/p.tau):-1.1*Math.exp(t/p.tau)));
 for(let k=0;k<30;k++){for(let i=0;i<N;i++)W[i]=clip(W[i]+curve[i]+.006*normal(r));frames.push(W.slice())}
 return {dts,curve,frames,metrics:[["Plasticity rule",p.rule],["Learning rate",p.eta.toFixed(3)],["Window constant",p.tau+" ms"],["Final weight range",Math.min(...W).toFixed(2)+"–"+Math.max(...W).toFixed(2)]]}
}
function modular(p,seed){
 let r=rng(seed),N=30,group=range(N).map(i=>Math.floor(i/10)),W=range(N).map(i=>range(N).map(j=>i===j?0:r()<(group[i]===group[j]?p.within:p.between)?1:0));let rates=Array(N).fill(0),frames=[],reach=new Set();for(let t=0;t<110;t++){let old=rates.slice();rates=old.map((v,i)=>clip(.87*v+.3*W[i].reduce((s,w,j)=>s+w*old[j],0)/Math.max(1,W[i].reduce((a,b)=>a+b,0))+(t<10&&i===p.source*10?1:0)));rates.forEach((v,i)=>{if(v>.12)reach.add(i)});frames.push(rates.slice())}
 let degree=W.flat().filter(Boolean).length,within=W.reduce((s,row,i)=>s+row.reduce((a,v,j)=>a+(group[i]===group[j]?v:0),0),0);
 return {N,W,group,frames,metrics:[["Within-module edge fraction",(100*within/Math.max(1,degree)).toFixed(0)+"%"],["Nodes reached",reach.size+" / "+N],["Edges",degree],["Module count",3]]}
}
function fit(p,seed){
 const r=rng(seed),n=16,train=range(n).map(i=>{let x=-1+2*i/(n-1);return [x,Math.sin(3*x)+.28*normal(r)]}),degree=p.degree,dim=degree+1,features=x=>range(dim).map(k=>x**k),A=range(dim).map(i=>range(dim).map(j=>train.reduce((s,[x,y])=>s+features(x)[i]*features(x)[j],0)+(i===j?p.ridge:0))),B=range(dim).map(i=>train.reduce((s,[x,y])=>s+y*features(x)[i],0));
 for(let i=0;i<dim;i++){let pivot=i;for(let j=i+1;j<dim;j++)if(Math.abs(A[j][i])>Math.abs(A[pivot][i]))pivot=j;[A[pivot],A[i]]=[A[i],A[pivot]];[B[pivot],B[i]]=[B[i],B[pivot]];let z=A[i][i];for(let k=i;k<dim;k++)A[i][k]/=z;B[i]/=z;for(let j=0;j<dim;j++)if(j!==i){let a=A[j][i];for(let k=i;k<dim;k++)A[j][k]-=a*A[i][k];B[j]-=a*B[i]}}
 let f=x=>features(x).reduce((s,v,i)=>s+v*B[i],0),test=range(140).map(i=>[-1+2*i/139,0]),truth=test.map(([x])=>Math.sin(3*x)),pred=test.map(([x])=>f(x)),trainRMSE=Math.sqrt(mean(train.map(([x,y])=>(f(x)-y)**2))),testRMSE=Math.sqrt(mean(truth.map((y,i)=>(pred[i]-y)**2)));
 return {train,pred,truth,testRMSE,metrics:[["Polynomial degree",degree],["Ridge penalty",p.ridge.toFixed(3)],["Train RMSE",trainRMSE.toFixed(3)],["Noiseless test RMSE",testRMSE.toFixed(3)]]}
}
function spaced(p,seed){
 let r=rng(seed),T=240,N=8,str=range(N).map(()=>.1),frames=[],sessions=Array(T).fill(-1),tests=[];for(let t=0;t<T;t++){str=str.map(x=>x*Math.exp(-p.decay/120));if(t%p.interval===0){let i=p.strategy==="interleave"?(t/p.interval|0)%N:Math.min(N-1,Math.floor((t/p.interval|0)/3));sessions[t]=i;str[i]+=p.gain*(1-str[i]);}frames.push(str.slice())}
 return {N,T,frames,sessions,metrics:[["Study schedule",p.strategy],["Study events",sessions.filter(x=>x>=0).length],["Final mean retention proxy",mean(str).toFixed(2)],["Weakest item",Math.min(...str).toFixed(2)]]}
}
function clock(p,seed){
 const N=480,dt=.1,a=range(N).map(i=>Math.sin(TAU*i*dt/24)),b=range(N).map(i=>Math.sin(TAU*(i*dt-p.shift)/p.period)),diff=range(N).map(i=>a[i]-b[i]);return {a,b,diff,metrics:[["Reference period","24 h"],["Oscillator period",p.period+" h"],["Initial phase shift",p.shift+" h"],["Mean absolute signal gap",mean(diff.map(Math.abs)).toFixed(2)]]}
}
root.HippoEngine={plastic,modular,fit,spaced,clock,place,replay,theta,birth,tagging,attractor,grid,manifold,lif,branching,wavelet,searchRL,diffusion,bayes,recurrent,mean,corr,clip,range,gauss};
})(typeof window==="undefined"?globalThis:window);