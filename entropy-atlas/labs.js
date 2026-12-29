const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)),sum=a=>a.reduce((x,y)=>x+y,0);
const ent=a=>sum(a.map(p=>p>0?-p*Math.log2(p):0)),bin=p=>ent([p,1-p]),fmt=(n,d=2)=>(Math.abs(n)<.00000001?0:n).toFixed(d);
const labs=[
 ['Guess the next bit','Change the bias of a coin and the predictions of an observer.',-1,[H,'Cross-entropy','KL divergence','Perplexity','Surprisal','Conditional entropy','Maximum entropy'],[['Source probability',0,1,.01,.3],['Forecast probability',.01,.99,.01,.65]],'Prediction cost','H(P,Q) = H(P) + Dₖₗ(P ‖ Q)','An ideal observer knows the true bias. A mismatched observer spends extra bits. Make the forecast match the source and watch the penalty vanish.',0],
 ['Surprise or structure?','Give two observers the same stream but different amounts of memory.',1,['Epiplexity','Surplexity','Time-bounded entropy','Entropy rate','Active information storage','Kolmogorov complexity','Dark matter of learning'],[['Flip probability',0,.5,.01,.06],['Symbols seen',16,512,16,256]],'Prediction loss over time','ℓₜ = −log₂ P(xₜ | history)','A repeating 0011 motif has balanced symbol counts. One observer tracks only the counts. The other knows the period and learns one probability per phase. Both start with one virtual zero and one virtual one in each bin. Flip noise is independent with a fixed seed. This is a prediction example, not an estimator of epiplexity.',1],
 ['When pairs miss the pattern','Contrast an XOR gate with two redundant copies of the same bit.',3,['Mutual information','PID','PED','O-information','Hypergraph','Interaction diversity'],[['Output flip probability',0,.5,.01,0]],'Information about the output','I(X,Y ; Z) = H(Z) − H(Z | X,Y)','For XOR, the inputs are independent fair bits. Each input alone tells you nothing about the output. In the copy case X and Y are identical fair bits. Only the output Z is randomly flipped. All values are exact. The signed quantity is three-variable O-information.',2,['XOR','Copies']],
 ['Stable, yet amplified','Hold both eigenvalues fixed while changing the coupling between modes.',2,['Non-normality','Transient propagator','Resolvent','Pseudospectrum','Susceptibility','Response kernel','Resonance','Koopman operator','Spectral diversity','Controllability'],[['Coupling k',0,16,.1,8]],'Response to a unit impulse','x₁(t) = k(e⁻ᵗ − e⁻²ᵗ)   ·   x₂(t) = e⁻²ᵗ','The triangular system has rows (−1, k) and (0, −2). Start at (0, 1). Its eigenvalues stay at −1 and −2. The plotted norm can grow before it decays. The peak is sampled for this input, rather than optimized over all inputs.',3],
 ['Who gets a turn?','Keep each snapshot equally concentrated and change who leads.',6,['Rotating hubs','Hill diversity','Temporal turnover','Protected latent diversity','Agent swarm','Response diversity','Requisite variety','Functional redundancy','Participation ratio'],[['Leader share',.25,1,.01,.85],['Windows per leader',1,12,1,3]],'Share of control by time window','Dα = 2<sup>mean H(pₜ)</sup> &nbsp; Dγ = 2<sup>H(mean pₜ)</sup> <br> Dβ = Dγ / Dα','One of four hubs gets the designated share, the other three split the rest. Compare the effective number of hubs per window (α), across all 12 windows (γ), and their ratio (β). This applies diversity partitioning to control shares. A changing leader does not by itself establish resilience.',4,['Rotating','Fixed']],
 ['Paths between distributions','Adjust regularization and see which mass transfers become likely.',5,['Optimal transport','Schrödinger bridge','Sinkhorn scaling','KL divergence','Wasserstein distance','Fisher–Rao geometry'],[['Regularization ε',.02,.9,.01,.12],['Target mass on right',.1,.8,.01,.6]],'Mass transported between three sites','min ⟨C, π⟩ − ε H(π)','Squared distance sets the cost at sites 0, ½ and 1. Alternating row and column scaling fits the marginals. Higher ε rewards more diffuse plans. This is a static coupling with entropy in nats. To infer continuous paths you also need a reference process.',5],
 ['A hole appears','Grow a distance threshold around eight points and track a loop.',3,['Persistent homology','Cyclomaticity','Graph Laplacian','Hodge decomposition','Cup product','Hypergraph Laplacian'],[['Distance threshold',0,2,.01,1.08]],'Vietoris–Rips complex','β₁ = edges − vertices + β₀ − rank ∂₂','Every clique spans a simplex. Lines show edges and shaded triangles show filled faces. The graph can have many independent cycles while the filled complex has no one-dimensional holes. Boundary ranks use arithmetic modulo two. Distances are chords on a unit circle.',null],
 ['The second shock','Expose a hidden reserve by applying a second pulse after apparent recovery.',7,['Internal states','Hysteresis','Dispositional memory','Resilience','Aging control','Microbiome resilience','Observability','Embodied learning','Repair machinery'],[['Time to second pulse',1,12,.1,6],['Reserve recovery time',.5,14,.1,8]],'Two responses with equal first shocks','extra loss = 0.5 exp(−Δt / τ)','Each pulse initially costs 0.35 units of function, with loss decaying as exp(−t). The second model also depletes an invisible reserve after the first pulse. Its remaining deficit increases the next loss. This synthetic example illustrates a prediction problem. It establishes no biological mechanism.',7]
];
let controls=[],choice=0;
const labFor=id=>labs.findIndex(a=>a[3].includes(id));
function svgFrame(body,w=590,h=304){return `<svg class="diagram" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${labs[state.lab][5]}">${body}</svg>`}
function svgText(x,y,s,anchor='middle',co='#a9b9cd',size=14){return `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${co}" font-family="Arial,sans-serif" font-size="${size}">${s}</text>`}
function svgLine(x,y,a,b,col='#2a3649',w=1,dash=''){return `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${col}" stroke-width="${w}" stroke-dasharray="${dash}"/>`}
function xyGraph(series,xend,ymax,xname,yname,markers=[]){
 let X=t=>54+510*t/xend,F=v=>250-211*v/ymax,b='';
 for(let i=0;i<=4;i++){
  let y=F(ymax*i/4);b+=svgLine(54,y,564,y)+svgText(43,y+5,+fmt(ymax*i/4,2),'end');
  let x=X(xend*i/4);b+=svgText(x,271,+fmt(xend*i/4))
 }
 b+=svgText(54,22,yname,'start')+svgText(308,298,xname);
 for(let m of markers)b+=svgLine(X(m),38,X(m),250,'#7b91ac',1.2,'4 5');
 for(let [pts,c] of series){
  b+=`<path d="${pts.map(([x,y],i)=>(i?'L':'M')+fmt(X(x))+','+fmt(F(y))).join(' ')}" stroke="${c}" stroke-width="2.8" stroke-linejoin="round" fill="none"/>`;
 }
 return svgFrame(b)
}
function rips(t){
 let pts=arr(8,i=>[170+119*cos(i*PI/4),152+119*sin(i*PI/4)]),edges=[],faces=[],bits=[],b='';
 for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)if(2*sin(PI*(j-i)/8)<=t+1e-9)edges.push([i,j]);
 const edge=(a,b)=>edges.findIndex(([i,j])=>a===i&&b===j);
 for(let [i,j] of edges)for(let k=j+1;k<8;k++){
  if(edge(i,k)<0||edge(j,k)<0)continue;
  let col=(1<<edge(i,j))|(1<<edge(i,k))|(1<<edge(j,k));faces.push([i,j,k]);
  while(col){let m=31-Math.clz32(col);if(!bits[m]){bits[m]=col;break}col^=bits[m]}
 }
 faces.forEach(f=>b+=`<polygon points="${f.map(i=>pts[i].join(',')).join(' ')}" fill="#f18dca" opacity="0.085"/>`);
 edges.forEach(([i,j])=>b+=svgLine(...pts[i],...pts[j],'#f18dca',1.7));
 pts.forEach(([x,y])=>b+=`<circle cx="${x}" cy="${y}" r="6" fill="#ffd8ee" stroke="#f18dca" stroke-width="2"/>`);
 let a=edges.length?1:8,cy=edges.length-8+a,holes=cy-bits.filter(Boolean).length;
 b+=svgText(360,84,'Loop lifetime','start','#f2f5ff',19)+svgLine(360,148,564,148,'#334459',5)+svgLine(360+204*sin(PI/8),148,360+204*sin(3*PI/8),148,'#f18dca',6)+svgLine(360+102*t,126,360+102*t,171,'#fff',2)+svgText(360,184,'0')+svgText(564,184,'2')+svgText(360,226,holes?'One open loop':a===8?'Separated points':'Loop filled','start','#ffc0df',16);
 return [svgFrame(b),[['Components',a],['Graph cycles',cy],['Holes (β₁)',holes]],[]]
}
function simulate(i,s,k){
 let [p,q]=s,light='#ffbb73',blue='#7ab6fc',violet='#baa3ff',lime='#b7e589',coral='#ff9b87',pink='#fa9bd5';
 if(i===0){
  let cost=(x)=>-p*Math.log2(x)-(1-p)*Math.log2(1-x),h=bin(p);
  let samples=arr(199,j=>[(j+1)/200,cost((j+1)/200)]);
  return [xyGraph([[samples,blue],[[[0,h],[1,h]],mint]],1,Math.ceil(max(...samples.map(x=>x[1]))),'Forecast probability','Bits per outcome',[q]),[['Entropy',fmt(h,3)],['Cross-entropy',fmt(cost(q),3)],['KL penalty',fmt(cost(q)-h,3)]],[[blue,'Prediction cost'],[mint,'Source entropy'],['#98a8bb','Forecast marker']]]
 }
 if(i===1){
  let r=rng(480),xs=arr(q,j=>Number(j%4>=2)^Number(r()<p));
  function learn(n){let bins=arr(n,()=>[1,1]),loss=0;
   return xs.map((x,j)=>{let b=bins[j%n];loss-=Math.log2(b[x]/sum(b));b[x]++;return [j+1,loss/(j+1)]})
  }
  let a=learn(1),b=learn(4);
  return [xyGraph([[a,blue],[b,light]],q,1.6,'Symbols seen','Cumulative bits per symbol'),[['Counts only',fmt(a.at(-1)[1],3)],['Phase aware',fmt(b.at(-1)[1],3)],['Noise floor',fmt(bin(p),3)]],[[blue,'Counts only'],[light,'Phase aware']]]
 }
 if(i===2){
  let joint=1-bin(p),single=k?joint:0;let b='';
  [single,single,joint].forEach((a,j)=>{
   let y=46+j*79,c=[blue,violet,pink][j];b+=svgText(23,y+5,['X alone','Y alone','X and Y'][j],'start','#d4e2ef',16)+svgLine(135,y,510,y,'#233044',23)+svgLine(135,y,135+375*a,y,c,23)+svgText(562,y+5,fmt(a),'end',c,16)
  });b+=svgText(135,266,'0 bits')+svgText(510,266,'1 bit')+svgLine(135,244,510,244);
  return [svgFrame(b),[['Single (bits)',fmt(single)],['Joint (bits)',fmt(joint)],['O-info (bits)',fmt(2*single-joint)]],[]]
 }
 if(i===3){
  let a=arr(601,j=>[j/100,exp(-2*j/100)]),b=a.map(([t,y])=>[t,Math.hypot(p*(exp(-t)-y),y)]),m=max(...b.map(x=>x[1]));
  return [xyGraph([[b,violet],[a,blue]],6,Math.ceil(m*1.1),'Time','State norm'),[['Peak gain',fmt(m)+'×'],['Peak time',fmt(b.find(x=>x[1]===m)[0])],['Eigenvalues','−1, −2']],[[violet,'Coupled'],[blue,'Uncoupled']]]
 }
 if(i===4){
  let cols=[lime,blue,light,violet],a=arr(12,j=>arr(4,u=>u===(k?0:Math.floor(j/q)%4)?p:(1-p)/3)),avg=arr(4,j=>sum(a.map(row=>row[j]))/12);
  let b='',alpha=2**ent(a[0]),gamma=2**ent(avg);
  a.forEach((row,j)=>{let y=244;row.forEach((v,u)=>{y-=200*v;b+=`<rect x="${34+j*44}" y="${y}" width="32" height="${v*200}" fill="${cols[u]}" rx="1"/>`});b+=svgText(50+44*j,271,j+1)});
  return [svgFrame(svgText(34,22,'100%','start')+b+svgText(292,298,'Window')),[['Snapshot α',fmt(alpha)],['Pooled γ',fmt(gamma)],['Turnover β',fmt(gamma/alpha)+'×']],cols.map((c,j)=>[c,'Hub '+(j+1)])]
 }
 if(i===5){
  let a=[.6,.28,.12],b=[.8-q,.2,q],M=arr(3,x=>arr(3,y=>exp(-(((x-y)/2)**2)/p)));
  for(let j=0;j<1200;j++){
   for(let x=0;x<3;x++){let r=a[x]/sum(M[x]);M[x]=M[x].map(v=>v*r)}
   for(let y=0;y<3;y++){let r=b[y]===0?0:b[y]/sum(M.map(v=>v[y]));for(let x=0;x<3;x++)M[x][y]*=r}
   if(j%20===0&&M.every((v,i)=>abs(sum(v)-a[i])<1e-9))break
  }
  let colors=[mint,blue,violet],body='',cost=0,X=[50,50+196*a[0]+20,50+196*(a[0]+a[1])+40],D=[50,50+196*b[0]+20,50+196*(b[0]+b[1])+40],l=X.slice(),r=D.slice();
  M.forEach((row,j)=>row.forEach((v,u)=>{
   let w=v*196,sy=l[j]+w/2,ey=r[u]+w/2;
   cost+=v*((j-u)/2)**2;
   body+=`<path d="M105 ${sy}C260 ${sy} 330 ${ey} 485 ${ey}" stroke="${colors[j]}" stroke-opacity=".54" fill="none" stroke-width="${w}"><title>Site ${j/2} to ${u/2} · ${fmt(v*100,2)}%</title></path>`;l[j]+=w;r[u]+=w
  }));
  a.forEach((v,j)=>{body+=svgLine(102,X[j],102,X[j]+196*v,colors[j],7)+svgText(84,X[j]+98*v+5,Math.round(v*100)+'%','end')+svgLine(488,D[j],488,D[j]+196*b[j],'#d2ecfa',7)+svgText(505,D[j]+98*b[j]+5,Math.round(b[j]*100)+'%','start')});
  return [svgFrame(body+svgText(102,25,'Source')+svgText(488,25,'Target')),[['Mean cost',fmt(cost,3)],['Plan (nats)',fmt(ent(M.flat())*Math.LN2,3)],['Same site',fmt(100*sum(M.map((row,j)=>row[j])),1)+'%']],colors.map((c,j)=>[c,'Site '+j/2])]
 }
 if(i===6)return rips(p);
 let loss=.5*exp(-p/q),T=18,series=[0,loss].map(b=>arr(601,j=>{let t=T*j/600;return [t,1-.35*exp(-t)-(t+1e-10>=p?(.35+b)*exp(p-t):0)]}));
 return [xyGraph([[series[0],blue],[series[1],coral]],T,1,'Time','Function remaining',[p]),[['Before pulse',fmt(1-.35*exp(-p))],['After pulse',fmt(.65-.35*exp(-p)-loss)],['Extra loss',fmt(loss)]],[[blue,'No hidden deficit'],[coral,'Depleted reserve']]]
}
function updateLab(){
 let [chart,metrics,legend]=simulate(state.lab,controls,choice);
 $('viz').innerHTML=chart+`<div class="legend">${legend.map(([c,v])=>`<span class="flex">${dot(c)}${v}</span>`).join('')}</div>`;
 $('metrics').innerHTML=metrics.map(([n,v])=>`<div><small>${n}</small><strong>${v}</strong></div>`).join('');
 controls.forEach((v,i)=>{let el=$('ctrl'+i);el.disabled=state.lab===4&&i===1&&choice===1;el.parentElement.style.opacity=el.disabled?.4:1;sliderStyle(el);$('out'+i).textContent=v});
}
function openLab(i){
 state.lab=i;choice=0;controls=labs[i][4].map(s=>s[4]);switchPage('lab'); 
 let [title,sub,t,names,params,heading,formula,note,source,choices]=labs[i];
 let ac=t===-1?mint:groups[t][2];
 $('page').innerHTML=`<div class="shell" style="--accent:${ac}"><button class="text back" data-act="experiments">${icon('grid')} All experiments</button>
 <h1>${title}</h1><p>${sub}</p><div class="labview">
 <div class="plot"><h2>${heading}</h2><div id="viz"></div><div id="metrics" aria-live="polite"></div></div>
 <div class="settings"><div class="pair"><h2>Parameters</h2><button class="text" data-act="resetlab">${icon('reset',16)} Reset</button></div>
 ${choices?`<div class="seg">${choices.map((x,j)=>`<button data-act="choice" data-v="${j}" class="${j?'':'on'}">${x}</button>`).join('')}</div>`:''}
 ${params.map(([name,a,b,d,v],j)=>`<div class="control"><label class="pair" for="ctrl${j}">${name}<output id="out${j}"></output></label><input aria-label="${name}" id="ctrl${j}" type="range" min="${a}" max="${b}" step="${d}" value="${v}"></div>`).join('')}
 <div class="equation">${formula}</div><hr><h2>On the map</h2>${names.slice(0,3).map(id=>entry(id)).join('')}</div>
 <div class="labnote"><h2>How to read it</h2><p>${note}</p>${source==null?'':paper(source)}</div>
 </div></div>`;
 controls.forEach((v,j)=>$('ctrl'+j).oninput=e=>{controls[j]=Number(e.target.value);updateLab()});
 updateLab();
}
