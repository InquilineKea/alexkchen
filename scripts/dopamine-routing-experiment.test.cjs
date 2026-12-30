const assert=require('node:assert/strict');
const route=require('../assets/dopamine-routing-experiment.js');
const a=route(1,2,.8,.2), b=route(1,2,.2,.8);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
near(a.pool,b.pool); near(a.fluxes[0],b.fluxes[0]); near(b.fluxes[2],4*a.fluxes[2]);
let n=0;
for(const J of [0,.1,1,3]) for(const v of [0,.05,2,4]) for(const m of [0,.2,.8,4]) for(const o of [.05,.2,.8,4]){
 const r=route(J,v,m,o); near(r.shares.reduce((x,y)=>x+y,0),1); near(r.residual,0); assert.ok(r.pool>=0); assert.ok(r.fluxes.every(x=>x>=0)); n++;
}
for(const p of [[1,0,0,0],[1,-1,1,1],[NaN,1,1,1]]) assert.throws(()=>route(...p),RangeError);
console.log('Matched-capture identity and '+n+' flux cases passed; invalid inputs rejected.');
