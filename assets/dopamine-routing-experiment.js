(function(root){
'use strict';
function route(J,v,m,o){
  if (![J,v,m,o].every(Number.isFinite) || J<0 || [v,m,o].some(k=>k<0) || v+m+o<=0) throw new RangeError('Nonnegative finite rates with positive total clearance required');
  const total=v+m+o, pool=J/total, fluxes=[v,m,o].map(k=>k*pool);
  return {pool,fluxes,shares:[v,m,o].map(k=>k/total),residual:J-fluxes.reduce((a,b)=>a+b,0)};
}
if(typeof module==='object' && module.exports) module.exports=route;
if(!root || !root.document) return;
const d=root.document, ids=['in','v','m','o'], base=route(1,2,.8,.2), presets={baseline:[1,2,.8,.2],low:[1,.3,.8,.2],mao:[1,2,3,.2],same:[1,2,.2,.8]};
const get=id=>d.getElementById('route-'+id);
function update(){
  const vals=ids.map(id=>Number(get(id).value));
  ids.forEach((id,i)=>get(id+'-val').textContent=vals[i].toFixed(2));
  const r=route(...vals);
  get('pool').textContent=r.pool.toFixed(3);
  ['store','mao','ox'].forEach((id,i)=>{
    get(id).textContent=r.fluxes[i].toFixed(3);
    const change=(r.fluxes[i]/base.fluxes[i]-1)*100;
    get(id+'-delta').textContent=(change>=0?'+':'')+change.toFixed(1)+'% vs baseline';
    get('now-bar').children[i].style.width=(r.shares[i]*100)+'%';
  });
  get('now-bar').setAttribute('aria-label',r.shares.map((s,i)=>['Capture','MAO','Oxidation'][i]+' '+(s*100).toFixed(1)+'%').join(', '));
  get('balance').textContent='Steady-state flux balance residual: '+Math.abs(r.residual).toExponential(2)+' amount/s. Values are hypothetical.';
}
ids.forEach(id=>get(id).addEventListener('input',update));
d.querySelectorAll('[data-route-preset]').forEach(btn=>btn.addEventListener('click',()=>{
  const values=presets[btn.dataset.routePreset]; if(!values)return;
  ids.forEach((id,i)=>get(id).value=values[i]); update();
}));
update();
})(typeof window==='undefined'?null:window);
