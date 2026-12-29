(()=>{'use strict';
const {bridges,labels,keys,lenses}=JSON.parse(document.getElementById('bridge-data').textContent);
const cases=JSON.parse(document.getElementById('evidence-data').textContent), byCase=Object.fromEntries(cases.map(x=>[x.id,x]));
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), fmt=n=>Number.isFinite(n)?Number(n.toPrecision(6)).toLocaleString('en-US',{maximumSignificantDigits:6}):'—';
const params=new URLSearchParams(location.search);
let current=bridges.find(b=>b.id===params.get('bridge'))||bridges[0], lens='all',focus='all';
const color={paths:'#217c75',context:'#6553a7',interaction:'#a96626',scale:'#b05b83',evidence:'#416f98'};
const available=()=>bridges.filter(b=>(lens==='all'||b.lens===lens)&&(focus==='all'||b.a===focus||b.b===focus));
function workbenchURL(id,n){const q=new URLSearchParams({case:id,bridge:current.id});if(n)q.set('endpoint',n);return 'scientific-reasoning-atlas.html?'+q+'#workbench'}
function updateURL(){const u=new URL(location.href);u.searchParams.set('bridge',current.id);history.replaceState(null,'',u)}
function selectBridge(id){const b=available().find(x=>x.id===id);if(!b)return;current=b;updateURL();render()}
function focusCase(id){focus=focus===id?'all':id;if(!available().length)lens='all';current=available().find(b=>b.id===current.id)||available()[0];if(current)updateURL();render()}
const coords={fas:[500,47],nqo:[719,62],bio:[861,143],dopamine:[866,279],adduct:[754,397],ev:[505,413],protist:[264,397],rejuv:[135,279],swarm:[139,143],brain:[281,62],stellar:[500,229]};
function graph(matches){
 const svg=$('bridge-map'),picked=new Set([current?.a,current?.b]),active=new Set(matches.flatMap(b=>[b.a,b.b]));
 const edges=bridges.map(b=>{let [x,y]=coords[b.a],[u,v]=coords[b.b],visible=matches.some(c=>c.id===b.id),chosen=b.id===current?.id,edge='M '+x+' '+y+' Q '+((x+u)/2)+' '+((y+v)/2)+' '+u+' '+v;return '<g class="bridge-edge '+(chosen?'current':visible?'available':'inactive')+'" data-edge="'+b.id+'" tabindex="'+(visible?'0':'-1')+'" role="button" aria-label="'+esc(b.title)+'" aria-pressed="'+chosen+'"><title>'+esc(b.title)+'</title><path class="edge-hit" d="'+edge+'"/><path d="'+edge+'" stroke="'+color[b.lens]+'" class="edge-visible"/></g>'}).join('');
 const nodes=Object.entries(coords).map(([id,[x,y]])=>'<g class="bridge-node '+(picked.has(id)?'picked ':'')+(active.has(id)?'active ':'muted ')+(focus===id?'focused':'')+'" data-focus="'+id+'" tabindex="0" role="button" aria-label="Filter to '+esc(labels[id])+'" aria-pressed="'+(focus===id)+'"><title>'+esc(byCase[id].title)+'</title><rect x="'+(x-77)+'" y="'+(y-19)+'" width="154" height="38" rx="12"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle">'+esc(labels[id])+'</text></g>').join('');
 svg.innerHTML='<desc>Edges are curated conceptual analogies only. Use the adjacent accessible controls for exact claims.</desc>'+edges+nodes;
 svg.querySelectorAll('[data-edge],[data-focus]').forEach(g=>{const action=()=>g.dataset.edge?selectBridge(g.dataset.edge):focusCase(g.dataset.focus);g.addEventListener('click',action);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action();const selector=g.dataset.edge?'[data-edge="'+g.dataset.edge+'"]':'[data-focus="'+g.dataset.focus+'"]';svg.querySelector(selector)?.focus()}})});
}
function caseCard(id,endpoint,detail){
 const c=byCase[id],p=[c,...(c.secondary||[])][endpoint||0]||c;
 const numbers=Number.isFinite(p.aVal)&&Number.isFinite(p.bVal)?'<div class="bridge-pair"><div><span>'+esc(p.a)+'</span><b>'+fmt(p.aVal)+' <small>'+esc(p.units)+'</small></b></div><span aria-hidden="true">→</span><div><span>'+esc(p.b)+'</span><b>'+fmt(p.bVal)+' <small>'+esc(p.units)+'</small></b></div></div>':'<div class="bridge-pair qualitative">No matched numeric endpoint</div>';
 return '<article class="bridge-case"><div class="kicker">'+esc(c.type)+'</div><h3>'+esc(labels[id])+'</h3><p>'+esc(detail)+'</p>'+numbers+'<p class="foot">'+esc(p.note||c.limit)+'</p><div class="bridge-card-links"><a href="'+esc(workbenchURL(id,endpoint))+'">Open this exact comparison ↓</a><a href="'+esc(c.source)+'">Original explorer ↗</a></div></article>';
}
function render(){
 let matches=available();if(!matches.some(b=>b.id===current?.id))current=matches[0]||null;
 $('bridge-lens').value=lens;$('bridge-focus').value=focus;
 $('bridge-select').innerHTML=matches.map(b=>'<option value="'+b.id+'">'+esc(b.title)+'</option>').join('');
 $('bridge-select').disabled=!matches.length;if(current)$('bridge-select').value=current.id;
 $('bridge-caption').textContent=matches.length+' of '+bridges.length+' reasoning bridges'+(focus==='all'?'':' · '+labels[focus]);
 $('bridge-links').innerHTML=matches.map(b=>'<button type="button" data-bridge="'+b.id+'" aria-pressed="'+(b.id===current?.id)+'"><i style="background:'+color[b.lens]+'"></i>'+esc(b.title)+'</button>').join('');
 $('bridge-links').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{selectBridge(b.dataset.bridge);$('bridge-links').querySelector('[data-bridge="'+b.dataset.bridge+'"]')?.focus()}));
 graph(matches);
 $('bridge-empty').hidden=!!current;$('bridge-copy').disabled=!current;$('bridge-export').disabled=!current;$('bridge-projects').hidden=!current;
 if(!current){$('bridge-insight').innerHTML='';return}
 const b=current;
 $('bridge-projects').href='research-connections.html?'+new URLSearchParams({from:keys[b.a],to:keys[b.b]})+'#connection-lab';
 $('bridge-insight').innerHTML='<div class="bridge-operator" style="--lens:'+color[b.lens]+'"><div class="kicker">'+esc(lenses[b.lens][0])+' · '+esc(b.operator)+'</div><h3>'+esc(b.title)+'</h3><p>'+esc(lenses[b.lens][1])+'</p><code>'+esc(b.math)+'</code></div><div class="bridge-cases">'+caseCard(b.a,b.aEndpoint,b.aDetail)+caseCard(b.b,b.bEndpoint,b.bDetail)+'</div><div class="bridge-test"><div><span>01 · TRANSFERABLE METHOD</span><h3>What can I carry over?</h3><p>'+esc(b.transfer)+'</p></div><div><span>02 · DECISIVE CHECK</span><h3>What would weaken the claim?</h3><p>'+esc(b.falsify)+'</p></div><div class="bridge-boundary"><span>03 · EVIDENCE BOUNDARY</span><h3>What does not carry over?</h3><p>'+esc(b.boundary)+'</p></div></div>';
}
$('bridge-lens').addEventListener('change',e=>{lens=e.target.value;render();if(current)updateURL()});
$('bridge-focus').addEventListener('change',e=>{focus=e.target.value;render();if(current)updateURL()});
$('bridge-select').addEventListener('change',e=>selectBridge(e.target.value));
$('bridge-copy').addEventListener('click',async()=>{if(!current)return;const u=new URL(location.href);u.searchParams.set('bridge',current.id);u.hash='bridges';try{await navigator.clipboard.writeText(u.href);$('bridge-copy').textContent='Copied ✓'}catch{$('bridge-copy').textContent='Copy the browser address'}});
$('bridge-export').addEventListener('click',()=>{if(!current)return;const b=current,record={bridge:b,evidence:[byCase[b.a],byCase[b.b]],note:'Curated analogy only; no pooled numerical comparisons, shared effect sizes, or causal links implied.'};const href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=href;a.download='research-evidence-bridge-'+b.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)});
render();
})();