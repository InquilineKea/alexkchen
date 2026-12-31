import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=n=>readFileSync(new URL(n,import.meta.url),'utf8');
const html=file('scientific-reasoning-atlas.html'), evidence=JSON.parse(file('research-evidence.json')),graph=JSON.parse(file('research-evidence-bridges.json'));
// The bridge buttons open research-connections.html?from=<key>&to=<key>, so the keys have to exist there.
const projects=JSON.parse(file('research-connections.html').match(/<script id="project-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const embedded=id=>JSON.parse(html.match(new RegExp('<script id="'+id+'" type="application/json">([\\s\\S]*?)</script>'))[1]);
assert.deepEqual(embedded('bridge-data'),graph);
assert.deepEqual(embedded('evidence-data'),evidence);
assert.equal(graph.bridges.length,14);
assert.equal(new Set(graph.bridges.map(b=>b.id)).size,14);
assert.equal(new Set(graph.bridges.flatMap(b=>[b.a,b.b])).size,evidence.length);
assert.equal(new Set(graph.bridges.map(b=>[b.a,b.b].sort().join('|'))).size,14);
assert.equal(Object.keys(graph.lenses).length,5);
for(const b of graph.bridges){
 assert.ok(b.transfer&&b.falsify&&b.boundary&&b.math&&graph.lenses[b.lens]);
 for(const side of ['a','b']){
  const item=evidence.find(x=>x.id===b[side]);assert.ok(item);
  assert.ok(projects[graph.keys[item.id]],graph.keys[item.id]);
  assert.ok((b[side+'Endpoint']||0)<=(item.secondary||[]).length);
  assert.ok(item.source.startsWith('https://'));
 }
}
assert.equal((html.match(/id="record-/g)||[]).length,evidence.length);
for(const name of ['research-evidence.js','research-evidence-bridges.js'])new Function(file(name));
console.log('Validated 14 distinct curated bridges, all 11 evidence cards and five lenses, embedded/exported data equivalence, project keys, endpoints and scripts.');

assert.match(html,/src="research-evidence\.js\?v=3"/);
assert.match(html,/src="research-evidence-bridges\.js\?v=3"/);
function mockEntry(query){
 const ids=Object.create(null);
 for(const [,id] of html.matchAll(/id="([a-zA-Z0-9_-]+)"/g)){
  ids[id]={id,value:'',hidden:false,innerHTML:'',textContent:'',parentElement:{},
   querySelectorAll(){return []},querySelector(){return null},setAttribute(){},
   addEventListener(name,fn){this[name]=fn}};
 }
 ids['evidence-data'].textContent=JSON.stringify(evidence);
 ids['bridge-data'].textContent=JSON.stringify(graph);
 const location={href:'https://thealexkchen.github.io/scientific-reasoning-atlas.html'+query,
  get search(){return new URL(this.href).search},get pathname(){return new URL(this.href).pathname},get hash(){return new URL(this.href).hash}};
 const initial=location.href;
 const caseButtons=evidence.map(x=>({dataset:{case:x.id},setAttribute(){}}));
 const document={getElementById:id=>ids[id],querySelectorAll:()=>caseButtons,createElement:()=>({click(){}})};
 const history={replaceState(_a,_b,u){location.href=new URL(String(u),location.href).href}};
 for(const script of ['research-evidence.js','research-evidence-bridges.js']){
  new Function('document','location','history','URLSearchParams','URL','navigator',file(script))(document,location,history,URLSearchParams,URL,{});
 }
 assert.equal(location.href,initial,'initial rendering must not rewrite or strip query parameters');
 return {ids,location,caseButtons};
}
const bridgeOnly=mockEntry('?bridge=buffering#bridges');
assert.equal(bridgeOnly.ids['bridge-select'].value,'buffering');
assert.match(bridgeOnly.ids['bridge-insight'].innerHTML,/Nonadditivity depends on background/);
const both=mockEntry('?case=fas&endpoint=1&bridge=denominator&source=guide#workbench');
assert.equal(both.ids.endpoint.value,'1');
assert.equal(both.ids['bridge-select'].value,'denominator');
assert.match(both.ids.readout.innerHTML,/0\.13624%/);
both.ids['bridge-select'].change({target:{value:'observation'}});
let u=new URL(both.location.href);
assert.equal(u.searchParams.get('case'),'fas');
assert.equal(u.searchParams.get('endpoint'),'1');
assert.equal(u.searchParams.get('bridge'),'observation');
assert.equal(u.searchParams.get('source'),'guide');
both.caseButtons.find(x=>x.dataset.case==='brain').onclick();
u=new URL(both.location.href);
assert.equal(u.searchParams.get('case'),'brain');
assert.equal(u.searchParams.get('endpoint'),null);
assert.equal(u.searchParams.get('bridge'),'observation');
assert.equal(u.searchParams.get('source'),'guide');
both.ids.endpoint.value='1';both.ids.endpoint.onchange();
u=new URL(both.location.href);
assert.equal(u.searchParams.get('endpoint'),'1');
assert.equal(u.searchParams.get('bridge'),'observation');
assert.equal(mockEntry('?case=ev#workbench').ids['bridge-select'].value,'path-fate');
assert.equal(mockEntry('#bridges').ids['bridge-select'].value,'path-fate');
console.log('Deep link regression: read-only initialization; bridge, case, endpoint and unrelated parameters preserved across user actions.');

const factorial=mockEntry('?case=fas&endpoint=2&bridge=buffering#workbench');
const fp=evidence.find(x=>x.id==='fas').secondary[1];
assert.equal(fp.corners.length,4);
const [y00,y10,y01,y11]=fp.corners.map(x=>x.value);
assert.ok(Math.abs(fp.aVal-(y10+y01-y00))<1e-10);
assert.ok(Math.abs(fp.bVal-y11)<1e-10);
assert.ok(Math.abs((fp.bVal-fp.aVal)-(-6.7665065))<1e-10);
assert.match(factorial.ids.readout.innerHTML,/Conditional J/);
assert.match(factorial.ids.readout.innerHTML,/-6\.7665/);
assert.match(factorial.ids.chart.innerHTML,/00011110100/);
assert.equal(factorial.ids.eps.parentElement.hidden,false);
factorial.ids.eps.value='100';factorial.ids.eps.oninput();
assert.match(factorial.ids.readout.innerHTML,/Includes zero/);
assert.equal(graph.bridges.find(x=>x.id==='buffering').aEndpoint,2);
console.log('Exact FAS four-corner factorial: values, residual, slider and deep link verified.');
