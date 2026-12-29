import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=n=>readFileSync(new URL(n,import.meta.url),'utf8');
const html=file('research-evidence.html'), evidence=JSON.parse(file('research-evidence.json')),graph=JSON.parse(file('research-evidence-bridges.json')), projects=JSON.parse(file('project-index.json'));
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
  assert.ok(projects.projects.some(p=>p.key===graph.keys[item.id]));
  assert.ok((b[side+'Endpoint']||0)<=(item.secondary||[]).length);
  assert.ok(item.source.startsWith('https://'));
 }
}
assert.equal((html.match(/id="record-/g)||[]).length,evidence.length);
for(const name of ['research-evidence.js','research-evidence-bridges.js'])new Function(file(name));
console.log('Validated 14 distinct curated bridges, all 11 evidence cards and five lenses, embedded/exported data equivalence, project keys, endpoints and scripts.');
