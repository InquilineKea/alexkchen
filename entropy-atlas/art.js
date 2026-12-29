const $=s=>document.getElementById(s), tau=Math.PI*2, {sin,cos,abs,sqrt,exp,PI,min,max}=Math;
const clamp=(v,l,h)=>max(l,min(v,h));
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function circ(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()}
function line(c,x,y,u,v){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function glow(c,x,y,r,color,amt=1){
 let p=c.createRadialGradient(x,y,0,x,y,r);
 p.addColorStop(0,color+'5a');p.addColorStop(.48,color+'20');p.addColorStop(1,color+'00');
 c.save();c.globalAlpha*=amt;c.fillStyle=p;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
const cache=new Map();
function sculpture(type,color){
 let key=type+color;if(cache.has(key))return cache.get(key);
 const pic=document.createElement('canvas');pic.width=pic.height=640;const c=pic.getContext('2d');
 c.scale(3.2,3.2);c.translate(100,100);c.lineJoin='round';c.lineCap='round';
 let R=rng(type+219);glow(c,0,0,100,color,.43);
 c.globalCompositeOperation='lighter';
 function path(points,a,w,col=color,closed=false){
  c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));if(closed)c.closePath();
  c.globalAlpha=a;c.lineWidth=w;c.strokeStyle=col;c.stroke();
 }
 function sweep(N,M,func,weight=1,strength=.5,closed=false){
  for(let i=0;i<N;i++){
   const u=i/(closed?N:N-1),points=[];
   for(let j=0;j<=M;j++)points.push(func(u,j/M));
   path(points,(.7+.29*cos(u*13+1))*strength,weight,color,closed);
  }
 }
 if(type===-1){
  c.rotate(-.42);
  for(let layer=0;layer<2;layer++){
   c.save();c.rotate(layer*1.68);
   const f=(u,v)=>{
    const t=v*tau,s=u*tau,a=t+.4*sin(s+2*t),r=(57+21*cos(s+t*2)+3*sin(s*3-t));
    const x=r*cos(a),y=r*sin(a)*.73+22*sin(s+t*2)+6*sin(t*3+s);
    return [x,y];
   };
   sweep(85,184,f,.66,layer?.21:.44,true);
   for(let i=0;i<4400;i++){
    let [x,y]=f(R(),R());c.globalAlpha=.09+R()**3*.7;circ(c,x,y,R()**4*.75+.2,color)
   }
   c.restore();
  }
  c.globalAlpha=1;
 }else if(type===0){
  c.rotate(-.23);
  for(let i=0;i<43;i++){
   let a=i/42*PI, p=[];
   for(let j=0;j<=150;j++){
    let t=j/150*tau,x=74*cos(t),y=74*sin(t)*cos(a),z=74*sin(t)*sin(a);
    p.push([x*cos(.44)-z*sin(.44),y*.96+.18*z])
   }
   path(p,.31+.17*sin(a*5),1.2)
  }
  c.rotate(1.5);sweep(14,95,(u,v)=>[73*sin(tau*v),73*cos(tau*v)*cos(u*PI)],.85,.3,true);
 }else if(type===1){
  c.rotate(-.12);
  sweep(53,140,(u,v)=>{let a=u*tau,t=v*tau,r=58+19*cos(5*t+a)+4*cos(9*t-a);return [r*cos(t),r*sin(t)*.86+9*sin(a+4*t)]},1.25,.55,true)
 }else if(type===2){
  c.rotate(-.23);
  let x=.1,y=.7,z=2;let pt=[];
  for(let i=0;i<13100;i++){
   const dt=.006;
   [x,y,z]=[x+dt*10*(y-x),y+dt*(x*(28-z)-y),z+dt*(x*y-(8/3)*z)];
   if(i>700){pt.push([x*4.18,(26-z)*3.16]);if(pt.length>=111){path(pt,.24+R()*.22,1.1);pt=[pt.at(-1)]}}
  }
 }else if(type===3){
  c.rotate(.15);
  for(let i=0;i<34;i++){
   let a=i*tau/34,points=[];
   for(let j=0;j<=270;j++){
    let t=j/270*tau,r=47+20*cos(3*t)+11*cos(a+3*t);
    points.push([r*cos(2*t)+7*sin(a+3*t),r*sin(2*t)+9*sin(a)])
   }
   path(points,.27+.13*cos(a),1.13)
  }
 }else if(type===4){
  let cube=(t)=>{
   let points=[];for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1]){
    let s=24+24*t,a=.38+t*.78,h=x*sin(a)+z*cos(a);points.push([s*(x*cos(a)-z*sin(a)),s*(y*.85-h*.49)])
   }return points
  };
  let last=cube(0),first=last;
  for(let i=0;i<=13;i++){
   let p=cube(i/13);
   p.forEach(([x,y],j)=>{[1,2,4].forEach(k=>{if(!(j&k))path([p[j],p[j^k]],i%13?.28:.9,i%13?.98:1.7)});
    if(i){path([last[j],p[j]],.82,1.2)}
    if(i===13||!i){c.globalAlpha=1;circ(c,x,y,2.4,color)}
   });last=p
  }
 }else if(type===5){
  const surface=(u,v)=>{let x=2*u-1,y=2*v-1;return [(x-y)*42,20*(x+y)-31*sin(2.8*x+.4)*cos(2.6*y)]};
  c.rotate(-.10);sweep(36,64,surface,1.2,.7);sweep(27,50,(u,v)=>surface(v,u),1.15,.57);
 }else if(type===6){
  c.rotate(.15);
  for(let j=0;j<21;j++){
   let a=tau*j/21,points=[];
   for(let k=0;k<100;k++){
    let t=k/99*tau,r=47+30*cos(t);
    points.push([r*cos(a+.55*sin(t)),r*sin(a+.55*sin(t))])
   }path(points,.48,1.15)
  }
  for(let i=0;i<412;i++){let t=i*2.399963,r=sqrt(i/412)*78;c.globalAlpha=.72;circ(c,r*cos(t),r*sin(t),.65+r/118,color)}
 }else{
  c.rotate(-.60);
  sweep(45,115,(u,v)=>{let a=tau*u,t=tau*v;return [68*cos(t)+11*sin(a+3*t),37*sin(2*t)+19*cos(a+t)]},1.15,.51,true);
 }
 c.globalAlpha=1;cache.set(key,pic);return pic
}
function drawArt(c,x,y,r,type,color,selected=false){
 c.save();glow(c,x,y,r*2.05,color,selected?.55:.32);
 if(selected){
   c.beginPath();c.arc(x,y,r*1.08,0,tau);c.strokeStyle=color+'4b';c.lineWidth=.9;c.stroke();
   c.setLineDash([1,4]);c.beginPath();c.arc(x,y,r*1.16,0,tau);c.strokeStyle=color+'96';c.stroke();c.setLineDash([]);
   for(let i=0;i<4;i++){let a=i*PI/2+.33;c.beginPath();c.arc(x,y,r*1.08,a,a+.22);c.strokeStyle=color+'cc';c.lineWidth=1.6;c.stroke();circ(c,x+r*1.08*cos(a),y+r*1.08*sin(a),2,color)}
 }
 c.drawImage(sculpture(type,color),x-r*1.2,y-r*1.2,r*2.4,r*2.4);c.restore()
}
function initC(canvas){
 let d=min(2.5,window.devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight;
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 let c=canvas.getContext('2d');c.scale(d,d);return [c,w,h];
}
function cardArt(canvas,seq){
 let [c,w,h]=initC(canvas);if(w<1)return;
 let rnd=rng(7123);
 for(let j=0;j<w*.75;j++){c.globalAlpha=rnd()*.32;circ(c,w*rnd(),h*rnd(),rnd()+.3,'#b7d4e8')}
 c.globalAlpha=1;
 let n=seq.length;
 seq.forEach((t,i)=>{let x=w/2+(i-(n-1)/2)*min(w/n,112),y=h/2,col=t===-1?mint:groups[t][2];
 if(i){c.strokeStyle=col+'66';line(c,x-min(w/n,112)+28,y,x-28,y)}
 drawArt(c,x,y,n===1?51:n===2?43:34,t,col)})
}
const positions=[[.146,.485],[.218,.208],[.492,.144],[.774,.215],[.852,.486],[.77,.755],[.50,.83],[.22,.759]];
const moons=[
 [[.060,.363,1],[.228,.41,1],[.09,.601,1]],
 [[.108,.24,-1],[.204,.104,1],[.302,.308,1]],
 [[.414,.233,-1],[.60,.089,1],[.543,.278,1]],
 [[.872,.135,1],[.80,.335,-1],[.917,.274,1]],
 [[.77,.418,-1],[.93,.389,1],[.90,.623,-1]],
 [[.682,.659,-1],[.789,.872,-1],[.887,.724,1]],
 [[.421,.703,-1],[.622,.848,1],[.399,.913,-1]],
 [[.2,.628,1],[.103,.788,-1],[.266,.869,1]]
];
function shortName(s){return ({'Schrödinger bridge':'Schrödinger bridge','Common subexpression elimination':'Common subexpression','Maximum epiplexity swarm agent':'Epiplexity swarm','Maximum epiplexity RL':'Epiplexity RL','Maximum sparsity RL':'Sparsity RL','Adaptive mechanical network':'Adaptive mechanics','High-surplexity learner':'High-surplexity learner','Protected latent diversity':'Latent diversity','Loop invariant motion':'Loop invariants','Active information storage':'Active information storage'})[s]||s}
let state={page:'map',id:H,domain:-1,zoom:1,x:0,y:0,trail:null,step:0,lab:0,showSide:true,showNames:true,showCross:true,showPoints:true,batch:0};
let plotted=[],W=0,Y=0,hover=null;
const mobile=()=>matchMedia('(max-width:760px)').matches;
function layout(w,h){
 let points=[],R=rng(9909),local=state.domain>=0;
 const thin=w<600, ph=thin?max(130,h-98):max(220,h-74),top=thin?52:36;
 state.batchCount=1;
 let unit=clamp(min(w/1000,ph/710),thin?.31:.53,1.44),sc=clamp(unit,.90,1.13);
 if(thin&&!local)unit=clamp(min(w/800,ph/575),.30,.74);
 const dot=(x,y,r,t,g,label,id,offset=0)=>points.push({x,y,r,t,g,label,id,offset,c:g===-1?mint:groups[g][2]});
 if(!local){
  let centerX=w*.5,centerY=top+ph*.486;
  dot(centerX,centerY,71*unit,'root',-1,'Entropy',H);
  positions.forEach(([u,v],i)=>dot(w*(thin?.5+(u-.5)*1.03:u),top+v*ph,45*unit,'group',i,groups[i][0],null));
  groups.forEach((a,i)=>{
   a[5].forEach((id,j)=>{let [u,v,s]=moons[i][j];dot(w*u,top+ph*v,thin?2.2:3.7*sc,'node',i,id,id,s)});
   let rest=ids.filter(x=>nodes[x].g===i&&x!==H&&!a[5].includes(x));
   rest.forEach((id,j)=>{
    const base=points[i+1];
    let x,y;for(let k=0;k<60;k++){
     let a=R()*tau,d=(67+R()*88)*unit;
     x=base.x+d*cos(a);y=base.y+d*sin(a);
     if(x<w*.028||x>w*.972||y<top+14||y>h-top-7)continue;
     if(!points.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+14*unit))break;
    }
    dot(clamp(x,16,w-16),clamp(y,top,h-top),(thin?.82:1.5)+R()*(thin?.82:1.25),'star',i,id,id)
   });
  });
 }else{
  const g=state.domain;
  let names=ids.filter(x=>nodes[x].g===g&&x!==state.id),related=neighbors(state.id);
  names.sort((a,b)=>Number(related.includes(b))-Number(related.includes(a))||nodes[b].edges.length-nodes[a].edges.length);
  let cx=w/2,cy=top+ph*.49;
  dot(cx,cy,(thin?clamp(ph*.093,18,35):55*unit),'root',state.id===H?-1:g,state.id,state.id);
  let coords=[[-.235,-.098],[.235,.09],[.105,-.224],[-.105,.224],[-.25,.1],[.25,-.1],[-.104,-.224],[.105,.224],
   [-.388,-.34],[-.20,-.393],[0,-.39],[.20,-.39],[.388,-.34],[.39,-.205],[.39,.24],[.38,.384],[.19,.399],[0,.416],[-.19,.399],[-.38,.37],[-.389,.24],[-.39,-.202]];
  if(thin||h<650||(w<750&&h<755)){
   coords=[];
   const levels=clamp(Math.floor((ph-58)/62)+1,2,7);
   const avail=max(95,ph-58);
   cy=top+ph*.43;points[0].y=cy;
   for(let i=0;i<levels;i++){
    const j=levels<4?i:[1,levels-2,0,levels-1,...Array.from({length:levels-4},(_,k)=>k+2)][i];
    let y=(j/(levels-1)-.5)*avail;
    for(let x of [-.33,.33,0])if(x||abs(y)>108)coords.push([x,y/ph]);
   }
   state.batchCount=Math.ceil(names.length/coords.length);state.batch%=state.batchCount;
   names=names.slice(state.batch*coords.length,(state.batch+1)*coords.length);
  }
  names.forEach((id,i)=>{let [x,y]=coords[i];dot(cx+x*w,cy+ph*y,related.includes(id)?6:4,'local',g,shortName(id),id)})
 }
 for(let p of points){p.x=(p.x-w/2)*state.zoom+w/2+state.x;p.y=(p.y-h/2)*state.zoom+h/2+state.y;p.r*=state.zoom}
 return points
}
function beam(c,a,b,bend,alpha,width,highlight=false){
 const dx=b.x-a.x,dy=b.y-a.y;
 let x=(a.x+b.x)/2-dy*bend,y=(a.y+b.y)/2+dx*bend;
 let grad=c.createLinearGradient(a.x,a.y,b.x,b.y);
 grad.addColorStop(0,a.c);grad.addColorStop(1,b.c);
 c.save();c.globalAlpha=alpha;c.lineWidth=width;c.strokeStyle=grad;
 c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(x,y,b.x,b.y);c.stroke();
 if(highlight){let t=.45+.16*sin(a.x*.1+b.y);let u=(1-t)**2*a.x+2*t*(1-t)*x+t*t*b.x,v=(1-t)**2*a.y+2*t*(1-t)*y+t*t*b.y;
 c.globalAlpha=.95;glow(c,u,v,6,b.c);circ(c,u,v,1.65,b.c)}
 c.restore()
}
function drawMap(){
 if(state.page!=='map')return;
 const [c,w,h]=initC($('sky'));W=w;Y=h;if(!w||!h)return;
 const R=rng(452);
 const z=state.zoom,local=state.domain>=0;
 for(let x=12+(state.x%26);x<w;x+=26)for(let y=11+(state.y%26);y<h;y+=26){circ(c,x,y,.76,'#9bb9db24')}
 if(state.showPoints)for(let i=0;i<w*h/1000;i++){
  c.globalAlpha=R()*.40;circ(c,R()*w,R()*h,R()**4*1.1+.33,'#b7cbe3');
 }
 c.globalAlpha=1;
 let points=plotted=layout(w,h),root=points[0],hpt=points[hover]&&hover!==null?points[hover]:null;
 if(!local){
  const main=points.slice(1,9),active=nodes[state.id]?.g;
  for(let i=0;i<8;i++){
   let p=main[i],chosen=hpt?hpt.g===i:state.id!==H&&active===i;
   glow(c,p.x,p.y,p.r*3.25,p.c,.19);
   if(state.showCross){
    for(let j=i+1;j<8;j++){
     let other=main[j],diff=min(j-i,8-j+i);
     let weight=links.filter(e=>e[2].some(x=>nodes[x].g===i)&&e[2].some(x=>nodes[x].g===j)).length;
     if(!weight)continue;
     let lit=hpt&&(hpt.g===i||hpt.g===j);
     beam(c,p,other,diff===1?(j-i===1?-.18:.18):((i+j)%2===1?-.23:.22),lit?.56:diff===1?.22:.085+min(4,weight)*.016,lit?1:.76,diff===1&&weight>0);
    }
   }
   let bend=i%2?.105:-.12;
   for(let k=-2;k<3;k++)beam(c,root,p,bend+k*.028,chosen?(k===0?.94:.25):k===0?.5:.10,k===0?1.1:.66,k===0);
  }
  let prior={};
  for(let p of points.slice(9)){
   let a=main[p.g],large=p.t==='node',lit=hpt===p||state.id===p.id;
   beam(c,a,p,R()*.47-.235,lit?.92:large?.5:.19,lit?1.6:large?.96:.69);
   if(prior[p.g]&&state.showCross&&neighbors(p.id).includes(prior[p.g].id)&&Math.hypot(p.x-prior[p.g].x,p.y-prior[p.g].y)<150*z)beam(c,prior[p.g],p,.11,.13,.66);
   prior[p.g]=p;
  }
 }else{
  const near=neighbors(state.id);
  for(let i=1;i<points.length;i++){
   let p=points[i],lit=near.includes(p.id)||hpt===p;
   beam(c,root,p,i%2?.11:-.11,lit?.64:.125,lit?1.15:.8,lit);
   if(state.showCross){
    let nn=neighbors(p.id);
    for(let j=i+1;j<points.length;j++)if(nn.includes(points[j].id))beam(c,p,points[j],.15,hpt===p||hpt===points[j]?.74:.19,.9)
   }
  }
 }
 points.forEach((p,i)=>{
  let lit=hpt===p||p.id===state.id,root=i===0,star=p.t==='star';
  if(root||p.t==='group'){
   drawArt(c,p.x,p.y,p.r*(hpt===p?1.075:1),p.g,p.c,root&&p.id===state.id);
   return;
  }
  let size=lit?max(p.r*1.3,5):p.r;
  c.save();if(!lit&&star)c.globalAlpha=w<600?.45:.65;
  glow(c,p.x,p.y,size*3.5,p.c,1.12);
  if(lit||p.t==='local'){
   c.beginPath();c.arc(p.x,p.y,size+4.5,0,tau);c.strokeStyle=p.c+(lit?'bc':'60');c.lineWidth=1;c.stroke()
  }
  circ(c,p.x,p.y,size,p.c);
  if(!star||lit)circ(c,p.x,p.y,size*.48,'#ffffff7a');c.restore()
 });
 drawLabels();
}
function drawLabels(){
 const w=W,h=Y,local=state.domain>=0,thin=w<600,z=state.zoom;
 $('moremap').hidden=state.batchCount===1;
 $('moremap').textContent='More · '+(state.batch+1)+'/'+state.batchCount;
 let textlist=[],ctx=$('sky').getContext('2d'),html='';
 let order=plotted.map((p,i)=>[p,i]).sort(([p],[q])=>Number(q.id===state.id)-Number(p.id===state.id));
 const sm=clamp(min(w/920,h/740),.89,1.18);
 for(let [p,i] of order){
  let major=['root','group'].includes(p.t),root=p.t==='root',active=p.id===state.id,star=p.t==='star';
  let x=p.x,y=p.y,rad=p.r,hit=max(rad,thin?11:8);
  if(x<-200||x>w+200||y<-100||y>h+100)continue;
  let label=major||active||local||state.showNames&&(!star||z>=1.55)&&(!thin||z>=1.38);
  let size=(root?(local?(thin?14:19):thin?17:24):major?(thin?13.5:18):local?(thin?12.5:15):14)*(thin?1:sm)*clamp(Math.pow(z,.24),.94,1.21);
  if(root&&local&&p.label.length>22)size*=.87;if(thin&&h<345&&!local)size*=.92;
  let content='';
  if(label){
   ctx.font=(major?'600 ':'400 ')+size+'px Arial';
   let tw=ctx.measureText(p.label).width+(local?16:5),th=size*1.25;
   let limit=local?(root?w*.30:thin?w*.30:w*.177):tw;
   let wrap=tw>limit,ts=wrap?limit:tw;
   if(wrap){th*=Math.ceil(tw/limit)}
   let top=major?rad*(root?1.19:1.02)+5:local?rad+8:0,left=-ts*.5;
   let candidates=major||local?[[left,top]]:p.offset<0?[[left,-th-10],[left,10],[-ts-11,-th/2],[11,-th/2]]:[[left,10],[left,-th-10],[11,-th/2],[-ts-11,-th/2]];
   label=false;
   for(let [lx,ly] of candidates){
    let rect=[x+lx-3,y+ly-2,x+lx+ts+3,y+ly+th+2];
    if(!major&&!local&&!active&&(
       rect[0]<6||rect[2]>w-6||rect[1]<12||rect[3]>h-8||
       (rect[1]<68&&rect[0]<225)||(rect[3]>h-74&&(rect[0]<205||rect[2]>w-250))||
       textlist.some(r=>rect[0]<r[2]&&r[0]<rect[2]&&rect[1]<r[3]&&r[1]<rect[3])||
       plotted.slice(0,9).some(q=>rect[0]<q.x+q.r&&rect[2]>q.x-q.r&&rect[1]<q.y+q.r&&rect[3]>q.y-q.r)))continue;
    textlist.push(rect);top=ly;left=lx;label=true;break
   }
   if(label)content=`<span style="left:${hit+left}px;top:${hit+top}px;width:${ts}px;font-size:${size}px">${p.label}</span>`;
  }
  html+=`<button class="marker ${major?'major':'minor'} ${p.t} ${active?'active':''} ${local?'local':''}" style="left:${x}px;top:${y}px;width:${hit*2}px;height:${hit*2}px;--c:${p.c};z-index:${active?6:major?5:label?3:1}" data-point="${i}" aria-label="${p.label}" ${star&&!label?'tabindex="-1"':''}>${content}</button>`
 }
 $('labels').innerHTML=html;
 $('pct').textContent=Math.round(state.zoom*100)+'%';
}
