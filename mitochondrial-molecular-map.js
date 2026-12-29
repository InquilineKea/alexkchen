import {pairStats} from './mitochondrial-pathway-core.js';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T=['cerebrum','cerebellum','brainstem','spinalcord','kidney','liver','heart','skeletalmuscle','adipose','smallintestine','largeintestine','stomach','testis','placenta'];
const labels={MOM:'Outer membrane',MIM:'Inner membrane',IMS:'Intermembrane space',Matrix:'Matrix',Membrane:'Membrane (unspecified)',unknown:'Unknown','MOM, IMS':'Outer membrane + IMS','Matrix, IMS':'Matrix + IMS','MOM, Matrix':'Outer membrane + matrix'};
const C=r=>r[5],P=r=>r[6].split('|').map(x=>x.trim().replace(/;$/,'')).filter(x=>x&&x.toLowerCase()!=='none'),D=r=>r[7]==='all 14'?T:r[7]==='none'||r[7]==='NA'?[]:r[7].split(',').map(s=>s.trim());
const hasComp=(r,c)=>!c|| (['MOM','MIM','IMS','Matrix'].includes(c)?C(r).split(', ').includes(c):C(r)===c);
const hasPath=(r,p)=>!p||p==='__none__'?!p||!P(r).length:P(r).some(x=>x===p||x.startsWith(p+' > '));
const hasTissue=(r,t)=>!t||t==='__none__'&&r[7]==='none'||t==='__na__'&&r[7]==='NA'||D(r).includes(t);
const unique=a=>[...new Set(a)], countBy=(rs,fn)=>{const m=new Map; for(const r of rs)for(const k of unique(fn(r)))m.set(k,(m.get(k)||0)+1); return [...m].sort((a,b)=>b[1]-a[1])};
const add=(el,value,label)=>{let o=document.createElement('option');o.value=value;o.textContent=label;el.append(o)};
let all=[],page=0,selected='OPA1',filtered=[],PAGE=42;
async function init(){
 const res=await fetch('mitocarta-molecular-data.json'); if(!res.ok)throw Error('HTTP '+res.status);
 const data=await res.json();all=data.rows;if(all.length!==1136||new Set(all.map(r=>r[0])).size!==1136)throw Error('Inventory integrity check failed');
 for(const comp of Object.keys(labels))add($('comp'),comp,labels[comp]);
 const paths=unique(all.flatMap(r=>P(r).flatMap(x=>{let a=x.split(' > ');return a.map((_,i)=>a.slice(0,i+1).join(' > '))}))).sort();
 for(const p of paths)add($('path'),p,p);add($('path'),'__none__','No pathway in source table');
 for(const t of T)add($('tissue'),t,t);add($('tissue'),'__none__','No detection in 14 tissues');add($('tissue'),'__na__','NA / not available');
 makeBars('comp-bars',countBy(all,r=>[C(r)]),labels,'comp');makeBars('path-bars',countBy(all,r=>P(r).map(x=>x.split(' > ')[0])).filter(x=>x[0]!=='none'),{},'path');
 for(const id of ['query','comp','path','tissue'])$(id).addEventListener(id==='query'?'input':'change',()=>{page=0;render()});
 $('clear').onclick=()=>{for(const id of ['query','comp','path','tissue'])$(id).value='';page=0;render()};
 $('prev').onclick=()=>{page=Math.max(0,page-1);render()};$('next').onclick=()=>{page++;render()};
 for(const e of document.querySelectorAll('[data-comp]')){const f=()=>{ $('comp').value=e.dataset.comp;page=0;render() };e.addEventListener('click',f);e.addEventListener('keydown',x=>{if(x.key==='Enter'||x.key===' '){x.preventDefault();f()}})}
 document.querySelectorAll('[data-path]').forEach(b=>b.onclick=()=>{const q=b.dataset.path.toLowerCase();const options=[...$('path').options].map(o=>o.value).filter(v=>v.toLowerCase().includes(q));const target=options.find(v=>v.split(' > ').at(-1).toLowerCase()===q)||options[0];if(target){$('path').value=target;page=0;render()}});
 const params=new URLSearchParams(location.search);const gene=params.get('gene');if(gene&&all.some(r=>r[0].toLowerCase()===gene.toLowerCase())){$('query').value=gene;selected=all.find(r=>r[0].toLowerCase()===gene.toLowerCase())[0]}
 render();
 initPathNetwork(paths);
}
function makeBars(id,items,names,filter){const max=items[0]?.[1]||1;$(id).innerHTML=items.map(([k,n])=>'<div class="bar"><button data-v="'+esc(k)+'">'+esc(names[k]||k)+'</button><i style="width:'+100*n/max+'%"></i><b>'+n+'</b></div>').join('');$(id).querySelectorAll('button').forEach(b=>b.onclick=()=>{$(filter).value=b.dataset.v;page=0;render()})}
function render(){let q=$('query').value.toLowerCase().trim(),comp=$('comp').value,path=$('path').value,t=$('tissue').value;filtered=all.filter(r=>(!q||r.join(' ').toLowerCase().includes(q))&&hasComp(r,comp)&&hasPath(r,path)&&hasTissue(r,t));let n=filtered.length;page=Math.min(page,Math.max(0,Math.ceil(n/PAGE)-1));let slice=filtered.slice(page*PAGE,(page+1)*PAGE);if(!filtered.some(r=>r[0]===selected))selected=slice[0]?.[0]||'';if(n&&!slice.some(r=>r[0]===selected))selected=slice[0][0];$('count').textContent=n+' matching genes · '+(n?page*PAGE+1:0)+'–'+Math.min((page+1)*PAGE,n);$('prev').disabled=page===0;$('next').disabled=(page+1)*PAGE>=n;
 $('rows').innerHTML=slice.map(r=>'<tr class="'+(r[0]===selected?'selected':'')+'"><td><button data-g="'+esc(r[0])+'" aria-pressed="'+(r[0]===selected)+'">'+esc(r[0])+'</button></td><td class="description-col">'+esc(r[1])+'</td><td>'+esc(labels[r[5]]||r[5])+'</td><td>'+esc(r[3])+'</td></tr>').join('');
 $('rows').querySelectorAll('button').forEach(b=>b.onclick=()=>{selected=b.dataset.g;render()});detail(all.find(r=>r[0]===selected))}
