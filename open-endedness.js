'use strict';
const W=25,H=17,START=12*W+4,GOAL=12*W+20,DIR=[[1,0],[-1,0],[0,1],[0,-1]];
function prng(seed){let s=seed>>>0; return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function xy(n){return [n%W,Math.floor(n/W)]}
function wall(n,barrier){let [x,y]=xy(n);return barrier&&x===11&&y>=2}
function dist(n){let [x,y]=xy(n);let [gx,gy]=xy(GOAL);return Math.abs(x-gx)+Math.abs(y-gy)}
function bin(n,res){let [x,y]=xy(n);return Math.floor(x*res[0]/W)+res[0]*Math.floor(y*res[1]/H)}
function run(method,budget,seed,barrier,res=[4,17]){
 let rng=prng(seed),visited=new Set([START]),archive=[START],elites=new Map([[bin(START,res),START]]),current=START,closest=START,hit=null,valid=0,timeline=[],rejected=0;
 const choose=a=>a[Math.floor(rng()*a.length)];
 for(let i=1;i<=budget;i++){
   let parent=method==='objective'?current:method==='archive'?choose(archive):choose([...elites.values()]);
   let [x,y]=xy(parent),[dx,dy]=choose(DIR);x+=dx;y+=dy;
   let n=y*W+x;
   if(x<0||x>=W||y<0||y>=H||wall(n,barrier)){rejected++;continue}
   valid++;if(!visited.has(n)){visited.add(n);archive.push(n);timeline.push([i,n])}
   if(dist(n)<dist(closest))closest=n;
   if(n===GOAL&&hit===null)hit=i;
   if(method==='objective'&&dist(n)<=dist(current))current=n;
   if(method==='qd'){let b=bin(n,res),e=elites.get(b);if(e===undefined||dist(n)<dist(e))elites.set(b,n)}
 }
 return {visited,archive,elites,current,closest,hit,valid,rejected,timeline,budget,coverage:visited.size/(W*H-(barrier?H-2:0))}
}

const $=id=>document.getElementById(id);
const methods=['objective','archive','qd'],labels={'objective':'Hill climb','archive':'Coverage archive','qd':'Quality diversity'};
let result={},config={},raf=0;
function draw(m,t){
 let r=result[m],c=$(m+'-canvas'),ctx=c.getContext('2d'),s=c.width/W;if(!ctx)return;
 ctx.fillStyle='#10222d';ctx.fillRect(0,0,c.width,c.height);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let n=y*W+x;ctx.fillStyle=wall(n,config.barrier)?'#667983':'#20343e';ctx.fillRect(x*s+1,y*s+1,s-2,s-2)}
 for(let [i,n] of r.timeline){if(i>t)break;let [x,y]=xy(n),v=i/Math.max(1,r.budget);ctx.fillStyle='hsl('+(160+35*v)+',65%,'+(67-20*v)+'%)';ctx.fillRect(x*s+1,y*s+1,s-2,s-2)}
 if(m==='qd'&&t===config.budget){ctx.strokeStyle='#b6e6ff';ctx.lineWidth=2;for(let n of r.elites.values()){let [x,y]=xy(n);ctx.strokeRect(x*s+3,y*s+3,s-6,s-6)}}
 for(let [n,color] of [[START,'#ad9ef9'],[GOAL,'#eec777']]){let [x,y]=xy(n);ctx.fillStyle=color;ctx.fillRect(x*s+2,y*s+2,s-4,s-4);ctx.fillStyle='#15242c';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(n===START?'S':'G',x*s+s/2,y*s+s/2)}
 c.setAttribute('aria-label',labels[m]+' map at attempt '+t+'; final coverage '+(100*r.coverage).toFixed(1)+' percent; target '+(r.hit===null?'not reached':'first reached at '+r.hit));
}
function renderReplay(t){$('replay-label').value=t;for(let m of methods)draw(m,t)}
function median(xs){if(!xs.length)return null;let a=[...xs].sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2}
function runComparison(){
 cancelAnimationFrame(raf);$('animate').textContent='Replay discovery';
 let seed=Math.max(0,Math.min(4294967295,Math.floor(Number($('seed').value)||0)));$('seed').value=seed;
 let budget=Number($('budget').value),barrier=$('barrier').value==='wall',res=$('resolution').value.split(',').map(Number);config={seed,budget,barrier,res};
 $('budget-label').value=budget;$('replay').max=budget;$('replay').value=budget;
 for(let m of methods){let r=result[m]=run(m,budget,seed,barrier,res);$(m+'-coverage').textContent=(100*r.coverage).toFixed(1)+'%';$(m+'-distance').textContent=dist(r.closest);$(m+'-hit').textContent=r.hit===null?'—':r.hit}
 renderReplay(budget);
 let reached=methods.filter(m=>result[m].hit!==null).map(m=>labels[m]);let most=[...methods].sort((a,b)=>result[b].coverage-result[a].coverage)[0];
 $('comparison').textContent='Seed '+seed+' · '+(barrier?'wall present':'open landscape')+' · '+(reached.length?'Target reached by '+reached.join(', ')+'.':'No method reached the target in this budget.')+' '+labels[most]+' evaluated the widest region ('+(100*result[most].coverage).toFixed(1)+'% unique valid cells). '+(barrier?'The objective’s distance rule cannot accept the initial detour around the wall.':'Without the barrier, direct objective guidance is informative.')+' QD descriptor: '+res.join(' × ')+'.';
 let rows=$('replicates');rows.replaceChildren();
 for(let m of methods){
   let rs=Array.from({length:12},(_,i)=>run(m,budget,(seed+i)>>>0,barrier,res)),hits=rs.filter(r=>r.hit!==null).map(r=>r.hit),tr=document.createElement('tr');
   [labels[m],hits.length+' / 12',(100*median(rs.map(r=>r.coverage))).toFixed(1)+'%',median(rs.map(r=>dist(r.closest))).toFixed(1),hits.length?String(median(hits)):'—'].forEach((x,i)=>{let td=document.createElement(i===0?'th':'td');td.textContent=x;tr.append(td)});rows.append(tr)
 }
}
$('run').addEventListener('click',runComparison);
$('next-seed').addEventListener('click',()=>{$('seed').value=(Number($('seed').value)+1)>>>0;runComparison()});
$('budget').addEventListener('input',()=>{$('budget-label').value=$('budget').value});
['budget','barrier','resolution','seed'].forEach(id=>$(id).addEventListener('change',runComparison));
$('replay').addEventListener('input',()=>{cancelAnimationFrame(raf);$('animate').textContent='Replay discovery';renderReplay(Number($('replay').value))});
$('animate').addEventListener('click',()=>{
 cancelAnimationFrame(raf);let then=null;$('animate').textContent='Replaying…';
 function animate(now){if(then===null)then=now;let t=Math.min(config.budget,Math.round((now-then)*config.budget/4000));$('replay').value=t;renderReplay(t);if(t<config.budget)raf=requestAnimationFrame(animate);else $('animate').textContent='Replay discovery'}
 raf=requestAnimationFrame(animate);
});
function creativity(){
 const p=Number($('p').value),u=Number($('u').value),v=Number($('v').value),s=(1-p)*u*(1-v);
 for(let [i,x] of [['p',p],['u',u],['v',v]])$(i+'-value').value=x.toFixed(2);
 $('creative-score').textContent=s.toFixed(3);$('score-bar').style.width=(100*s)+'%';
 const terms=[['originality',1-p],['utility',u],['surprise',1-v]].sort((a,b)=>a[1]-b[1]);
 $('creative-explain').textContent='This hypothetical combination has originality '+(1-p).toFixed(2)+', utility '+u.toFixed(2)+' and surprise '+(1-v).toFixed(2)+'. The smallest multiplier is '+terms[0][0]+'. If any one multiplier is zero, the product becomes zero, regardless of the other two.';
}
['p','u','v'].forEach(id=>$(id).addEventListener('input',creativity));
document.querySelectorAll('[data-case]').forEach(b=>b.addEventListener('click',()=>{let [p,u,v]=b.dataset.case.split(',');$('p').value=p;$('u').value=u;$('v').value=v;creativity()}));
const axes={
 representation:[['Analogical model','Map correspondences across two domains; explicitly list where the analogy breaks.'],['Geometric diagram','Make relations and invariants visible in a diagram or topology; check dependence on projection or coordinates.'],['Executable simulation','Construct a generative model; state initial conditions, update rules and expected limitations.'],['Symbolic abstraction','Extract variables, operations and structural equivalence; state assumptions and domains.']],
 validation:[['Counterexample','Seek a case in which the proposed relationship fails.'],['Controlled intervention','Specify a perturbation, matched control and measurable outcome.'],['Out-of-sample prediction','Freeze the claim and test it on a previously unseen case.'],['Independent replication','Provide an artifact and procedure another investigator can reproduce.']],
 selection:[['Objective-directed','Choose the best candidate under a predeclared target metric.'],['Novelty archive','Keep distinct candidates while tracking feasibility and relevance.'],['Quality-diversity','Retain the strongest candidate per declared niche.'],['Learning progress','Favor areas where predictive or explanatory error is falling, not merely high.']]
};
let retained=new Map();
for(let id of Object.keys(axes)){for(let [i,arr] of axes[id].entries()){let o=document.createElement('option');o.value=i;o.textContent=arr[0];$(id).append(o)}$(id).addEventListener('change',design)}
function selected(){return Object.keys(axes).map(id=>Number($(id).value))}
function design(){
 let states=selected(),labels=Object.keys(axes).map((id,i)=>axes[id][states[i]]);
 $('design-output').textContent=labels.map(x=>x[0]).join(' × ');
 $('design-test').textContent=labels.map(x=>x[1]).join(' ');
 $('design-count').textContent='4 × 4 × 4 = 64 hypothetical designs · '+retained.size+' retained';
 let ol=$('retained');ol.replaceChildren();for(let x of retained.values()){let li=document.createElement('li');li.textContent=x;ol.append(li)}
}
$('sample').addEventListener('click',()=>{Object.keys(axes).forEach(id=>{$(id).value=Math.floor(Math.random()*axes[id].length)});design()});
$('retain').addEventListener('click',()=>{retained.set(selected().join(','),$('design-output').textContent);design()});
$('clear').addEventListener('click',()=>{retained.clear();design()});
function papers(){
 let q=$('paper-search').value.trim().toLowerCase(),cat=$('paper-category').value,count=0;
 document.querySelectorAll('.paper').forEach(p=>{let yes=(!cat||p.dataset.cat===cat)&&(!q||p.textContent.toLowerCase().includes(q));p.hidden=!yes;if(yes)count++});
 $('paper-count').textContent=count+' of '+document.querySelectorAll('.paper').length+' readings'
}
function people(){
 let q=$('people-search').value.trim().toLowerCase(),lens=$('people-lens').value,count=0;
 document.querySelectorAll('.people-group').forEach(g=>{let groupMatch=!lens||g.querySelector('summary').textContent.startsWith(lens+' '),n=0;
 g.querySelectorAll('.person').forEach(p=>{let yes=groupMatch&&(!q||p.textContent.toLowerCase().includes(q));p.hidden=!yes;if(yes)n++});g.hidden=n===0;if(q||lens)g.open=n>0;count+=n;});
 $('person-count').textContent=count+' of '+document.querySelectorAll('.person').length+' researchers'
}
$('paper-search').addEventListener('input',papers);$('paper-category').addEventListener('change',papers);
$('people-search').addEventListener('input',people);$('people-lens').addEventListener('change',people);
runComparison();creativity();design();papers();people();
