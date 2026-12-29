export const R=8.314462618,F=96485.33212;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function energetics(v,pH,T,nadh,hcost){
 const mv=v+1000*2.303*R*(T+273.15)/F*pH;
 const h=6+4*nadh;
 return {mv,h,atp:h/hcost,kj:mv/1000*F/1000,energy:h*mv/1000*F/1000};
}
export function ionEnergy(cin,cout,z,v,T){
 return (R*(T+273.15)*Math.log(cin/cout)-z*F*v/1000)/1000;
}
export function heat(power,rMicron,k){
 return power/(4*Math.PI*k*rMicron*1e-6);
}
export function cristaStep(a,{drive=1,leak=.15,couple=.2,pulse=-1,flash=0,dt=.08}={}){
 return a.map((v,i)=>clamp(v+dt*(.7*drive*(185-v)-leak*v+couple*((a[i-1]??v)+(a[i+1]??v)-2*v)-(pulse===i?80*flash:0)),0,200));
}
export function componentStats(nodes,edges){
 const ids=new Set(nodes); const adj=new Map(nodes.map(n=>[n,[]])); for(const [a,b] of edges){if(ids.has(a)&&ids.has(b)){adj.get(a).push(b);adj.get(b).push(a)}}
 const seen=new Set(),sizes=[];for(const x of nodes){if(seen.has(x))continue;const queue=[x];seen.add(x);let n=0;while(queue.length){let k=queue.pop();n++;for(const j of adj.get(k)){if(!seen.has(j)){seen.add(j);queue.push(j)}}}sizes.push(n)}
 return {components:sizes.length,largest:sizes.length?Math.max(...sizes):0,fraction:nodes.length?Math.max(...sizes)/nodes.length:0,sizes};
}
export function rng(seed){let s=seed>>>0;return()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296}}
