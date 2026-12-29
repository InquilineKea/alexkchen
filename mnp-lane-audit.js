'use strict';
const $=id=>document.getElementById(id);
const scores=[...document.querySelectorAll('.labscore')];
const map=new Map(data.map(r=>[r[0],r]));
const rows=[...$('registrybody').querySelectorAll('tr')];
function scoreVector(s){return {tas:s.reduce((a,b)=>a+b,0),zeros:s.filter(v=>v===0).length,product:s.reduce((a,b)=>a*b,1)}}
function renderLab(){const s=scores.map(x=>Number(x.value));const a=scoreVector(s);const reference=map.get($('preset').value);const delta=reference?a.tas-reference[2]:a.tas-28;$('labresult').textContent=a.tas+'/28 · '+a.zeros+' zero'+(a.zeros===1?'':'s')+' · product '+a.product.toLocaleString()+' · '+(delta>=0?'+':'')+delta+' vs starting example. '+(a.zeros?'Fails the nonzero screen.':'No zeros in this hypothetical scorecard.')}
function reset(){const reference=map.get($('preset').value);scores.forEach((x,i)=>x.value=reference?reference[1][i]:2);renderLab()}
$('preset').addEventListener('change',reset);$('reset').addEventListener('click',reset);scores.forEach(x=>x.addEventListener('change',renderLab));
document.querySelectorAll('[data-preset]').forEach(el=>el.addEventListener('click',()=>{$('preset').value=el.dataset.preset;reset();$('lab').scrollIntoView({behavior:'smooth'});$('preset').focus({preventScroll:true})}));
function filtered(){const query=$('query').value.trim().toLowerCase(),filter=$('filter').value,sort=$('sort').value;return rows.filter(r=>{let a=Number(r.dataset.tas),z=Number(r.dataset.z);return r.textContent.toLowerCase().includes(query)&&(filter==='all'||filter==='flag'&&a>14&&z<=2||filter==='one'&&z===1||filter==='top'&&a>=21&&z<=2)}).sort((a,b)=>sort==='name'?a.dataset.id.localeCompare(b.dataset.id):sort==='zeros'?Number(a.dataset.z)-Number(b.dataset.z)||Number(b.dataset.tas)-Number(a.dataset.tas):Number(b.dataset.tas)-Number(a.dataset.tas)||Number(a.dataset.z)-Number(b.dataset.z))}
function update(){const active=filtered();rows.forEach(r=>r.hidden=true);active.forEach(r=>{r.hidden=false;$('registrybody').append(r)});$('count').textContent=active.length+' of '+rows.length+' datasets'}
['query','filter','sort'].forEach(id=>$(id).addEventListener(id==='query'?'input':'change',update));
$('csv').addEventListener('click',()=>{const quote=s=>'"'+String(s).replace(/"/g,'""')+'"';const line=a=>a.map(quote).join(',');const content=[line(['Dataset',...criteria,'TAS','Zeros']),...filtered().map(el=>{const r=map.get(el.dataset.id);return line([r[0],...r[1],r[2],r[3]])})].join('\n');const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='lane-2026-scorecards-filtered.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
reset();update();