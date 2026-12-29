const paths={
 map:'<g><path d="m7 7 9 3M7 8l3 9m7-5-5 5"/><circle cx="5" cy="6" r="3"/><circle cx="19" cy="10.5" r="3"/><circle cx="11" cy="19" r="2.7"/></g>',
 trails:'<circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="5.5" r="2.5"/><path d="M8 18.5h9a3.25 3.25 0 0 0 0-6.5H7a3.25 3.25 0 0 1 0-6.5h9"/>',
 experiments:'<path d="M9 3h6M10 3v6L3.8 19.2a1.4 1.4 0 0 0 1.3 2h13.8a1.4 1.4 0 0 0 1.3-2L14 9V3M7.3 14h9.4"/>',
 index:'<path d="M4 4v16M8 4v16M12 4v16m4-15 4 14"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',
 bookmark:'<path d="M5.5 5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16L12 16.5 5.5 21z"/>',
 layers:'<path d="m2.5 7 9.5-5 9.5 5-9.5 5zM3 12l9 5 9-5m-18 5 9 5 9-5"/>',
 down:'<path d="m6 9 6 6 6-6"/>',up:'<path d="m6 15 6-6 6 6"/>',chev:'<path d="m9 6 6 6-6 6"/>',
 settings:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
 fit:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
 help:'<circle cx="12" cy="12" r="9.3"/><path d="M9.3 9a2.8 2.8 0 1 1 4.8 2c-1 .9-2.1 1.1-2.1 2.6M12 17h.01"/>',
 check:'<path d="m4 12 5 5L20 6"/>',reset:'<path d="M3.5 4v6h6M4 9a8.5 8.5 0 1 1 .3 7"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 history:'<path d="M3 5v5h5M4 9a8.6 8.6 0 1 1 .4 7M12 7v5l3 2"/>',
 link:'<path d="M9 14.5a4.8 4.8 0 0 0 6.7 0l4-4a4.8 4.8 0 1 0-6.8-6.8l-2 2m2.9 3.8a4.8 4.8 0 0 0-6.7 0l-4 4a4.8 4.8 0 1 0 6.8 6.8l2-2"/>'
};
const icon=(k,s=18,fill=false)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${paths[k]}</svg>`;
const dot=c=>`<span class="dot" style="--c:${c}"></span>`;
const paper=i=>`<a class="paper" target="_blank" rel="noopener" href="${papers[i][1]}">${icon('link',16)}${papers[i][0]}</a>`;
const logo=`<svg viewBox="-21 -21 42 42" width="36" height="36" fill="none" stroke="${mint}" stroke-width="1.5">${arr(11,i=>`<ellipse cx="0" cy="-6" rx="8.7" ry="13.2" transform="rotate(${i*360/11})"/>`).join('')}</svg>`;
$('logo').innerHTML=logo;
$('nav').innerHTML=['Map','Trails','Experiments','Index'].map(s=>`<button data-act="${s.toLowerCase()}">${icon(s.toLowerCase(),19)}${s}</button>`).join('');
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i,e.dataset.i==='bookmark'?21:18));
const trails=[
 ['When does surprise become learning?','Follow a surprising event from initial prediction error to reusable structure.',1,1,[
 [H,'A fair bit has maximum uncertainty, even when a sequence of those bits follows a simple rule.'],
 ['Surprisal','Zoom in on one event. A rare event can surprise a model without improving it.'],
 ['Entropy rate','Give the model a history. A repeating sequence can have one bit of marginal entropy and zero entropy rate.'],
 ['Epiplexity','Now limit the observer’s computation. Which regularities can it actually learn under that budget?'],
 ['Dispositional memory','Test what survived by changing the task. Better predictions after a delay could reveal learning that a recall test misses.']]],
 ['What can pairs miss?','Trace the jump from pairwise information to collective dependence.',3,2,[
 ['Mutual information','Start with a fair XOR gate. Either input alone tells you zero bits about the output.'],
 ['PID','Both inputs together determine the output. This is the motivation for separating unique, shared and synergistic information.'],
 ['O-information','A negative three-variable result flags net synergy. Positive and negative contributions can cancel in larger systems.'],
 ['Hypergraph','Draw a single relationship across all three variables. This records the grouping. The probability law determines its meaning.']]],
 ['Who gets to lead?','Link information theory to ecological diversity and rotating control.',6,4,[
 [H,'Use a distribution over shares of control in a network. The outcome is the identity of the actor exercising control.'],
 ['Hill diversity','Raise two to entropy in bits. This gives the equivalent number of equally weighted actors.'],
 ['Rotating hubs','Keep one dominant actor in each window, but change its identity. Every snapshot can have exactly the same diversity.'],
 ['Temporal turnover','Compare pooled diversity with mean within-window diversity on the log scale. Their effective-number ratio isolates turnover.'],
 ['Protected latent diversity','Does rotating control preserve useful alternatives? That requires a separate test of performance under a shock.']]],
 ['Can a stable system amplify a shock?','Connect modes, forcing and recovery using a two-state example.',2,3,[
 ['Attractor','An attracting state says where trajectories eventually go. The route there can include a large excursion.'],
 ['Non-normality','Nonorthogonal modes can initially cancel. As they decay at different rates, that cancellation can disappear.'],
 ['Transient propagator','Measure finite-time gain for a chosen impulse. The largest singular value gives the largest possible gain over unit inputs.'],
 ['Resolvent','Change from a single impulse to repeated sinusoidal forcing. The resolvent organizes response across frequencies.'],
 ['Susceptibility','Specify where the input enters and what you observe. A large internal response can be invisible to one sensor.']]],
 ['Can snapshots reveal the path?','Explore transport costs, stochastic paths and missing observations.',5,5,[
 ['Wasserstein distance','Begin with two distributions and a ground distance. Moving mass farther costs more.'],
 ['Optimal transport','An optimal plan matches starting and ending mass under that cost. The match can be ambiguous.'],
 ['Sinkhorn scaling','Allow diffuse couplings by rewarding plan entropy. Inspect the effect of temperature while the endpoints remain fixed.'],
 ['Schrödinger bridge','Move from endpoint couplings to paths. A reference process now determines which histories are least surprising.'],
 ['Observability','Hold out an intermediate snapshot or a tracked lineage. Check what that additional observation rules out.']]],
 ['Why challenge a system twice?','Find a case where identical visible recovery hides a difference.',7,7,[
 ['Resilience','First choose a function, a disturbance and a time horizon. Two systems can look equally recovered on that measure.'],
 ['Internal states','A slow reserve could still be depleted in one system. Several mechanisms can produce the same first response.'],
 ['Hysteresis','Match the current input and vary the path to it. Test whether the response still depends on past events.'],
 ['Response diversity','Look for a difference in the second response as you vary the gap between shocks.'],
 ['Aging control','This is a possible model of hidden vulnerability. A successful synthetic example cannot identify a real aging mechanism.']]],
 ['When does a loop disappear?','See how adding more edges can remove a topological hole.',3,6,[
 ['Graph Laplacian','Begin with isolated vertices. The dimension of the Laplacian kernel counts connected components in an undirected graph.'],
 ['Cyclomaticity','A ring has one independent graph cycle. Add chords and the graph cycle count grows.'],
 ['Persistent homology','Fill every clique by a simplex. New triangles can fill an existing loop, making its homology class vanish.'],
 ['Hodge decomposition','On the filled complex, loop flows that bound faces can be curls. Only the harmonic subspace counts independent unfilled holes.']]],
 ['How do agents share a discovery?','Follow a local change through a distributed computation.',4,4,[
 ['Agent swarm','Decide who observes each result and who may update a shared answer.'],
 ['Constraint propagation','Local updates narrow the possible solutions. Agreement on overlapping pieces can still need a global check.'],
 ['Sheaf gluing','Write down exactly what agreement means on overlaps. A compatible family in a sheaf determines a unique global section.'],
 ['Weak ties','Bridge separated groups with sparse messages. This is a design analogy, and its value depends on the messages and cost.'],
 ['Rotating hubs','Try different coordination schedules under the same bandwidth. Count which agents lead, then test whether performance improves.']]]
];
let book=new Set(),previous=[],indexView='concepts',idxGroup=-1,idxQuery='',timer,selectedHit=0;
try{book=new Set(JSON.parse(localStorage.getItem('entropy-atlas-saved-v1')||'[]').filter(id=>nodes[id]))}catch{}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),2100)}
const entry=(id,sub='',extra='')=>`<button class="entry ${extra}" data-act="select" data-v="${ids.indexOf(id)}">${dot(nodes[id].color)}<span><b>${id}</b>${sub?`<small>${sub}</small>`:''}</span><span class="chev">${icon('chev',16)}</span></button>`;
function sliderStyle(el){el.style.setProperty('--fill',(el.value-el.min)/(el.max-el.min)*100+'%')}
let chance=.30;
function entropyPlot(){
 const p=chance,v=bin(p),x=28+p*278,y=102-85*v,svg=$('curve');if(!svg)return;
 let path=arr(201,j=>(j?'L':'M')+fmt(28+j*278/200)+','+fmt(102-85*bin(j/200))).join(' ');
 svg.innerHTML=`<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${mint}" stop-opacity=".25"/><stop offset="100%" stop-color="${mint}" stop-opacity=".015"/></linearGradient></defs>
 ${[0,.5,1].map(t=>svgLine(28,102-t*85,306,102-t*85,'#2b3647',1,t?'3 4':'')+svgText(21,106-t*85,t,'end','#94a4b9',12)).join('')}
 ${[0,.25,.5,.75,1].map(t=>svgText(28+t*278,121,t,'middle','#94a4b9',12)).join('')}
 <path d="${path}L306,102L28,102Z" fill="url(#area)"/><path d="${path}" stroke="${mint}" stroke-width="2.3" fill="none"/>
 ${svgLine(x,102,x,y,mint,1.1,'3 3')}<circle cx="${x}" cy="${y}" r="10" fill="${mint}" opacity=".15"/><circle cx="${x}" cy="${y}" r="4.6" fill="${mint}" stroke="#ecfff9" stroke-width="1.4"/>`;
 $('bits').textContent=fmt(v,3)+(v===1?' bit':' bits');$('probval').textContent=fmt(p);
 $('prob').value=p;sliderStyle($('prob'))
}
function mini(){
 return `<div class="equation formula">H(X) = −∑<sub>i</sub> p<sub>i</sub> log<sub>2</sub> p<sub>i</sub></div>
 <section class="mini"><div class="pair"><strong>Binary entropy</strong><span id="bits" class="val"></span></div>
 <svg viewBox="0 0 320 128" id="curve" role="img" aria-label="Binary entropy vs probability, maximum 1 bit at probability 0.5"></svg>
 <div class="pair"><label for="prob">Probability <em>p</em></label><input type="range" id="prob" min="0" max="1" step=".01" value="${chance}"><output id="probval"></output></div></section>`
}
function track(){
 if(state.trail===null)return '';
 let [n,_,__,lab,steps]=getTrail(),s=state.step;
 return `<div class="trackbar"><div class="pair"><div class="eyebrow">Trail · ${s+1} of ${steps.length}</div><button data-act="stop" class="tiny" aria-label="End trail">${icon('close')}</button></div><h2>${n}</h2><div class="steps">${steps.map((a,j)=>`<button title="${a[0]}" aria-label="${a[0]}" class="${j<=s?'done':''}" data-act="step" data-v="${j}"></button>`).join('')}</div><p>${steps[s][1]}</p>
 <div class="pair"><button data-act="step" data-v="${s-1}" class="secondary" ${s?'':'disabled'}>Previous</button>${s<steps.length-1?`<button class="primary" data-act="step" data-v="${s+1}">Next concept</button>`:lab<0?'<button class="primary" data-act="stop">Finish trail</button>':`<button class="primary" data-act="lab" data-v="${lab}">Try experiment</button>`}</div></div>`
}
function relation(j){
 let [name,kind,members,claim,test]=links[j];
 return `<section class="claim"><span class="eyebrow">${kindLabel[kind]}</span><h3>${name}</h3><p>${claim}</p><details><summary>How to test it</summary><p>${test}</p></details><div class="chips">${members.filter(x=>x!==state.id).map(x=>`<button data-act="select" data-v="${ids.indexOf(x)}">${dot(nodes[x].color)}${x}</button>`).join('')}</div></section>`
}
function detail(){
 let id=state.id,n=nodes[id],g=groups[n.g],isRoot=id===H,l=labFor(id),saved=book.has(id);
 const suggested=['Mutual information','KL divergence','Epiplexity','Entropy rate','Hill diversity','Gibbs entropy'];
 let names=isRoot?suggested:neighbors(id).slice(0,6); 
 $('side').style.setProperty('--accent',n.color);
 $('side').innerHTML=track()+`<div class="detail">
 <div class="pair"><div class="crumb">${dot(n.color)}${g[1]}</div><div class="flex actions">
 ${previous.length&&state.trail===null?`<button data-act="back" title="Previous concept" aria-label="Previous concept" class="tiny">${icon('history')}</button>`:''}
 <button class="tiny ${saved?'saved':''}" data-act="save" title="${saved?'Remove bookmark':'Bookmark concept'}" aria-label="${saved?'Remove bookmark':'Bookmark concept'}">${icon('bookmark',19,saved)}</button>
 <button class="tiny" data-act="close" aria-label="Close details" title="Close details">${icon('close',18)}</button></div></div>
 <h1>${id}</h1>
 ${vocab.includes(id)?'<div class="tag">Project vocabulary</div>':''}
 <p class="definition">${n.desc}</p>
 ${isRoot?mini():n.note?`<div class="equation">${n.note}</div>`:''}
 ${!isRoot&&l!==-1?`<button class="secondary wide" data-act="lab" data-v="${l}">${icon('experiments')}${labs[l][0]}</button>`:''}
 ${!isRoot?relation(n.edges[0]):''}
 <hr><div class="pair"><h2>Related concepts</h2><button class="text" data-act="related">View all ${neighbors(id).length}</button></div>
 <div class="list">${names.slice(0,5).map(x=>entry(x)).join('')}</div>
 ${isRoot?`<button data-act="lab" data-v="0" class="secondary wide">${icon('experiments')}Open experiment</button>`:''}
 ${n.edges.length>(isRoot?0:1)?`<hr><h2>${isRoot?'Connections':'More connections'}</h2>${n.edges.slice(isRoot?0:1).map(relation).join('')}`:''}
 <button class="secondary wide" data-act="build">${icon('trails')}Connect two concepts</button>
 <button class="secondary wide" data-act="domain" data-v="${state.domain<0?n.g:-1}">${icon('map')}${state.domain<0?'Explore '+g[0].toLowerCase():'All domains'}</button>
 </div>`;
 if(isRoot){
  entropyPlot();$('prob').oninput=e=>{chance=+e.target.value;entropyPlot()};
  let move=e=>{let b=$('curve').getBoundingClientRect();chance=+fmt(clamp(((e.clientX-b.left)*320/b.width-28)/278,0,1));entropyPlot()};
  $('curve').onpointerdown=e=>{$('curve').setPointerCapture(e.pointerId);move(e)};
  $('curve').onpointermove=e=>{if($('curve').hasPointerCapture(e.pointerId))move(e)}
 }
 $('side').scrollTop=0;
}
function closePop(){ $('popover').hidden=true;['domain','layers'].forEach((k,j)=>(j?document.querySelector('[data-act="layers"]'):$('domain')).setAttribute('aria-expanded','false'))}
function switchPage(k){
 if($('modal').open)$('modal').close();closePop();hideHint();
 state.page=k;$('map').hidden=k!=='map';$('page').hidden=k==='map';$('page').scrollTop=0;
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.act===(k==='lab'?'experiments':k)));
}
function fit(){state.zoom=1;state.x=state.y=0;hover=null;drawMap()}
function openMap(reset=true){
 switchPage('map');let g=state.domain;
 $('domain').innerHTML=(g<0?icon('layers',17):dot(groups[g][2]))+(g<0?'All domains':groups[g][0])+icon('down',15);
 $('stats').textContent=g<0?ids.length+' concepts  ·  8 domains':ids.filter(x=>nodes[x].g===g).length+' concepts';
 $('side').hidden=!state.showSide;
 if(state.showSide)detail();
 if(reset)fit();else drawMap()
}
function showConcept(id,local,keepTrail=false,remember=true){
 let g=local??state.domain>=0;
 if(remember&&state.id!==id){previous.push([state.id,state.domain>=0]);if(previous.length>70)previous.shift()}
 const old=state.domain;
 state.batch=0;state.id=id;state.domain=g?nodes[id].g:-1;state.showSide=true;
 if(!keepTrail)state.trail=null;
 if(mobile()&&state.domain===-1&&id!==H)state.domain=nodes[id].g;
 openMap(old!==state.domain||state.page!=='map'||g||keepTrail)
}
function setDomain(g){
 if(g<0){showConcept(H,false);fit()}else{showConcept(nodes[state.id].g===g&&state.id!==H?state.id:groups[g][3],true)}
}
function popup(k){
 let el=$('popover');
 if(el.dataset.type===k&&!el.hidden){closePop();return}
 closePop();el.dataset.type=k;el.hidden=false;
 if(k==='domains'){
  $('domain').setAttribute('aria-expanded','true');
  el.innerHTML=arr(9,i=>{let j=i-1;return `<button data-act="domain" data-v="${j}" class="${j===state.domain?'chosen':''}">${j<0?icon('layers'):dot(groups[j][2])}${j<0?'All domains':groups[j][1]}${j===state.domain?icon('check',16):''}</button>`}).join('')
 }else{
  document.querySelector('[data-act="layers"]').setAttribute('aria-expanded','true');
  el.innerHTML=[['showNames','Concept labels'],['showCross','Cross-links'],['showPoints','Background stars']].map(([n,s])=>`<label class="poprow">${s}<input type="checkbox" data-opt="${n}" ${state[n]?'checked':''} ${state.domain>=0&&n==='showNames'?'disabled':''}></label>`).join('')
 }
}
function cards(k){
 switchPage(k);
 let exp=k==='experiments',items=exp?labs:trails;
 $('page').innerHTML=`<div class="shell"><div class="pair trailtitle"><h1>${exp?'Experiments':'Guided trails'}</h1>${exp?'':`<button class="secondary" data-act="build">${icon('trails')}Connect two concepts</button>`}</div><p>${exp?'Change one assumption at a time in eight small, reproducible models.':'Follow a question through connected concepts. Each guided trail ends with a hands-on experiment.'}</p><div class="cards">${items.map(([title,desc,t,_,steps],j)=>{
  let c=t<0?mint:groups[t][2];
  return `<button class="card" style="--accent:${c}" data-act="${exp?'lab':'trail'}" data-v="${j}"><canvas class="art" aria-hidden="true"></canvas><span class="eyebrow">${exp?(t<0?'Information':groups[t][0]):steps.length+' concepts'}</span><h2>${title}</h2><p>${desc}</p></button>`
 }).join('')}</div></div>`;
 paintCards()
}
function paintCards(){document.querySelectorAll('.art').forEach((c,i)=>{
  let a=state.page==='experiments'?[labs[i][2]]:[...new Set(trails[i][4].map(([id])=>id===H?-1:nodes[id].g))].slice(0,3);cardArt(c,a)
})}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-–—]/g,' ');
function matches(q,g=-1){
 q=norm(q.trim());return ids.filter(id=>{let n=nodes[id];return (g<0||n.g===g)&&norm([id,n.desc,groups[n.g][1],n.note||'',...(n.edges.map(i=>links[i][0]))].join(' ')).includes(q)}).sort((a,b)=>{const val=x=>norm(x)===q?3:norm(x).startsWith(q)?2:norm(x).includes(q)?1:0;return val(b)-val(a)||a.localeCompare(b)})
}
function openIndex(){
 switchPage('index');
 $('page').innerHTML=`<div class="shell"><div class="pair"><h1>Index</h1><button class="secondary" data-act="help">${icon('help')} Guide</button></div><p>${ids.length} concepts across eight domains, connected by ${links.length} relationships.</p>
 <div class="filters"><div class="filter">${icon('search')}<input aria-label="Filter index" id="idx" placeholder="Filter the index" type="search" value="${esc(idxQuery)}"></div>
 <select aria-label="Browse by" id="idxView">${['concepts','relationships','history','references'].map(v=>`<option value="${v}" ${indexView===v?'selected':''}>${v[0].toUpperCase()+v.slice(1)}</option>`).join('')}</select>
 <select aria-label="Domain" id="idxGroup"><option value="-1">All domains</option>${groups.map((g,i)=>`<option value="${i}" ${i===idxGroup?'selected':''}>${g[1]}</option>`).join('')}</select></div><div id="catalog"></div></div>`;
 $('idx').oninput=e=>{idxQuery=e.target.value;fillIndex()};
 $('idxView').onchange=e=>{indexView=e.target.value;idxQuery='';$('idx').value='';idxGroup=-1;$('idxGroup').value=-1;fillIndex()};
 $('idxGroup').onchange=e=>{idxGroup=+e.target.value;fillIndex()};fillIndex()
}
function fillIndex(){
 let q=norm(idxQuery),g=idxGroup;
 $('idxGroup').hidden=indexView==='references'||indexView==='history';
 let body='';
 if(indexView==='concepts'){body=matches(q,g).map(x=>entry(x,nodes[x].desc)).join('')}
 if(indexView==='relationships'){body=links.map((e,j)=>norm(e.flat().join(' ')+' '+kindLabel[e[1]]).includes(q)&&(g<0||e[2].some(id=>nodes[id].g===g))?`<button class="card" data-act="relation" data-v="${j}"><span class="eyebrow">${kindLabel[e[1]]}</span><h2>${e[0]}</h2><p>${e[3]}</p></button>`:'').join('')}
 if(indexView==='history')body=dates.filter(row=>norm(row.join(' ')).includes(q)).map(([date,id])=>entry(id,date)).join('');
 if(indexView==='references')body=papers.map(([s],i)=>norm(s).includes(q)?paper(i):'').join('');
 $('catalog').innerHTML=(indexView==='history'?'<p class="empty">Dated mentions in the earlier atlas. These dates do not establish first use.</p>':indexView==='references'?'<p class="empty">Selected readings for the models. Proposed links and project vocabulary are labeled separately.</p>':'')+`<div class="${indexView==='relationships'?'cards':indexView==='references'?'':'catalog'}">${body||'<p class="empty">No results. Try a shorter term or a different filter.</p>'}</div>`
}
function modal(title,body){
 closePop();hideHint();
 $('modalbody').innerHTML=`<div class="pair"><h2 id="modtitle">${title}</h2><button class="tiny" data-act="dismiss" aria-label="Close dialog">${icon('close',20)}</button></div>${body}`;
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0;
}
function find(){
 modal('Search concepts',`<div class="filter">${icon('search')}<input type="search" id="query" aria-label="Search concepts" placeholder="Try entropy, memory, or Koopman" autocomplete="off"></div><div id="hits"></div>`);
 function results(){
  let v=$('query').value;selectedHit=0;
  let list=v.trim()?matches(v):[H,'Epiplexity','Transfer entropy','Rotating hubs','Schrödinger bridge','Non-normality','Persistent homology'];
  $('hits').innerHTML=list.map((x,j)=>entry(x,groups[nodes[x].g][1],j===0?'selected':'')).join('')||'<p class="empty">No matching concepts.</p>'
 }
 $('query').oninput=results;$('query').onkeydown=e=>{
  let a=$('hits').querySelectorAll('button');if(!a.length)return;
  if(e.key==='Enter'){e.preventDefault();a[selectedHit].click()}
  if(['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();a[selectedHit].classList.remove('selected');selectedHit=(selectedHit+a.length+(e.key==='ArrowDown'?1:-1))%a.length;a[selectedHit].classList.add('selected');a[selectedHit].scrollIntoView({block:'nearest'})
  }
 };results();$('query').focus()
}
function help(){
 modal('Exploring the atlas',`<p>The map starts with Shannon entropy and eight fields that use related ideas. The glowing forms identify fields. Their size and distance are for navigation.</p>
 <h3>Explore the map</h3><p>Choose a large form to open its domain, or a small point to read a concept. Drag the map to pan. Pinch, scroll, or use the zoom controls to see more labels. Press / to search.</p>
 <h3>Read the connections</h3><p>Fine spokes group concepts by domain. Curves across groups summarize associations. Open a concept to read the specific mathematical link, analogy, distinction or hypothesis behind it.</p>
 <h3>Try a question</h3><p>Trails connect ideas step by step. Experiments use mathematical and synthetic examples. The index includes the earlier Epiplexipteryx vocabulary, project history and selected readings.</p>
 <p>Bookmarks are stored in this browser. No account data or measurements are needed.</p>
 <button class="primary wide" data-act="trails">Browse guided trails</button>`)
}
function zoom(f,x=W/2,y=Y/2){
 let z=clamp(state.zoom*f,.6,4.5),s=z/state.zoom;
 state.x=(state.x+W/2-x)*s+x-W/2;state.y=(state.y+Y/2-y)*s+y-Y/2;state.zoom=z;
 hideHint();drawMap()
}
function stepTo(j){
 state.step=j;let id=getTrail()[4][j][0];showConcept(id,id!==H&&!groups[nodes[id].g][5].includes(id),true,false)
}
function showRelation(j){
 let [name,kind,m,claim,test]=links[j];
 modal(name,`<div class="eyebrow" style="margin-top:20px">${kindLabel[kind]}</div><p>${claim}</p><h3>How to test it</h3><p>${test}</p><div class="list">${m.map(x=>entry(x)).join('')}</div>`)
}
function act(k,v,b){
 let i=+v,id=state.id;
 switch(k){
 case 'home':state.trail=null;previous=[];state.showSide=true;state.domain=-1;state.id=H;openMap();break;
 case 'map':if(state.page==='map')setDomain(-1);else openMap(false);break;
 case 'trails':case 'experiments':cards(k);break;
 case 'index':openIndex();break;
 case 'build':buildTrail();break;
 case 'custom':followCustom();break;
 case 'trail':state.trail=i;stepTo(0);break;
 case 'lab':openLab(i);break;
 case 'resetlab':openLab(state.lab);break;
 case 'choice':choice=i;document.querySelectorAll('.seg button').forEach((b,j)=>b.classList.toggle('on',i===j));updateLab();break;
 case 'step':stepTo(i);break;
 case 'stop':state.trail=null;detail();break;
 case 'select':{let x=ids[i];showConcept(x,x!==H);break}
 case 'relation':showRelation(i);break;
 case 'find':find();break;
 case 'domains':case 'layers':popup(k);break;
 case 'domain':setDomain(i);break;
 case 'help':help();break;
 case 'reset':fit();break;
 case 'moremap':state.batch=(state.batch+1)%state.batchCount;fit();break;
 case 'in':zoom(1.27);break;
 case 'out':zoom(1/1.27);break;
 case 'related':modal('Related to '+id,`<button class="secondary wide" data-act="build">${icon('trails')}Connect two concepts</button><div class="list">${neighbors(id).map(x=>entry(x,links[nodes[id].edges.find(j=>links[j][2].includes(x))][0])).join('')}</div>`);break;
 case 'dismiss':$('modal').close();break;
 case 'back':if(previous.length){let [a,l]=previous.pop();showConcept(a,l,false,false)}break;
 case 'close':state.showSide=false;state.trail=null;openMap(false);break;
 case 'save':{
   let on=!book.has(id);if(on)book.add(id);else book.delete(id);
   try{localStorage.setItem('entropy-atlas-saved-v1',JSON.stringify([...book]));toast(on?'Concept saved':'Bookmark removed')}catch{toast('Bookmarks are available for this session')}
   $('savedmark').textContent=book.size||'';let top=$('side').scrollTop;detail();$('side').scrollTop=top;break
 }
 case 'saved':modal('Saved concepts',book.size?`<div class="list">${[...book].map(x=>entry(x,groups[nodes[x].g][1])).join('')}</div>`:'<p>Choose the bookmark beside a concept to save it here.</p>');break;
 }
}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-act]');if(!e.target.closest('#maphead'))closePop();if(b)act(b.dataset.act,b.dataset.v,b);
 if(e.target===$('modal')&&!e.target.closest('#modalbody'))$('modal').close()
});
document.addEventListener('change',e=>{if(e.target.dataset.opt){state[e.target.dataset.opt]=e.target.checked;drawMap()}});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){e.preventDefault();find();return}
 if($('modal').open)return;
 if(e.key==='Escape'){if(!$('popover').hidden)closePop();else if(state.page!=='map')openMap();else if(state.domain>=0)setDomain(-1);else if(state.trail!==null)act('stop');else fit()}
});
function hideHint(){$('hint').hidden=true;hover=null}
function selectPoint(p){
 if(!p)return;
 if(p.t==='group'){setDomain(p.g)}else if(p.id===H){showConcept(H,false);fit()}else showConcept(p.id,state.domain>=0)
}
const field=$('field'),pointers=new Map();
let drag=null,pinch=null;
function atPoint(e){let b=e.target.closest('[data-point]');return b?Number(b.dataset.point):null}
function pinchInfo(){
 const [a,b]=[...pointers.values()],r=field.getBoundingClientRect();
 return {d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top}
}
field.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.target.closest('#maphead,#foot,#moremap'))return;
 hideHint();closePop();
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});field.setPointerCapture(e.pointerId);
 if(pointers.size===2){pinch=pinchInfo();drag=null;return}
 if(pointers.size===1)drag={id:atPoint(e),x:e.clientX,y:e.clientY,sx:state.x,sy:state.y,moved:false}
});
function onMove(e){
 if(!pointers.has(e.pointerId)){
  if(e.pointerType!=='mouse')return;
  let idx=atPoint(e);if(idx===hover)return;
  hideHint();hover=idx;
  if(idx!==null){
   let p=plotted[idx],hint=$('hint');
   if(!p)return;
   hint.innerHTML=`<strong style="color:${p.c}">${p.id||groups[p.g][1]}</strong><p>${p.id?nodes[p.id].desc:groups[p.g][4]}</p>`;
   hint.hidden=false;
   let box=field.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
   hint.style.left=clamp(x+19+hint.offsetWidth>W?x-19-hint.offsetWidth:x+19,7,W-hint.offsetWidth-7)+'px';
   hint.style.top=clamp(y-15,7,Y-hint.offsetHeight-7)+'px';
  }
  return
 }
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2&&pinch){let b=pinchInfo();if(pinch.d>0)zoom(b.d/pinch.d,b.x,b.y);pinch=b}
 else if(drag){
  let x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(Math.hypot(x,y)>5)drag.moved=true;
  if(drag.moved){field.style.cursor='grabbing';state.x=drag.sx+x;state.y=drag.sy+y;drawMap()}
 }
}
field.addEventListener('pointermove',onMove);
field.addEventListener('pointerleave',hideHint);
function up(e){
 if(!pointers.has(e.pointerId))return;
 pointers.delete(e.pointerId);field.style.cursor='';
 const p=drag;drag=null;pinch=null;
 if(e.type==='pointerup'&&p&&!p.moved&&p.id!==null)selectPoint(plotted[p.id])
}
field.addEventListener('pointerup',up);field.addEventListener('pointercancel',up);
field.addEventListener('wheel',e=>{
 if(e.target.closest('#popover'))return;
 e.preventDefault();const r=field.getBoundingClientRect();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-120,120)*.0024),e.clientX-r.left,e.clientY-r.top)
},{passive:false});
$('labels').addEventListener('click',e=>{if(e.detail===0){let idx=atPoint(e);if(idx!==null)selectPoint(plotted[idx])}});
let frame;
new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(state.page==='map')drawMap();else if(state.page==='experiments'||state.page==='trails')paintCards()})}).observe(document.body);
new ResizeObserver(()=>{if(state.page==='map'&&(field.clientWidth!==W||field.clientHeight!==Y))drawMap()}).observe(field);
$('savedmark').textContent=book.size||'';
openMap();

// Each hop uses a single shared relationship. The shortest route need not be a proof.
function trace(from,to,strict=false){
 const queue=[[{id:from,via:null}]],seen=new Set([from]);
 for(let j=0;j<queue.length;j++){
  let path=queue[j],last=path.at(-1).id;if(last===to)return path;
  for(let via of nodes[last].edges){
   let [,kind,m]=links[via];if(strict&&!['formal','distinction'].includes(kind))continue;
   for(let id of m)if(!seen.has(id)){seen.add(id);queue.push([...path,{id,via}])}
  }
 }
 return []
}
let customRoute=[],customSteps=null;
function buildTrail(){
 const start=state.id,target=start==='Rotating hubs'?'Epiplexity':'Rotating hubs';
 const pick=(name,sel)=>`<label>${name}<select id="pick${name}" aria-label="${name}">${[...ids].sort((a,b)=>a.localeCompare(b)).map(id=>`<option ${id===sel?'selected':''}>${id}</option>`).join('')}</select></label>`;
 modal('Connect two concepts',`<p>Find the fewest shared relationships between two ideas. Each step shows the kind of evidence behind the link.</p>
 <div class="pickers">${pick('From',start)}${pick('To',target)}</div>
 <label class="strict"><input type="checkbox" id="strict">Only mathematical links and distinctions</label><div id="route"></div>`);
 function refresh(){
  let from=$('pickFrom').value,to=$('pickTo').value;
  customRoute=trace(from,to,$('strict').checked);
  if(customRoute.length<2){$('route').innerHTML=customRoute.length?'<p>Choose two different concepts.</p>':'<p>No path with these links. Include hypotheses and analogies, or try another concept.</p>';return}
  $('route').innerHTML=`<button class="primary wide" data-act="custom">${icon('trails')}Follow ${customRoute.length} concepts on the map</button>
  <div class="route">${customRoute.map(({id,via})=>`${via===null?'':`<div class="join"><div class="eyebrow">${kindLabel[links[via][1]]}</div><strong>${links[via][0]}</strong><p>${links[via][3]}</p><details><summary>How to test it</summary><p>${links[via][4]}</p></details></div>`}<div class="flex">${dot(nodes[id].color)}${id}</div>`).join('')}</div>`;
 }
 for(let id of ['pickFrom','pickTo','strict'])$(id).onchange=refresh;refresh()
}
function followCustom(){
 const end=customRoute.at(-1).id;
 const steps=customRoute.map(({id,via},i)=>[id,i?kindLabel[links[via][1]]+' · '+links[via][0]+'. '+links[via][3]:'Start here and follow each connection to '+end+'. A path can include proposed links.']);
 customSteps=['From '+steps[0][0]+' to '+end,'',0,-1,steps];
 state.trail=-1;stepTo(0)
}
function getTrail(){return state.trail===-1?customSteps:trails[state.trail]}


function visit(){
 const target=location.hash.slice(1);
 if(target==='connect'){cards('trails');buildTrail()}
 else if(target==='trails'||target==='experiments'){cards(target)}
 else if(target==='index'){openIndex()}
 else if(/^trail-[1-8]$/.test(target))act('trail',Number(target.at(-1))-1);
 else if(/^experiment-[1-8]$/.test(target))openLab(Number(target.at(-1))-1)
}
if(location.hash)visit();
window.addEventListener('hashchange',visit);
