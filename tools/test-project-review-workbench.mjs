// Run: node tools/test-project-review-workbench.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('project-review-workbench.html'), data=JSON.parse(read('data/project-review-workbench.json'));
const embedded=JSON.parse(html.match(/<script id="review-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(embedded,data);
const urls=new Set(data.records.map(r=>new URL(r.url).href));
assert.equal(urls.size,data.records.length);
assert.equal(data.prototypes.length,15);
assert.equal(data.records.filter(r=>r.prototype).length,19);
for(const p of data.prototypes){assert.ok(p.status.includes('not run'));for(const u of p.targets)assert.ok(urls.has(new URL(u).href),u);for(const f of ['human','provenance','boundary','task','pass','reverse','source'])assert.ok(p[f],p.id+': '+f)}
// One review link per project and per atlas page in the index, so adding an entry does not break this.
const index=JSON.parse(read('project-index.json')), entries=index.projects.length+index.atlases.flatMap(g=>g.pages).length;
for(const [path,count] of [['atlas-index.html',100],['project-index.html',entries]]){
 const source=read(path), links=[...source.matchAll(/project-review-workbench\.html\?project=([^"'<>\s]+)/g)].map(m=>decodeURIComponent(m[1]));
 assert.equal(links.length,count,path);for(const u of links)assert.ok(urls.has(new URL(u).href),u);
}
const script=html.match(/<script>\n"use strict";([\s\S]*?)<\/script>/)[1];
new Function(script); // syntax check, not a browser interaction
const criteria=script.match(/const criteria=\[[\s\S]*?\];/)[0];
const gate=script.match(/function gateState\(v\)\{[\s\S]*?\nfunction readForm/)[0].replace(/\nfunction readForm$/,'');
const fn=new Function(criteria+';const safeText=x=>typeof x==="string"?x:"";'+gate+';return {criteria,gateState}')();
const full={checks:Object.fromEntries(fn.criteria.map(c=>[c[0],'pass'])),claim:'claim',claimType:'model',question:'question',choice:'unrecorded',evidence:'source',observed:'result',reversal:'counterexample'};
assert.equal(fn.gateState({}).ready,false);assert.equal(fn.gateState(full).ready,true);
for(const c of fn.criteria){assert.equal(fn.gateState({...full,checks:{...full.checks,[c[0]]:'problem'}}).ready,false);assert.equal(fn.gateState({...full,checks:{...full.checks,[c[0]]:'unchecked'}}).ready,false);assert.equal(fn.gateState({...full,checks:{...full.checks,[c[0]]:'partial'}}).ready,false)}
for(const f of ['claim','claimType','question','choice','evidence','observed','reversal'])assert.equal(fn.gateState({...full,[f]:''}).ready,false);
console.log('Catalog uniqueness, '+(100+entries)+' directory links, 15 proposals, embedded JSON, JS syntax and 27 local decision-gate fixtures passed.');