function detail(r){if(!r){$('symbol').textContent='No matching gene';for(const id of ['description','location','paths','ev','tissues','tissue-note','external','related'])$(id).innerHTML='';return}let [g,desc,syn,score,ev,comp,path,t]=r;
 $('symbol').textContent=g;$('description').innerHTML='<p>'+esc(desc)+'</p><p class="mini">'+esc(syn)+'</p>';
 $('location').innerHTML='<span class="badge">'+esc(labels[comp]||comp)+'</span> <span class="badge">Maestro '+esc(score)+'</span>';
 $('paths').innerHTML=P(r).map(x=>'<div class="path">'+esc(x)+'</div>').join('')||'No pathway assigned in retrieved table';
 $('ev').innerHTML=ev.split(',').map(x=>'<span class="badge">'+esc(x.trim())+'</span>').join('');
 const set=new Set(D(r));$('tissues').innerHTML=T.map(x=>'<span class="'+(t==='NA'?'na':set.has(x)?'yes':'')+'" title="'+(t==='NA'?'Unavailable':set.has(x)?'Detected':'Not reported detected')+'">'+esc(x)+'</span>').join('');
 $('tissue-note').textContent=t==='NA'?'NA in the source table; no detection status inferred.':set.size+' / 14 tissues reported detected by the source. Undetected does not mean absent.';
 const ncbi=syn.match(/gene:(\d+)/)?.[1];const uniprot=syn.split(',').map(x=>x.trim()).find(x=>/^(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})$/.test(x));
 $('external').innerHTML=(ncbi?'<a href="https://www.ncbi.nlm.nih.gov/gene/'+ncbi+'">NCBI Gene ↗</a>':'')+(uniprot?'<a href="https://www.uniprot.org/uniprotkb/'+uniprot+'/entry">UniProt ↗</a>':'')+'<a href="mitochondrial-molecular-map.html?gene='+encodeURIComponent(g)+'">Permalink</a>';
 let ps=P(r).join(' ').toLowerCase(), links=[];
 if(ps.includes('fusion')||ps.includes('fission')||ps.includes('contact')||ps.includes('cristae'))links.push(['mitochondrial-living-network.html','Watch the network change'],['mitochondrial-interior.html','Explore the crista architecture']);
 if(ps.includes('oxphos')||ps.includes('electron carriers')||ps.includes('coenzyme q'))links.push(['mitochondrial-atlas.html#energy','Respiratory chain & proton motive force']);
 if(ps.includes('calcium')||ps.includes('transport'))links.push(['mitochondrial-atlas.html#ions','Ion electrochemical direction lab']);
 if(ps.includes('mitophagy')||ps.includes('autophagy')||ps.includes('surveillance'))links.push(['mitochondrial-multiverse.html#assays','Mitophagy and turnover measurements']);
 if(ps.includes('ros')||ps.includes('glutathione')||ps.includes('detox'))links.push(['mitochondrial-atlas.html#flashes','Redox and signal interpretation'],['https://inquilinekea.github.io/biomolecule-atlas/','Biomolecule Atlas']);
 if(!links.length)links.push(['mitochondrial-atlas.html','Mitochondrial architecture & pathways']);
 $('related').innerHTML='<h3>Follow the mechanism</h3><div class="action">'+links.map(([u,n])=>'<a href="'+u+'">'+n+' →</a>').join('')+'</div><p class="mini">Links are topic-based navigation, not proof of individual causal effects.</p>';
}

