"use strict";
const $=id=>document.getElementById(id), catalog=JSON.parse($("catalog").textContent), map=new Map(catalog.map(c=>[String(c.meta.neuron_id),c])), cache=new Map();
const views=[{canvas:$("viewA"),name:$("nameA"),cell:null,projected:[],index:0},{canvas:$("viewB"),name:$("nameB"),cell:null,projected:[],index:1}];
const state={yaw:-24,pitch:16,zoom:1,panX:0,panY:0,center:null,selected:null,active:0,spin:false,panTool:false,base:[]};
const dend=t=>t===3||t===4, kind=t=>t===1?"Soma":t===2?"Axon":t===3?"Basal / generic dendrite":t===4?"Apical dendrite":"Unclassified neurite · type "+t, fam=t=>dend(t)?3:t===2?2:t===1?1:7, esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"), fmt=(x,d=1)=>Number.isFinite(x)?x.toLocaleString("en-US",{maximumFractionDigits:d,minimumFractionDigits:d}):"N/A", fmtLen=x=>Number.isFinite(x)?fmt(x)+" µm":"N/A";
function parseSWC(sw,entry){
 const nodes=[],idmap=new Map();
 for(const line of sw.split(/\r?\n/)){const l=line.split("#")[0].trim();if(!l)continue;const a=l.split(/\s+/).map(Number);if(a.length!==7||!a.every(Number.isFinite)||!Number.isInteger(a[0])||!Number.isInteger(a[1])||!Number.isInteger(a[6])||a[5]<0||idmap.has(a[0]))throw Error("Invalid or duplicate SWC row: "+l.slice(0,80));const n={id:a[0],t:a[1],x:a[2],y:a[3],z:a[4],r:a[5],parentId:a[6],p:null,children:[],length:0,path:0,order:0,branch:0};idmap.set(n.id,n);nodes.push(n)}
 if(nodes.length<2)throw Error("File has insufficient SWC samples");
 const roots=nodes.filter(n=>n.parentId<0);if(roots.length!==1)throw Error("Expected one connected root; found "+roots.length);
 let root=roots[0];
 for(const n of nodes){if(n.parentId<0)continue;const p=idmap.get(n.parentId);if(!p||p===n)throw Error("Invalid parent of node "+n.id);n.p=p;p.children.push(n);n.length=Math.hypot(n.x-p.x,n.y-p.y,n.z-p.z)}
 let next=[root],seen=new Set(),branchLengths=new Map(),count=0,maxPath=0,maxRad=0,dLen=0,axLen=0,otherLen=0,tips=0,bp=0,maxOrder=0,radii=[],bounds={all:0,local:0},dcount=0,segments=[];
 for(let i=0;i<next.length;i++){const n=next[i];if(seen.has(n.id))throw Error("Cycle in morphology");seen.add(n.id);next.push(...n.children);n.radial=Math.hypot(n.x-root.x,n.y-root.y,n.z-root.z);bounds.all=Math.max(bounds.all,n.radial);if(n.t!==2)bounds.local=Math.max(bounds.local,n.radial);
 if(n.p){const p=n.p;n.path=p.path+n.length;const same=fam(n.t)===fam(p.t);const degree=p.children.filter(ch=>fam(ch.t)===fam(n.t)).length;
 n.order=dend(n.t)?(!dend(p.t)||!p.p?1:p.order+(degree>=2?1:0)):0;
 n.branch=(!same||!p.p||degree!==1)?n.id:p.branch;branchLengths.set(n.branch,(branchLengths.get(n.branch)||0)+n.length);
 if(n.t!==1)segments.push(n);
 if(dend(n.t)){dLen+=n.length;maxPath=Math.max(maxPath,n.path);maxOrder=Math.max(maxOrder,n.order)}else if(n.t===2)axLen+=n.length;else if(n.t!==1)otherLen+=n.length;
 }
 if(dend(n.t)){dcount++;const dc=n.children.filter(c=>dend(c.t)).length;if(dc===0)tips++;if(dc>=2)bp++;maxRad=Math.max(maxRad,n.radial);radii.push(n.r)}
 }
 if(seen.size!==nodes.length)throw Error("Disconnected nodes or cycle");
 if(entry.nodeCount&&entry.nodeCount!==nodes.length)throw Error("Bundled count mismatch");
 const hasRadius=entry.user?true:!String(entry.meta.attributes||"").includes("No Diameter")&&String(entry.meta.attributes||"").includes("Diameter"),hasSoma=nodes.some(n=>n.t===1)&&(!entry.meta.domain||!entry.meta.domain.includes("No Soma")),maxDPath=dcount?maxPath:null,maxRadD=dcount?maxRad:null;
 radii.sort((a,b)=>a-b);const median=radii.length?radii[Math.floor(radii.length/2)]:null;
 return{entry,sw,nodes,root,idmap,segments,branchLengths,hasRadius,hasSoma,metrics:{n:nodes.length,dcount,dLen:dcount?dLen:null,axLen,otherLen,tips:dcount?tips:null,bp:dcount?bp:null,maxPath:maxDPath,maxRad:maxRadD,maxOrder:dcount?maxOrder:null,medianRadius:hasRadius?median:null},bounds};
}
async function fetchCell(id){
 if(cache.has(id))return cache.get(id);const entry=map.get(id);if(!entry)throw Error("Unknown bundled specimen "+id);
 const r=await fetch(entry.file);if(!r.ok)throw Error("Morphology asset HTTP "+r.status);
 const asset=await r.json();if(asset.meta.neuron_id!==entry.meta.neuron_id||asset.sha256!==entry.sha256)throw Error("Asset identity mismatch");
 if(!("DecompressionStream" in window))throw Error("This browser lacks native gzip decompression. Download the source SWC and use Import on a current browser.");
 const raw=Uint8Array.from(atob(asset.gzipBase64),c=>c.charCodeAt(0));
 const bytes=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
 if(bytes.length!==asset.rawBytes)throw Error("Decompressed size mismatch");
 if(window.crypto?.subtle){const hash=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(x=>x.toString(16).padStart(2,"0")).join("");if(hash!==asset.sha256)throw Error("SWC SHA-256 mismatch");}
 const sw=new TextDecoder("utf-8").decode(bytes);let cell=parseSWC(sw,entry);cell.bytes=bytes;cell.verified=!!window.crypto?.subtle;cache.set(id,cell);return cell;
}
function visible(n){return n.t===1?$("soma").checked:n.t===2?$("axon").checked:dend(n.t)?$("dend").checked:$("other").checked}
function fitRadius(c){if(!c)return 1;let a=0;for(const n of c.nodes)if(visible(n))a=Math.max(a,n.radial);return Math.max(a,10)}
function dims(canvas){const rect=canvas.getBoundingClientRect();const w=rect.width,h=rect.height,dpr=Math.min(devicePixelRatio||1,2);if(w<1||h<1)return null;const pw=Math.round(w*dpr),ph=Math.round(h*dpr);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}let ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);return{w,h,ctx}}
function setupBase(){let useShared=$("shared").checked&&views[1].cell&&views[0].cell;let rad=Math.max(...views.filter(v=>v.cell).map(v=>fitRadius(v.cell)));for(let v of views){if(!v.cell)continue;const rect=v.canvas.getBoundingClientRect();let vRad=useShared?rad:fitRadius(v.cell);state.base[v.index]=Math.max(0.01,Math.min(rect.width,rect.height)*.42/vRad)}if(useShared){const scale=Math.min(state.base[0],state.base[1]);state.base=[scale,scale]}$("scaleMode").textContent=useShared?"Shared µm scale":"Independent fit"}
function rot(n,c){let x=n.x-c.x,y=n.y-c.y,z=n.z-c.z,yaw=state.yaw*Math.PI/180,pitch=state.pitch*Math.PI/180;const x1=x*Math.cos(yaw)+z*Math.sin(yaw),z1=-x*Math.sin(yaw)+z*Math.cos(yaw);return[x1,y*Math.cos(pitch)-z1*Math.sin(pitch),y*Math.sin(pitch)+z1*Math.cos(pitch)]}
function palette(t){t=Math.max(0,Math.min(1,t));const cs=[[53,173,225],[83,225,194],[248,195,103],[230,151,226]],pos=t*3,j=Math.min(2,Math.floor(pos)),a=pos-j;return "rgb("+cs[j].map((v,k)=>Math.round(v*(1-a)+cs[j+1][k]*a)).join(",")+")"}
function lineColor(n,c){if(n.t===2)return "#ed93b3";if(!dend(n.t))return "#a0b4c9";let mode=$("color").value;if(mode==="type")return n.t===4?"#a0b6ff":"#5ce5ce";if(mode==="radius")return c.hasRadius?palette(Math.min(1,n.r/2)):"#a7b3be";if(mode==="path")return palette(n.path/Math.max(c.metrics.maxPath||1,1));return palette((n.order-1)/Math.max(1,(c.metrics.maxOrder||1)-1))}
function scaleNice(pixels,scale){const raw=pixels/scale,d=Math.pow(10,Math.floor(Math.log10(raw))),u=raw/d;return (u>=5?5:u>=2?2:1)*d}
function drawScale(ctx,w,h,scale){const val=scaleNice(Math.min(100,w*.28),scale),x=14,y=h-26;ctx.strokeStyle="#f1eadb";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x,y+5);ctx.moveTo(x,y);ctx.lineTo(x+val*scale,y);ctx.moveTo(x+val*scale,y-5);ctx.lineTo(x+val*scale,y+5);ctx.stroke();ctx.fillStyle="#d4e0e8";ctx.font="12px system-ui";ctx.fillText(fmt(val,val<1?2:0)+" µm",x,y-9);ctx.textAlign="right";ctx.fillText(fmt(scale,2)+" px/µm",w-12,h-12);ctx.textAlign="left"}
function axes(ctx,w,h){const c={x:0,y:0,z:0};let o=[w-50,h-54];for(const [x,y,z,label,color] of [[1,0,0,"X","#f19bb1"],[0,1,0,"Y","#5ce5ce"],[0,0,1,"Z","#9abfff"]]){let p=rot({x,y,z},c),ex=o[0]+p[0]*25,ey=o[1]-p[1]*25;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...o);ctx.lineTo(ex,ey);ctx.stroke();ctx.fillStyle=color;ctx.font="10px system-ui";ctx.fillText(label,ex+2,ey-2)}}
function draw(v){
 const d=dims(v.canvas);if(!d)return;const {ctx,w,h}=d;ctx.clearRect(0,0,w,h);let bg=ctx.createRadialGradient(w*.5,h*.42,5,w*.5,h*.45,Math.max(w,h)*.7);bg.addColorStop(0,"#0f2432");bg.addColorStop(1,"#080e19");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 if(!v.cell){ctx.fillStyle="#a7bfce";ctx.fillText("Select a neuron",14,h*.5);return}
 const c=v.cell,center=(state.center&&state.center.index===v.index)?state.center.node:c.root,scale=(state.base[v.index]||1)*state.zoom,ox=w*.5+state.panX,oy=h*.53+state.panY,points=new Map();
 for(const n of c.nodes){const [x,y,z]=rot(n,center);points.set(n.id,{x:ox+x*scale,y:oy-y*scale,z})}
 let seg=[];for(const n of c.segments){if(!visible(n))continue;const p=points.get(n.p.id),q=points.get(n.id);if(Math.max(p.x,q.x)<-20||Math.min(p.x,q.x)>w+20||Math.max(p.y,q.y)<-20||Math.min(p.y,q.y)>h+20)continue;seg.push({n,p,q,z:(p.z+q.z)/2})}
 seg.sort((a,b)=>a.z-b.z);v.projected=seg;
 function stroke(s,color,width,alpha=1){ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(s.p.x,s.p.y);ctx.lineTo(s.q.x,s.q.y);ctx.stroke();ctx.globalAlpha=1}
 const useWidth=$("thick").value==="auto"&&c.hasRadius;
 for(const s of seg){const n=s.n,col=lineColor(n,c),r0=n.p.t===1?n.r:n.p.r;let thick=useWidth?Math.max(.85,Math.min(70,(n.r+r0)*scale)):1.55;if(n.t===2)thick=Math.max(.75,Math.min(thick,4));stroke(s,col,thick,n.t===2?.64:.90);if(useWidth&&thick>3)stroke(s,"#d8fff9",Math.max(.55,thick*.15),.18)}
 const sel=state.selected&&state.selected.index===v.index?state.selected.node:null;
 if(sel&&$("ghost").checked){let n=sel;ctx.globalAlpha=1;let seen=new Set();while(n.p&&!seen.has(n.id)){seen.add(n.id);if(visible(n)){const p=points.get(n.p.id),q=points.get(n.id);stroke({p,q},"#fff3b0",3.2,.87)}n=n.p}}
 if($("soma").checked){const rp=points.get(c.root.id);ctx.fillStyle=c.hasSoma?"#efbf77":"#ffc989";ctx.strokeStyle="#f9e8b5";ctx.lineWidth=1.4;ctx.beginPath();const r=c.hasSoma&&c.hasRadius?Math.max(4,Math.min(150,c.root.r*scale)):5;ctx.arc(rp.x,rp.y,r,0,Math.PI*2);if(c.hasSoma&&c.hasRadius){let g=ctx.createRadialGradient(rp.x-r*.25,rp.y-r*.25,0,rp.x,rp.y,r);g.addColorStop(0,"#fff3c9");g.addColorStop(.5,"#ac845c");g.addColorStop(1,"#45333a");ctx.fillStyle=g;ctx.fill();ctx.stroke()}else ctx.stroke();ctx.font="10px system-ui";ctx.fillStyle="#f9e1ab";ctx.fillText(c.hasSoma?"soma":"trace root",rp.x+r+3,rp.y-5)}
 if($("tips").checked){for(const n of c.nodes){if(!dend(n.t)||!visible(n))continue;let d=n.children.filter(k=>dend(k.t)).length;if(d===1)continue;const p=points.get(n.id);ctx.fillStyle=d===0?"#d3e9f8":"#f7bf85";ctx.beginPath();ctx.arc(p.x,p.y,d===0?2:3,0,Math.PI*2);ctx.fill()}}
 if(sel){const p=points.get(sel.id);if(sel.p){const q=points.get(sel.p.id);stroke({p,q},"#89c7ff",4,1)}ctx.fillStyle="#c3e7ff";ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();ctx.fillText(String(sel.id),p.x+6,p.y-7)}
 drawScale(ctx,w,h,scale);axes(ctx,w,h)
}
let raf=0;function redraw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;setupBase();for(const v of views)draw(v);drawDetail()})}
function fset(n){state.zoom=Math.max(.5,Math.min(Math.exp(4.5),n));$("zoom").value=Math.log(state.zoom);$("zoomText").textContent=state.zoom.toFixed(2)+"×";redraw()}
function fit(){state.panX=0;state.panY=0;state.center=null;fset(1)}
function reset(){state.yaw=-24;state.pitch=16;$("yaw").value=-24;$("pitch").value=16;fit()}
function report(msg,error=false){$("status").textContent=msg;$("status").classList.toggle("error",error)}
function setActive(index){state.active=index;updateMetrics();updateInspector();updateMeta()}
function activeCell(){return views[state.active].cell||views[0].cell}
function updateMetrics(){const c=activeCell();if(!c)return;const m=c.metrics;$("dataLabel").textContent=(state.active===1?"Comparison":"Primary")+" · "+(c.entry.user?"local import":"NMO_"+c.entry.meta.neuron_id);
 for(const [id,val] of [["nNodes",fmt(m.n,0)],["dLen",fmtLen(m.dLen)],["tipsN",fmt(m.tips,0)],["bpN",fmt(m.bp,0)],["maxPath",fmtLen(m.maxPath)],["radial",fmtLen(m.maxRad)]])$(id).textContent=val;
 $("domainNote").textContent=(c.hasSoma?"Soma reported. ":"No soma; trace root reference. ")+(c.hasRadius?"Recorded radius field available. ":"Diameter not reported; radius unavailable. ")+(m.dcount===0?"No SWC dendrite assignment. ":"")+(c.entry.derived?"Derived subset excludes source axon.":"");
}
function updateInspector(){let s=state.selected,c=activeCell();if(!s||!c){$("selectionLabel").textContent="Click a segment, or enter a node ID.";$("inspect").innerHTML="<dt>Selected segment</dt><dd>—</dd>";return}
 const n=s.node,p=n.p,items=[["Child sample",n.id],["Parent sample",p?p.id:"root"],["Type",kind(n.t)],["Segment length",p?fmtLen(n.length):"root"],["Recorded radius",c.hasRadius?fmt(n.r,4)+" µm":"Unavailable"],["Root path",fmtLen(n.path)],["Radial distance",fmtLen(n.radial)],["Branch order",dend(n.t)?n.order:"N/A"],["Branch length",p?fmtLen(c.branchLengths.get(n.branch)):"N/A"],["Child count",n.children.length],["SWC XYZ",fmt(n.x,2)+", "+fmt(n.y,2)+", "+fmt(n.z,2)]];
 $("selectionLabel").textContent=(s.index===1?"Comparison":"Primary")+" · sample "+n.id;$("inspect").innerHTML=items.map(([a,b])=>"<dt>"+esc(a)+"</dt><dd>"+esc(b)+"</dd>").join("");$("nodeId").value=n.id
}
function updateMeta(){const c=activeCell();if(!c)return;const e=c.entry,m=e.meta;
 if(e.user){$("meta").textContent="User-uploaded local trace; metadata not verified. Radius fields are as provided, not measured histology.";return}
 let lines=[["Name","NMO_"+m.neuron_id+" · "+m.neuron_name],["Archive",m.archive],["Class",m.cell_type.join(" / ")],["Region",m.brain_region.join(" › ")],["Species / strain",m.species+" · "+m.strain],["Age",m.min_age+"–"+m.max_age+" "+m.age_scale+" · "+m.age_classification],["Sex",m.gender],["Condition",m.experiment_condition.join(", ")],["Acquisition",m.stain+" · "+m.protocol+" · "+m.slicing_thickness+" µm slice"],["Reconstruction software",m.reconstruction_software],["Source domains",m.domain],["Source integrity",m.physical_Integrity],["Attributes",m.attributes],["Note",m.note||"None reported"],["Download integrity",c.verified?"SHA-256 verified on load":"Byte length and node count verified"],["SHA-256",e.sha256]];
 if(e.derived)lines.push(["Derivative",e.derived.method],["Source node count",e.derived.sourceNodeCount],["Source SHA-256",e.derived.sourceSHA256]);
 $("meta").innerHTML=lines.map(([a,b])=>"<p><strong>"+esc(a)+": </strong>"+esc(b)+"</p>").join("")+'<p><a href="https://neuromorpho.org/neuron_info.jsp?neuron_name='+encodeURIComponent(m.neuron_name)+'">Source specimen record</a> · <a href="'+esc(e.metaUrl)+'">Metadata API</a> · <a href="'+esc(e.sourceUrl)+'">Original standardized SWC</a></p><p>'+m.reference_doi.map(x=>'<a href="https://doi.org/'+esc(x)+'">Original paper DOI: '+esc(x)+'</a>').join("<br>")+'</p><p><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · NeuroMorpho.Org + contributing authors.</p>'
}
function choose(v,n){state.selected={index:v.index,node:n};setActive(v.index);redraw()}
function segmentDist(x,y,p,q){const dx=q.x-p.x,dy=q.y-p.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-p.x)*dx+(y-p.y)*dy)/l)):0;return Math.hypot(x-p.x-t*dx,y-p.y-t*dy)}
function pick(v,event){let rect=v.canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top,best=null,dist=10;for(let i=v.projected.length-1;i>=0;i--){let s=v.projected[i],d=segmentDist(x,y,s.p,s.q);if(d<dist-.15){dist=d;best=s.n}}if(best)choose(v,best);else{setActive(v.index);report("No visible segment at that point. Zoom or use a known SWC node ID.")}}
function focus(){if(!state.selected){report("Select a branch first.");return}state.center={index:state.selected.index,node:state.selected.node};state.panX=0;state.panY=0;fset(Math.max(6,state.zoom))}
function drawDetail(){const d=dims($("detail"));if(!d)return;const {ctx,w,h}=d;ctx.fillStyle="#0a1320";ctx.fillRect(0,0,w,h);if(!state.selected){ctx.fillStyle="#8ca7ba";ctx.font="11px system-ui";ctx.fillText("Select a branch for local detail",9,h/2);return}
 const v=views[state.selected.index],c=v.cell,n=state.selected.node;const nodes=new Set([n]);let cur=n;for(let i=0;i<15&&cur.p;i++){cur=cur.p;nodes.add(cur)}let q=[[n,0]];for(let i=0;i<q.length&&i<400;i++){const [a,k]=q[i];nodes.add(a);if(k<15)for(const ch of a.children)q.push([ch,k+1])}
 const radius=Math.max(1,...[...nodes].map(a=>Math.hypot(a.x-n.x,a.y-n.y,a.z-n.z))),scale=Math.min(w,h)*.38/radius;
 function p(a){let [x,y]=rot(a,n);return[w/2+x*scale,h*.51-y*scale]}
 for(const a of nodes){if(!a.p||!nodes.has(a.p))continue;let [x,y]=p(a),[x2,y2]=p(a.p);ctx.strokeStyle=a===n?"#89c7ff":lineColor(a,c);ctx.lineWidth=c.hasRadius?Math.max(1,Math.min(35,(a.r+(a.p.t===1?a.r:a.p.r))*scale)):1.6;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
 ctx.fillStyle="#e2f2ff";for(const a of nodes){let [x,y]=p(a);ctx.beginPath();ctx.arc(x,y,a===n?3:1.3,0,Math.PI*2);ctx.fill()}
 drawScale(ctx,w,h,scale);$("detailNote").textContent="Selected sample "+n.id+"; "+nodes.size+" nearby source samples as dots. "+(c.hasRadius?"Recorded radii; stroke limited for legibility.":"No diameter data. Uniform trace thickness.")+" No inferred spines.";
}
function sholl(c,radii){let counts=radii.map(()=>0);if(!c||!c.metrics.dcount)return counts;for(const n of c.segments){if(!dend(n.t))continue;let ux=n.p.x-c.root.x,uy=n.p.y-c.root.y,uz=n.p.z-c.root.z,dx=n.x-n.p.x,dy=n.y-n.p.y,dz=n.z-n.p.z,a=dx*dx+dy*dy+dz*dz;if(a<1e-14)continue;let b=2*(ux*dx+uy*dy+uz*dz),m=ux*ux+uy*uy+uz*uz;
 for(let j=0;j<radii.length;j++){let cc=m-radii[j]**2,disc=b*b-4*a*cc;if(disc<-1e-9)continue;let sq=Math.sqrt(Math.max(0,disc)),t1=(-b-sq)/(2*a),t2=(-b+sq)/(2*a);if(t1>1e-8&&t1<=1+1e-8)counts[j]++;if(sq>1e-8&&t2>1e-8&&t2<=1+1e-8)counts[j]++}}
 return counts}
function renderSholl(){const a=views[0].cell,b=views[1].cell;if(!a)return;let maxRad=Math.max(a.metrics.maxRad||0,b?.metrics.maxRad||0),step=Math.max(25,25*Math.ceil(maxRad/600)),max=Math.max(step*2,Math.ceil(maxRad/step)*step),rr=[];for(let i=step;i<=max;i+=step)rr.push(i);let aa=sholl(a,rr),bb=sholl(b,rr),top=Math.max(1,...aa,...bb),W=640,L=45,R=617,B=214,T=18,X=r=>L+(R-L)*r/max,Y=v=>B-v*(B-T)/top;let out='<rect width="640" height="250" rx="9" fill="#0d1825"/>';for(let i=0;i<=4;i++){let y=Y(top*i/4);out+='<path d="M'+L+' '+y+'H'+R+'" stroke="#2b4057"/><text x="4" y="'+(y+4)+'" fill="#a6bbcc" font-size="11">'+fmt(top*i/4,0)+'</text>'}for(let j=0;j<=4;j++){let x=X(max*j/4);out+='<text x="'+x+'" y="233" fill="#a6bbcc" text-anchor="middle" font-size="11">'+fmt(max*j/4,0)+'</text>'}
 function series(v,col){let p=rr.map((r,i)=>(i?"L":"M")+X(r)+" "+Y(v[i])).join(" ");return '<path d="'+p+'" fill="none" stroke="'+col+'" stroke-width="2.5"/>'+rr.map((r,i)=>'<circle cx="'+X(r)+'" cy="'+Y(v[i])+'" r="2.8" fill="'+col+'"><title>'+r+' µm: '+v[i]+' intersections</title></circle>').join("")}
 if(a.metrics.dcount)out+=series(aa,"#5ce5ce");if(b?.metrics.dcount)out+=series(bb,"#f0b77a");
 out+='<text x="590" y="245" fill="#a6bbcc" font-size="10">µm</text>';$("sholl").innerHTML=out;
 $("shollLegend").innerHTML='<span class="key" style="--c:#5ce5ce">'+esc(a.entry.label)+(a.metrics.dcount?"":" · no dendrite assignment")+'</span>'+(b?'<span class="key" style="--c:#f0b77a">'+esc(b.entry.label)+(b.metrics.dcount?"":" · no dendrite assignment")+'</span>':"");$("shollTitle").textContent="Radial dendritic complexity · "+step+" µm shells"
}
function compareTable(){let a=views[0].cell,b=views[1].cell;if(!a)return;const val=(c,f)=>c?f(c):"—",items=[["Node count",c=>fmt(c.metrics.n,0)],["Dendritic length",c=>fmtLen(c.metrics.dLen)],["Dendrite tips",c=>fmt(c.metrics.tips,0)],["Dendritic bifurcations",c=>fmt(c.metrics.bp,0)],["Maximum root path",c=>fmtLen(c.metrics.maxPath)],["Max radial extent",c=>fmtLen(c.metrics.maxRad)],["Max branch order",c=>fmt(c.metrics.maxOrder,0)],["Median recorded dend. radius",c=>fmtLen(c.metrics.medianRadius)],["Displayed axon length",c=>fmtLen(c.metrics.axLen)],["Other neurite length",c=>fmtLen(c.metrics.otherLen)],["Root reference",c=>c.hasSoma?"Soma":"Trace root"],["Source radius",c=>c.hasRadius?"Available":"Not reported"],["Source completeness",c=>c.entry.meta.physical_Integrity||"Unverified"]];
 $("compareTable").innerHTML="<tr><th>Attribute</th><th>Primary</th><th>Comparison</th></tr>"+items.map(([label,f])=>"<tr><th>"+esc(label)+"</th><td>"+esc(val(a,f))+"</td><td>"+esc(val(b,f))+"</td></tr>").join("")
}
let serial=[0,0];async function loadView(index,id){let token=++serial[index],v=views[index];if(index===1&&!id){v.cell=null;$("boxB").hidden=true;$("canvasWrap").classList.remove("compare");if(state.active===1)setActive(0);state.selected=null;updateInspector();fit();renderSholl();compareTable();return}
 report("Loading "+map.get(id)?.label+"…");try{const cell=await fetchCell(id);if(token!==serial[index])return;v.cell=cell;v.name.textContent=cell.entry.label+" · NMO_"+id;if(index===1){$("boxB").hidden=false;$("canvasWrap").classList.add("compare")}state.selected=null;setActive(index===0?0:state.active);fit();renderSholl();compareTable();report("Loaded "+fmt(cell.metrics.n,0)+" verified source samples. Select any visible segment.")}catch(e){report("Could not load morphology: "+e.message,true)}}
function setupPointers(v){const cv=v.canvas,touches=new Map();let start=null,drag=false,pinch=0;
 cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});start={x:e.clientX,y:e.clientY};drag=false;if(touches.size===2){let z=[...touches.values()];pinch=Math.hypot(z[0].x-z[1].x,z[0].y-z[1].y);drag=true}});
 cv.addEventListener("pointermove",e=>{const prev=touches.get(e.pointerId);if(!prev)return;let dx=e.clientX-prev.x,dy=e.clientY-prev.y;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2){const z=[...touches.values()],p=Math.hypot(z[0].x-z[1].x,z[0].y-z[1].y);if(pinch>0)fset(state.zoom*p/pinch);pinch=p;drag=true;return}
 if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>4)drag=true;if(!drag)return;if(e.shiftKey||state.panTool){state.panX+=dx;state.panY+=dy}else{state.yaw=((state.yaw+dx*.5+540)%360)-180;state.pitch=Math.max(-89,Math.min(89,state.pitch+dy*.45));$("yaw").value=state.yaw;$("pitch").value=state.pitch}redraw()});
 cv.addEventListener("pointerup",e=>{const was=touches.size;touches.delete(e.pointerId);if(was===1&&!drag)pick(v,e);if(touches.size===0){pinch=0;start=null}});cv.addEventListener("pointercancel",()=>touches.clear());
 cv.addEventListener("wheel",e=>{e.preventDefault();fset(state.zoom*Math.exp(-e.deltaY*.0016))},{passive:false});
 cv.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")state.yaw-=8;else if(e.key==="ArrowRight")state.yaw+=8;else if(e.key==="ArrowUp")state.pitch=Math.max(-89,state.pitch-8);else if(e.key==="ArrowDown")state.pitch=Math.min(89,state.pitch+8);else if(e.key==="+"||e.key==="="){fset(state.zoom*1.18);e.preventDefault();return}else if(e.key==="-"){fset(state.zoom/1.18);e.preventDefault();return}else return;e.preventDefault();state.yaw=((state.yaw+540)%360)-180;$("yaw").value=state.yaw;$("pitch").value=state.pitch;redraw()});
}
$("cell").addEventListener("change",()=>loadView(0,$("cell").value));$("compare").addEventListener("change",()=>loadView(1,$("compare").value));$("zoom").oninput=()=>fset(Math.exp(+$("zoom").value));$("yaw").oninput=()=>{state.yaw=+$("yaw").value;redraw()};$("pitch").oninput=()=>{state.pitch=+$("pitch").value;redraw()};
for(const id of ["dend","soma","axon","other","shared"])$(id).onchange=()=>fit();
for(const id of ["tips","ghost","thick"])$(id).onchange=redraw;
$("color").onchange=()=>{const mode=$("color").value,msg=mode==="order"?["Branch order: proximal","distal"]:mode==="path"?["Path distance: 0 µm","cell maximum"]:mode==="radius"?["Recorded radius: 0 µm","≥2 µm"]:["Type: structure-specific colors","see legend"];$("modeLabel").textContent=msg[0];$("modeEnd").textContent=msg[1];redraw()};
$("fit").onclick=fit;$("reset").onclick=reset;$("focus").onclick=focus;$("pan").onclick=()=>{state.panTool=!state.panTool;$("pan").textContent=state.panTool?"Rotate tool":"Pan tool"};$("spin").onclick=()=>{state.spin=!state.spin;$("spin").textContent=state.spin?"Stop rotation":"Auto rotate";if(state.spin){let tick=()=>{if(!state.spin)return;state.yaw=((state.yaw+.35+540)%360)-180;$("yaw").value=state.yaw;redraw();requestAnimationFrame(tick)};requestAnimationFrame(tick)}};
$("locate").onclick=()=>{let v=views[state.active],n=v.cell?.idmap.get(+$("nodeId").value);if(!n){report("Node ID not in active specimen.",true);return}choose(v,n);report("Selected node "+n.id)};$("nodeId").addEventListener("keydown",e=>{if(e.key==="Enter")$("locate").click()});
$("clear").onclick=()=>{state.selected=null;updateInspector();$("detailNote").textContent="Select a branch to magnify recorded points.";redraw()};
$("download").onclick=()=>{let c=activeCell();if(!c)return;const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([c.bytes||c.sw],{type:"text/plain"}));a.download=c.entry.user?"local-neuron.swc":"NMO_"+c.entry.meta.neuron_id+(c.entry.derived?"-dendrites-soma-only":"-standardized")+".swc";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$("import").onchange=async()=>{let f=$("import").files[0];if(!f)return;try{let sw=await f.text(),entry={user:true,label:f.name,meta:{domain:"Unverified",attributes:"Unverified radius fields",physical_Integrity:"Unknown"}};let c=parseSWC(sw,entry);c.bytes=new Uint8Array(await f.arrayBuffer());++serial[0];views[0].cell=c;views[0].name.textContent="Local unverified file · "+f.name;state.selected=null;setActive(0);fit();renderSholl();compareTable();report("Imported "+fmt(c.metrics.n,0)+" local source samples. Metadata not verified.")}catch(e){report("Invalid import: "+e.message,true)}};
for(const v of views)setupPointers(v);new ResizeObserver(redraw).observe($("canvasWrap"));new ResizeObserver(redraw).observe($("detail"));loadView(0,$("cell").value);
