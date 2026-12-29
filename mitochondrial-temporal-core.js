/* Finite-horizon temporal graph reachability; synchronous one-hop steps.
   A token may wait at its current node. All nodes persist in the teaching network. */
(function(root){
'use strict';
function parse(e){return typeof e==='string'?e.split(',').map(Number):e}
function reach(N,frames,source){
 if(!Number.isInteger(source)||source<0||source>=N)throw new RangeError('Invalid source');
 let seen=new Set([source]),trace=[];
 const union=new Set();
 for(const es of frames){
  const next=new Set(seen);
  for(const e of es){const [a,b]=parse(e);if(a<0||b<0||a>=N||b>=N||!Number.isInteger(a)||!Number.isInteger(b))throw new RangeError('Invalid edge');if(a===b)continue;
   union.add(Math.min(a,b)+','+Math.max(a,b));
   if(seen.has(a))next.add(b);
   if(seen.has(b))next.add(a);
  }
  seen=next;trace.push(seen.size);
 }
 const adj=Array.from({length:N},()=>[]);
 for(const e of union){let[a,b]=parse(e);adj[a].push(b);adj[b].push(a)}
 const stat=new Set([source]),q=[source];for(let i=0;i<q.length;i++)for(const b of adj[q[i]])if(!stat.has(b)){stat.add(b);q.push(b)}
 return {seen,stat,trace};
}
root.MitoTemporal={reach};
})(typeof window==='undefined'?globalThis:window);