const MAJOR=[["Metabolism","MET"],["Mitochondrial central dogma","DNA/RNA"],["OXPHOS","OXPHOS"],["Mitochondrial dynamics and surveillance","DYN"],["Protein import, sorting and homeostasis","PROT"],["Small molecule transport","TRANS"],["Signaling","SIG"]];
let pairA='Small molecule transport',pairB='Signaling';
function initPathNetwork(paths){
 for(const [a] of MAJOR){add($('pair-a'),a,a);add($('pair-b'),a,a)}
 for(const p of paths.filter(p=>!MAJOR.some(([a])=>a===p))){add($('pair-a'),p,p);add($('pair-b'),p,p)}
 for(const [c,n] of Object.entries(labels))add($('pair-compgroup'),'comp:'+c,n);
 for(const t of T)add($('pair-tissuegroup'),'tissue:'+t,t);
 $('pair-a').value=pairA;$('pair-b').value=pairB;
 $('pair-category-legend').innerHTML=MAJOR.map(([a,b])=>'<span><strong>'+esc(b)+'</strong> '+esc(a)+'</span>').join('');
 for(const id of ['pair-metric','pair-a','pair-b','pair-scope','pair-list'])$(id).addEventListener('change',renderPathNetwork);
 renderPathNetwork();
}
function renderPathNetwork(){
 let a=$('pair-a').value,b=$('pair-b').value,s=$('pair-scope').value,view=$('pair-metric').value;
 const rows=s.startsWith('comp:')?all.filter(r=>hasComp(r,s.slice(5))):s.startsWith('tissue:')?all.filter(r=>D(r).includes(s.slice(7))):all;
 const data=MAJOR.map(([x])=>MAJOR.map(([y])=>pairStats(rows,x,y)));
 const max=Math.max(1,...data.flatMap((items,i)=>items.filter((_,j)=>i!==j).map(r=>view==='count'?r.both.length:(r.jaccard||0)*100)));
 let html='<div class="axis">A ↓ B →</div>'+MAJOR.map(([name,short])=>'<div class="axis" title="'+esc(name)+'">'+esc(short)+'</div>').join('');
 data.forEach((r,i)=>{html+='<div class="axis" title="'+esc(MAJOR[i][0])+'">'+esc(MAJOR[i][1])+'</div>';
 r.forEach((v,j)=>{let n=view==='count'?v.both.length:(v.jaccard==null?null:v.jaccard*100),alpha=i===j?.60:.12+.82*Math.min(1,(n||0)/max), label= view==='count'?String(n):n===null?'—':n.toFixed(1)+'%';
 let active=a===MAJOR[i][0]&&b===MAJOR[j][0];html+='<button style="background:rgba(51,154,151,'+alpha+');color:#f1fff9" data-i="'+i+'" data-j="'+j+'" aria-pressed="'+active+'" aria-label="'+esc(MAJOR[i][0]+' and '+MAJOR[j][0]+': '+label)+'" title="'+esc(MAJOR[i][0]+' × '+MAJOR[j][0]+'; '+v.both.length+' shared genes')+'">'+label+'</button>';});});
 $('pair-matrix').innerHTML=html;
 $('pair-matrix').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{$('pair-a').value=MAJOR[+btn.dataset.i][0];$('pair-b').value=MAJOR[+btn.dataset.j][0];renderPathNetwork()});
 const r=pairStats(rows,a,b),n=r.both.length,percent=x=>x==null?'—':(x*100).toFixed(1)+'%';
 $('pair-result').textContent=n+' shared genes · '+rows.length+' inventory genes in selected scope';
 const parts=[{name:'A only',n:r.onlyA.length,color:'#68ccb9'},{name:'Both',n:r.both.length,color:'#f4c67f'},{name:'B only',n:r.onlyB.length,color:'#9fa9ef'}];
 $('pair-partition').innerHTML=parts.map(p=>'<span style="width:'+(r.union?100*p.n/r.union:0)+'%;background:'+p.color+'" title="'+p.name+': '+p.n+'"></span>').join('');
 $('pair-key').innerHTML=parts.map(p=>'<span><i style="background:'+p.color+'"></i>'+p.name+' '+p.n+'</span>').join('')+'<span>Neither '+r.neither+'</span>';
 $('pair-metrics').innerHTML=[['A total',r.a],['B total',r.b],['Jaccard',percent(r.jaccard)],['A in B',percent(r.fractionA)],['B in A',percent(r.fractionB)],['Independent expected',r.expected==null?'—':r.expected.toFixed(1)]].map(([label,value])=>'<div><b>'+esc(value)+'</b><span>'+esc(label)+'</span></div>').join('');
 const nested=a===b||a.startsWith(b+' > ')||b.startsWith(a+' > ');
 $('pair-caveat').textContent=nested?'These labels are identical or hierarchically nested, so overlap is expected by construction, not an independent association.': 'Jaccard = shared ÷ union. “A in B” and “B in A” use different denominators. Expected overlap = |A| × |B| ÷ selected scope size; the source has curated annotations, not an independent random sample.';
 const selection=r[$('pair-list').value];
 $('pair-genes').innerHTML=selection.length?selection.map(x=>'<button data-gene="'+esc(x[0])+'">'+esc(x[0])+'</button>').join(''):'<span class="mini">No genes in this set for the selected scope.</span>';
 $('pair-genes').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{for(const id of ['comp','path','tissue'])$(id).value='';selected=btn.dataset.gene;$('query').value=selected;page=0;render();$('genes').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})});
}

init().catch(e=>{$('count').textContent='Could not load the published inventory: '+e.message;$('count').className='error'});
