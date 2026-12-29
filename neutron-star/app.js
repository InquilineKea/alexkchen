{
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,{v3,D,E2,ry}=Scene;
// ---------- content
const BAND=[
 {id:'skin',n:'Skin',c:'#e6f3ec',h:.09},{id:'outer',n:'Outer crust',c:'#bfe0d6',h:.15},{id:'inner',n:'Inner crust',c:'#f3c766',h:.17},
 {id:'pasta',n:'Pasta',c:'#ff6140',h:.25},{id:'core',n:'Outer core',c:'#2f9c9d',h:.18},{id:'inn',n:'Inner core',c:'#7fd6cc',h:.16}];
{let a=0;for(const b of BAND){b.a=a;a+=b.h;b.b=a}}
const TXT={
 skin:B=>B>1e11?'The last few tens of metres. In a field this strong the magnetic force on an electron beats the pull of its own nucleus, so atoms stop being round: they stretch into needles lined up with the field.':'The last few tens of metres: a hot, heavy ocean of ions under an atmosphere centimetres thick. The field here is weak enough that atoms stay close to round.',
 outer:q=>`A crystal. Bare ${q.s}-${q.A} nuclei sit on a cubic lattice in a sea of electrons, and it leans as stress builds. Go deeper and electrons get crushed into protons, so the nuclei turn weirdly neutron-heavy.`,
 inner:()=>'Neutrons have started leaking out of the nuclei. The leaked ones form a superfluid that flows through the crystal with no friction at all, carrying whirlpools (the glowing thread) that snag on nuclei. When huge numbers of snagged whirlpools let go together, the star suddenly spins up: a glitch.',
 pasta:i=>PASTA[i].t,
 core:()=>'The crust has dissolved. This is one enormous nucleus: mostly neutrons, a few percent protons, plus electrons and muons. The neutrons are superfluid and the protons are superconducting, so spin and magnetism only get in as threads. It’s liquid, so the crust’s shear waves can’t follow you down here.',
 inn:()=>'Past roughly twice nuclear density the honest answer is that nobody knows. Pick a hypothesis and look around.'};
const names=n=>n<.025?['Gnocchi','Blobs. Not quite matter, not quite nuclei: protons and neutrons clump until their own electric repulsion stops them growing.']:n<.045?['Spaghetti','Crowd the blobs and they fuse into rods. Attraction wants fewer surfaces, repulsion wants charge spread out, and rods are the truce.']:n<.075?['Lasagna','Sheets. In simulations this stuff may be the strongest known material. Shear it and watch the plates bend, bridge across and tear.']:n<.095?['Bucatini','Now the holes are the pasta. The dense stuff has joined up and what’s left are tunnels of thin neutron gas running through it.']:['Swiss cheese','Last stop. Only bubbles are left, and one more squeeze closes them into the uniform liquid of the core.'];
const PASTA=PASTA_DATA.map(p=>({...p,name:names(p.n)[0],t:names(p.n)[1]}));
const HYP=[['Just nucleons','Neutrons and protons all the way down, each a bag of three quarks. Boring, stiff, and it holds up the two-solar-mass stars we actually see without trouble.'],
 ['Hyperons','Some neutrons swap a down quark for a strange one (red). Energetically it should happen. But it softens the core so much that heavy stars ought to collapse, and they don’t. That contradiction has a name: the hyperon puzzle.'],
 ['Quark soup','Squeezed until neighbouring nucleons overlap, the bags open and quarks roam free. A sharp change in radius between light and heavy stars would be the giveaway.'],
 ['Quark superconductor','Free quarks that pair up like electrons in a superconductor, but by colour charge. Some versions are rigid, stiffer than the crust, which would mean a star with a second solid deep inside.']];
const PRE=[
 {n:'SGR 1806−20',m:1.4,B:2e15,P:7.56,t:'The magnetar that went off on 27 December 2004. When the flash arrived it was the brightest thing ever recorded from beyond the solar system.'},
 {n:'Crab pulsar',m:1.4,B:3.8e12,P:.0334,t:'Born in the supernova of 1054. Ordinary field, fast spin. It glitches, but whether its crust ever breaks is a real argument.'},
 {n:'Vela pulsar',m:1.4,B:3.4e12,P:.0893,t:'Jumps in spin by about a millionth every few years. Too big and too often for crust cracks alone, so the blame falls on the superfluid.'},
 {n:'Heavyweight',m:2,B:3e8,P:.0029,t:'A two-solar-mass millisecond pulsar. Nearly the most this equation of state can hold: smaller, denser, with a crust squashed thin.'}];
// ---------- state
const S={u:.62,mass:1.4,lB:Math.log10(2e15),lP:Math.log10(7.56),ls:-1,wind:82,cut:true,lin:true,spin:true,tru:false,auto:true,hyp:0,tab:'in',pre:0,yaw:Math.PI/4-.34,pit:.30,Z:0,main:'star',fly:false,nuc:false,shear:false};
let qyaw=0,star,geo={},cum=[],crust,W=null,md=null,mode='load',ev=null,slowEnd=0,flare=0,flash=0,alf=0,shake=0,slip=0,brk=.2,quakeP=[.6,.3,.74],wedge=0,dive=null,last=0,T0=0,phi=0,turns=0,lc=null,cat=[],seis=[.2,.62,.76],mv={yaw:.6,pit:.32,dist:2.15,fw:0},cookIdx=-1,q=innerWidth<861?.7:.9,ft=16,lastSpec=null,verdictT=0,hold=0,lowT=0;
const B=()=>10**S.lB,per=()=>10**S.lP,sig=()=>10**S.ls,mag=()=>sm((S.lB-13.2)/1);
// ---------- star structure
function solve(){star=PH.star(S.mass);const p=star.prof,at=r=>{let i=p.findIndex(q=>q[1]<=r);if(i<1)return p[p.length-1][0];const a=p[i-1],b=p[i],t=(Math.log(a[1])-Math.log(r))/(Math.log(a[1])-Math.log(b[1])||1);return lerp(a[0],b[0],t)};
 geo={R:star.R,skin:at(1e7),drip:at(PH.DRIP),pasta:at(PH.PASTA),cc:at(PH.CC),ic:at(2*PH.n0),z:Math.sqrt(1-2*PH.G*star.M*PH.Ms/star.R/PH.c**2),rc:p[0][1],at};
 let Im=0,Ir=0,E=0;cum=[];for(let i=p.length-1;i>0;i--){const r=p[i][0],d=r-p[i-1][0],m=PH.mu(p[i][1]);if(p[i][1]>PH.CC)break;Im+=m*d;Ir+=p[i][1]*d;E+=m*4*Math.PI*r*r*d;cum.push([star.R-p[i-1][0],E,m])}
 geo.v=Math.sqrt(Im/Ir);geo.E=E;if(crust)crust.w0=geo.v*geo.z/geo.R}
// deepest layer whose rigidity the buried field can beat: B^2/(8 pi mu) >= breaking strain
function reach(){const b=4*B(),x=b*b/(8*Math.PI)/sig();let d=0,E=0;for(const c of cum){if(c[2]>x)break;d=c[0];E=c[1]}return{d,E}}
const prof=r=>{const p=star.prof;let l=0,h=p.length-1;while(h-l>1){const m=l+h>>1;p[m][0]>r?h=m:l=m}const t=clamp((r-p[l][0])/(p[h][0]-p[l][0]||1),0,1);return{rho:10**lerp(Math.log10(p[l][1]),Math.log10(p[h][1]),t),P:10**lerp(Math.log10(p[l][2]),Math.log10(p[h][2]),t)}};
const band=()=>BAND.findIndex(b=>S.u<=b.b+1e-9),bt=()=>{const b=BAND[band()];return clamp((S.u-b.a)/b.h,0,1)};
const edges=()=>[star.R,geo.skin,geo.drip,geo.pasta,geo.cc,geo.ic,0];
function radius(){const i=band(),t=bt(),e=edges();if(i<3){const r=[1.6e5,1e7,PH.DRIP,PH.PASTA],x=10**lerp(Math.log10(r[i]),Math.log10(r[i+1]),t);return clamp(geo.at(x),e[i+1],e[i])}return lerp(e[i],e[i+1],t)}
const pidx=()=>Math.min(PASTA.length-1,Math.floor(bt()*PASTA.length));
// visual radius: the crust is stretched unless true scale is on
const kst=()=>{const c=1-geo.cc/geo.R;return S.tru?1:Math.max(1,.235/c)};let kv=2.6;
const vis=r=>{const x=r/geo.R,c=geo.cc/geo.R,vc=1-(1-c)*kv;return x>=c?1-(1-x)*kv:x/c*vc},unvis=v=>{const c=geo.cc/geo.R,vc=1-(1-c)*kv;return(v>=vc?1-(1-v)/kv:v/vc*c)*geo.R};
function setR(r){const e=edges();let i=0;while(i<5&&r<e[i+1])i++;const b=BAND[i];let t;if(i<3){const x=[1.6e5,1e7,PH.DRIP,PH.PASTA];t=(Math.log10(prof(r).rho)-Math.log10(x[i]))/(Math.log10(x[i+1])-Math.log10(x[i]))}else t=(e[i]-r)/(e[i]-e[i+1]);S.u=b.a+b.h*clamp(t,.02,.98);sync()}
// ---------- formatting
const sup=n=>String(n).replace(/./g,c=>({'-':'⁻'}[c]||'⁰¹²³⁴⁵⁶⁷⁸⁹'[c])),sci=(x,d=1)=>{const e=Math.floor(Math.log10(x)+1e-9);return(x/10**e).toFixed(d)+' × 10'+sup(e)},len=c=>c<1e5?(c/100).toFixed(c<1e4?1:0)+' m':(c/1e5).toFixed(2)+' km';
const mass=t=>t<1e3?t.toFixed(0)+' tonnes':t<1e6?(t/1e3).toFixed(0)+' thousand tonnes':t<1e9?(t/1e6).toFixed(0)+' million tonnes':(t/1e9).toFixed(1)+' billion tonnes';
const dl=a=>a.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
const big=n=>n>=1e6?(n/1e6).toFixed(1)+' million':n>=1e3?Math.round(n/1e3)+',000':n>=10?Math.round(n):n.toPrecision(1);
// ---------- panel text
function sync(){const i=band(),b=BAND[i],r=radius(),p=prof(r),q=PH.ion(Math.min(p.rho,PH.PASTA)),pi=pidx();
 $('lyr').textContent=b.id==='pasta'?PASTA[pi].name:b.id==='skin'?'The skin':b.n;$('txt').textContent=TXT[b.id](b.id==='pasta'?pi:b.id==='skin'?B():q);
 const sp=(q.Ac*1.66e-24/p.rho)**(1/3)*1e13;
 $('stats').innerHTML=dl([['Depth',len(star.R-r)],['Density, g/cm³',sci(p.rho)],['A teaspoon weighs',mass(5*p.rho/1e6)],i===1||i===2?['Between nuclei',Math.round(sp)+' fm']:i<1?['Pressure, atm',sci(p.P/1.013e6,0)]:['Times nuclear density',(p.rho/PH.n0).toFixed(p.rho<PH.n0?2:1)]]);
 $('pc').hidden=b.id!=='pasta';$('hc').hidden=b.id!=='inn';$('hypT').textContent=HYP[S.hyp][1];[...$('hyps').children].forEach((x,k)=>x.setAttribute('aria-pressed',k===S.hyp));
 $('knob').style.top=S.u*100+'%';$('rail').setAttribute('aria-valuenow',Math.round(S.u*100));$('rail').setAttribute('aria-valuetext',$('lyr').textContent+', '+len(star.R-r));
 $('lensT').textContent=S.main==='star'?'Dive into '+(b.id==='pasta'?PASTA[pi].name.toLowerCase():b.id==='skin'?'the skin':'the '+b.n.toLowerCase()):'Back out to the star';
 if(b.id==='pasta'&&pi!==cookIdx)plate(pi);wake()}
const veq=()=>{const v=6.28318*geo.R/per()/1e5;return v>3e3?(v/2997.92).toFixed(1)+'% of light speed':v>100?(Math.round(v/10)*10).toLocaleString('en-US')+' km/s':v.toFixed(1)+' km/s'};
function syncStar(){const r=reach(),f=r.d/(geo.R-geo.cc),o=S.pre>=0?PRE[S.pre]:null;$('obj').textContent=o?o.n:mag()>.5?'Your magnetar':'Your pulsar';$('objT').textContent=o?o.t:'Home-made. Everything below follows from the four sliders.';
 $('massO').textContent=S.mass.toFixed(2)+' Suns';$('fldO').textContent=sci(B())+' gauss';$('perO').textContent=per()<1?(per()*1e3).toFixed(per()<.01?1:0)+' ms':per().toFixed(2)+' s';$('sigO').textContent=sig()>=.01?(sig()*100).toFixed(0)+'%':(sig()*100).toPrecision(1)+'%';
 $('body').innerHTML=dl([['Radius',(geo.R/1e5).toFixed(1)+' km'],['Crust',len(geo.R-geo.cc)],['Pasta layer',len(geo.pasta-geo.cc)],['Centre, times nuclear density',(geo.rc/PH.n0).toFixed(1)],['Clocks at the surface run at',Math.round(geo.z*100)+'%'],['Field can crack it down to',r.d<100?'nothing':f>.98?'the core':len(r.d)],['Equator moves at',veq()],['Turns since you opened this','<span id="turnN">0</span>']]);
 [...$('pre').children].forEach((x,k)=>x.setAttribute('aria-pressed',k===S.pre));$('lcB').hidden=mag()<.5}
function syncIn(){$('mass').value=S.mass;$('fld').value=S.lB;$('per').value=S.lP;$('sig').value=S.ls;$('wind').value=S.wind;$('cut').checked=S.cut;$('lin').checked=S.lin;$('spin').checked=S.spin;$('true').checked=S.tru;$('auto').checked=S.auto;$('windO').textContent=S.wind+'%'}
// ---------- pasta worker
function plate(i){cookIdx=i;fl.ok=0;const p=PASTA[i];S.shear=false;$('shear').setAttribute('aria-pressed',false);if(!W){W=new Worker('md-worker.js');W.onmessage=e=>{const m=e.data;md=m;Scene.pasta(m.f,m.p);const zs=m.t*3.336e-3;$('mdO').textContent=`${m.n.toFixed(3)} nucleons per fm³ at ${m.T.toFixed(1)} MeV. Strain ${(m.strain*100).toFixed(0)}%, energy ${m.E.toFixed(2)} MeV each. ${zs<10?zs.toFixed(1):Math.round(zs)} zeptoseconds so far.`}}
 const s=atob(p.d),b=new Uint8Array(s.length);for(let k=0;k<s.length;k++)b[k]=s.charCodeAt(k);W.postMessage({pos:new Uint16Array(b.buffer),n:p.n,T:+$('tp').value,shear:false});$('sq').value=p.n;$('sqO').textContent=p.n.toFixed(3)+' per fm³'}
let onNow=null;function wake(){if(!W)return;const on=BAND[band()].id==='pasta'&&!document.hidden;if(on!==onNow){onNow=on;W.postMessage({on})}const m=S.main==='matter'||dive;W.postMessage({budget:m?24:10,rest:m?8:26})}
// ---------- spin. Real speed when an eye can follow it, slowed when it can't
const CAP=.42,vrate=()=>Math.min(CAP,(mode==='quake'?.05:1)/per());
function spinText(){if(!S.spin)return'Spin paused';const k=1/per()/vrate(),r=per()<1?`${(1/per()).toFixed(1/per()<20?1:0)} turns a second`:`One turn every ${per().toFixed(2)} s`;return r+(k<1.02?', real time':`, shown ${k<10?k.toFixed(1):Math.round(k)}× slower`)}
// ---------- quakes
function where(){const P=ry(probeDir(),-phi);let k=0,m=-9;for(let i=0;i<crust.n;i++){const d=crust.P[3*i]*P[0]+crust.P[3*i+1]*P[1]+crust.P[3*i+2]*P[2];const s=crust.s[i]/crust.th[i]+.10*d;if(s>m){m=s;k=i}}return k}
function windUp(){crust.reseed(crust.seed=(crust.seed|0)+1);const x=.66+.36*S.wind/100;for(let i=0;i<crust.n;i++)crust.s[i]=crust.th[i]*Math.min(.995,x*(.35+.975*crust.pat[i]+.06*(crust.rnd()-.5)))}
function quake(user,k){if(mode==='quake')return;crust.g=2.2;crust.psi.fill(0);crust.vel.fill(0);crust.seis=crust.near(...seis);if(user){windUp();k=where();tab('qk');$('qH').textContent='Cracking';$('qT').textContent='One patch let go and its neighbours are inheriting the load.'}crust.start(k,user);mode='quake';ev={user,t:0,big:user,done:false};quakeP=v3.n([crust.P[3*k],crust.P[3*k+1],crust.P[3*k+2]]);slowEnd=user?.7:.12;brk=.05;lastSpec=null;if(user){$('boom').disabled=true;slip=1e-3;if(W&&onNow)W.postMessage({shear:true})}}
function settle(){ // rupture has stopped: work out what it did
 const e=crust.ev,f=e.area/12.566,m=mag()>.5,r=reach();let E=m?r.E*sig()*f:.5*geo.E*sig()**2*f;const M=(Math.log10(Math.max(E,1))-11.8)/1.5;ev.done=true;ev.E=E;ev.f=f;ev.M=M;cat.push([E,m]);if(cat.length>4000)cat.shift();
 brk=m?clamp(r.d/(geo.R-geo.cc),.08,1):1;const giant=f>.02;
 if(giant||ev.user){flare=m?clamp(.35+f*1.2,0,1.25):0;flash=m&&!calm?clamp(f*1.1,0,.62):0;alf=m?1:.0;shake=1;
  const yr=E/1.2e41,bulge=(2*Math.PI/per())**2*geo.R**3/(PH.G*star.M*PH.Ms);
  const a=`Magnitude ${M.toFixed(1)}`,s=`${sci(E)} erg. ${f>.995?'The whole crust':f<.01?'Under 1% of the crust':Math.round(f*100)+'% of the crust'} broke in ${Math.max(1,Math.round(e.t*1e3))} milliseconds${m?', down to '+(brk>.98?'the core':len(r.d)):''}.`;
  let c=yr>1?` The Sun needs ${big(yr)} years to put that out.`:'';let v=m?(E>2e45?' That’s in the league of the 2004 giant flare, about 2 × 10⁴⁶ erg.':' A burst, not a giant flare. Magnetars do this all the time.'):(bulge<sig()*.7?` But you had to force it. This star’s spin only bends the crust by ${(bulge*100).toPrecision(1)}%, and it snaps at ${sig()>=.01?(sig()*100).toFixed(0):(sig()*100).toPrecision(1)}%. Left alone it would never crack.`:' And its own spin-down could plausibly drive this one.');
  $('qH').textContent=a;$('qT').textContent=s+c+v;say(a,(f>.995?'The whole crust':f<.01?'Under 1% of the crust':Math.round(f*100)+'% of the crust')+' broke in '+Math.max(1,Math.round(e.t*1e3))+' ms',9);if(m&&(giant))lc={t:0,E,f,seed:Math.random()*9}}
 else if(m&&e.cells>2)flare=Math.max(flare,.07+.04*Math.log10(e.cells));
 drawCat()}
const say=(a,b,t)=>{$('verdict').innerHTML='<b></b><span></span>';$('verdict').firstChild.textContent=a;$('verdict').lastChild.textContent=b;$('verdict').style.opacity=1;verdictT=t};
// ---------- audio
let AC;function hear(k){if(!crust.nrec||crust.nrec<200){$('qT').textContent='Nothing recorded yet. Set off a starquake first.';return}try{AC=AC||new(window.AudioContext||webkitAudioContext)();AC.resume();const dt=crust.dt,n=crust.nrec,len=n*dt/k+1.2,b=AC.createBuffer(1,Math.ceil(len*22050),22050),o=b.getChannelData(0);let mx=0;for(let i=0;i<n;i++)mx=Math.max(mx,Math.abs(crust.rec[i]));const span=n*dt/k;for(let i=0;i<o.length;i++){let t=i/22050,f=1;if(t>span*.98){f=Math.exp(-(t-span*.98)*4);t=span*.5+((t-span*.5)%(span*.48))}const x=t*k/dt,j=x|0;o[i]=f*lerp(crust.rec[j]||0,crust.rec[j+1]||0,x-j)/(mx||1)*.85*Math.min(1,i/200)}const s=AC.createBufferSource();s.buffer=b;s.connect(AC.destination);s.start()}catch(e){$('qT').textContent='This browser would not play audio.'}}
// ---------- small charts
const C={ink:'#fbf1d9',dim:'#7fa9a6',tom:'#ff6140',dur:'#f3c766',tea:'#7fd6cc',bg:'#041d22'};
function ctx(id){const c=$(id),r=c.getBoundingClientRect();if(!r.width)return null;const d=Math.min(2,devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.fillStyle=C.bg;g.fillRect(0,0,r.width,r.height);g.font='500 13px Barlow,sans-serif';return{g,w:r.width,h:r.height}}
function drawSeis(){const o=ctx('cS');if(!o)return;const{g,w,h}=o,n=crust.nrec,dt=crust.dt;g.strokeStyle='#1d5a61';g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();if(n<3)return;let mx=.004;for(let i=0;i<n;i++)mx=Math.max(mx,Math.abs(crust.rec[i]));g.strokeStyle=C.ink;g.lineWidth=1.5;g.beginPath();const st=Math.max(1,Math.floor(n/w/2));for(let i=0;i<n;i+=st){const x=i*dt/.7*w,y=h/2-crust.rec[i]/mx*(h/2-8);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
function drawSpec(){const o=ctx('cF');if(!o)return;const{g,w,h}=o,f0=10,f1=170,X=f=>(f-f0)/(f1-f0)*w,s=lastSpec||(crust.nrec>600?crust.spec(f0,f1,240):null);const top=26,bot=h-24;if(s){let mx=1e-9;for(const v of s)mx=Math.max(mx,v);g.fillStyle=C.dur;g.beginPath();g.moveTo(0,bot);for(let i=0;i<s.length;i++)g.lineTo(i/(s.length-1)*w,bot-(s[i]/mx)**.7*(bot-top));g.lineTo(w,bot);g.fill()}
 g.textAlign='center';g.fillStyle=C.tom;let lx=-99;for(const f of[18,26,30,92.5,150]){g.fillRect(X(f)-1,16,2,8);if(X(f)-lx>26){g.fillText(f,X(f),12);lx=X(f)}}
 g.fillStyle=C.tea;lx=-99;for(let l=2;l<16;l++){const f=Math.sqrt((l-1)*(l+2))*crust.w0/6.28318;if(f>f1)break;g.fillRect(X(f)-1,bot,2,7);if(X(f)-lx>30&&X(f)<w-14){g.fillText(Math.round(f),X(f),h-3);lx=X(f)}}}
function lum(t,L){const E=L.E;if(t<0)return 1e35;const sp=E/.2/(1+Math.exp((t-.35)/.12)),x=clamp(1-t/390,0,1),ta=clamp(3e41*Math.sqrt(E/2e46),1e38,1e43)*x**1.8;const ph=t/per()*6.283,pr=per()>.8?.22+.78*(.5+.5*Math.cos(ph+L.seed))**2*(.75+.25*Math.cos(2*ph+1)):.6;return sp+ta*pr+1e35}
function drawLC(){const o=ctx('cL');if(!o)return;const{g,w,h}=o,Y=l=>h-16-(Math.log10(l)-35)/(48-35)*(h-26);g.textAlign='left';g.fillStyle=C.dim;for(const[a,b]of[[1e36,'10³⁶'],[1e41,'10⁴¹'],[1e47,'10⁴⁷ erg/s']]){g.fillStyle='#1d5a61';g.fillRect(0,Y(a),w,1);g.fillStyle=C.dim;g.fillText(b,4,Y(a)-4)}if(!lc)return;g.strokeStyle=C.tom;g.lineWidth=1.5;g.beginPath();for(let x=0;x<w;x+=.5){const t=x/w*410-8;if(t>lc.t)break;const y=Y(lum(t,lc));x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
function drawCat(){const m=mag()>.5,a=cat.filter(c=>c[1]===m).map(c=>c[0]).sort((x,y)=>y-x);$('catT').textContent=a.length<8?`${a.length} so far. Leave it running and a pattern shows up.`:`${a.length} quakes. Up the side, how many were at least this big; along the bottom, energy, both in factors of ten. A straight slope is the signature of earthquakes, avalanches, and real magnetar bursts.`;const o=ctx('cC');if(!o||!a.length)return;const{g,w,h}=o,x0=Math.floor(Math.log10(a[a.length-1])),x1=Math.max(x0+3,Math.ceil(Math.log10(a[0])+.2)),ym=Math.max(1,Math.log10(a.length)*1.1),X=e=>26+(Math.log10(e)-x0)/(x1-x0)*(w-40),Y=n=>h-24-Math.log10(n)/ym*(h-40);g.textAlign='center';for(let e=x0+1;e<x1;e++){g.fillStyle='#1d5a61';g.fillRect(X(10**e),8,1,h-32);g.fillStyle=C.dim;g.fillText('10'+sup(e),X(10**e),h-6)}g.fillStyle=C.dur;a.forEach((e,i)=>{g.beginPath();g.arc(X(e),Y(i+1),i<3?4:2.5,0,7);g.fill()})}
// ---------- view
const probeDir=()=>{const w=Math.max(wedge,.2),u=v3.add([D[0]*Math.cos(w),0,D[2]*Math.cos(w)],E2,Math.sin(w)),t=1.02;return[u[0]*Math.sin(t),Math.cos(t),u[2]*Math.sin(t)]};
const stage=$('stage'),cv=$('gl');let R={w:300,h:300,d:1,rail:98};
function size(){const r=stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,r.width<600?2:1.5);R={w:r.width,h:r.height,d,rail:$('rail').offsetWidth+16};const w=Math.round(r.width*d),h=Math.round(r.height*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
function starCam(small,t){const w=small?1:R.w,h=small?1:R.h,rw=small?0:R.rail,asp=w/h,fit=Math.min((w-rw)/h,1),P=v3.add([0,0,0],probeDir(),vis(radius())),z=small?0:sm(S.Z),d0=(small?1.26:1/.84)/(Math.tan(.30)*fit)+.15,dist=d0**(1-z)*.16**z;const tg=v3.add([0,0,0],P,z);
 let yaw=S.yaw-.62*qyaw*(1-z),pit=S.pit;if(small){yaw=Math.PI/4-.3;pit=.28}const sk=shake*(1-z)*.006*(calm?0:1),c=Scene.camera(yaw+sk*Math.sin(t*47),pit+sk*Math.sin(t*39),dist,tg,asp,small?0:-rw/w,small?(R.w<600?.20:.09):(R.w<600?.10:0)),far=Scene.camera(yaw,pit,.001,[0,0,0],asp,0,0);return{c,far,P}}
function starState(small,t){const{c,far,P}=starCam(small,t),m=mag();return{cam:c,camFar:far,dpr:R.d,small,t,phi,wedge,tilt:lerp(1.0,.42,m),mag:m,twist:lerp(0,.95,m)*(1-.55*clamp(alf,0,1)*(ev&&ev.f||0)),lines:S.lin?1:0,shake:calm?0:shake*m,beam:(1-m)*(S.lB>11?.55:.22)*(S.lin?1:0),bounds:[vis(geo.drip),vis(geo.pasta),vis(geo.cc),vis(geo.ic)],alf:alf*m,brk,flare,flash:small?0:flash,quake:ry(quakeP,phi),probe:P,probeR:Math.hypot(...P),showStrain:1,pix:2*Math.tan(.30)*(small?3.5:Math.hypot(...c.eye))/((small?R.w*.3:R.h)*R.d),hyp:S.hyp,seisP:mode==='quake'||S.tab==='qk'?v3.add([0,0,0],ry(v3.n(seis),phi),1.012):null}}
function matterState(t,small){const b=BAND[band()].id,p=prof(radius()),qn=PH.ion(Math.min(p.rho,PH.PASTA)),k=crust.near(...ry(probeDir(),-phi)),loc=crust.s[k]/crust.th[k];const a=(2*qn.Ac*1.66e-24/p.rho)**(1/3)*1e13,rn=clamp(1.25*qn.A**(1/3)/a,.075,.34);
 const o={t,alpha:1,yaw:mv.yaw+t*.05*(calm?0:1),pit:mv.pit,dist:mv.dist,strain:clamp(loc,0,1.1)*Math.min(.16,sig()*1.5+.02),slip,shake:calm?0:shake*.8,mag:mag(),hyp:S.hyp,rn,drip:0,vor:0,needle:0,g:0,fly:false,hot:0,L:43,off:small?[0,R.w<600?.22:.10]:[-R.rail/R.w,0]};
 if(b==='pasta'){o.kind='pas';o.g=md?md.g:0;o.L=md?md.L:43;o.fly=S.fly;o.nucleons=S.nuc;o.hot=md&&(S.shear||shake>.1)?clamp(Math.abs(md.strain)*2,0,1):0;if(small)o.dist=1.95;else o.dist=mv.dist*.98/Math.min(1,(R.w-R.rail)/R.h*1.05);if(S.fly){o.dist=0;o.f=1.15;o.org=fl.p;const h=fl.h;o.pit=Math.asin(clamp(-h[1],-1,1))+mv.pit-.32;o.yaw=Math.atan2(-h[0],-h[2])+mv.yaw-.6}else if(!small)o.off=[o.off[0],R.w<600?.16:.08]}
 else{o.kind={skin:'skin',outer:'lat',inner:'lat',core:'core',inn:'inn'}[b];o.org=[t*.05,t*.03+.2,t*.07];if(calm)o.org=[0,.2,0];o.dist=mv.dist;if(b==='inner'){o.drip=clamp(.4+bt(),0,1);o.vor=1}if(b==='skin')o.needle=clamp((S.lB-9.4)/3,0,1)}
 return o}
// autopilot: feel the density ahead and turn toward the emptiest way on
const fl={p:[.05,.05,.05],h:v3.n([.5,.12,.85]),ok:0};
function dens(p){if(!md)return 0;const G=40,f=[p[0]-md.g*p[1],p[1],p[2]].map(v=>((v+.5)%1+1)%1*G),i=f.map(Math.floor),u=f.map((v,k)=>v-i[k]);let s=0;for(let c=0;c<8;c++){const x=(i[0]+(c&1))%G,y=(i[1]+(c>>1&1))%G,z=(i[2]+(c>>2))%G;s+=md.f[(z*G+y)*G+x]*(c&1?u[0]:1-u[0])*(c>>1&1?u[1]:1-u[1])*(c>>2?u[2]:1-u[2])}return s}
function pilot(dt){if(!md)return;if(!fl.ok){let b=9;for(let k=0;k<600;k++){const p=[0,0,0].map(()=>Math.random()-.5),d=dens(p);if(d<b){b=d;fl.p=p}}fl.ok=1}
 let best=1e9,go=fl.h;for(let k=0;k<26;k++){const r=k?[0,0,0].map(()=>(Math.random()-.5)*1.5):[0,0,0],d=v3.n(v3.add(fl.h,r));let c=.004*(1-v3.dot(d,fl.h))+.003*Math.abs(d[1]);for(const L of[.05,.11,.19,.28])c+=dens(v3.add(fl.p,d,L))*(.35-L);if(c<best){best=c;go=d}}
 fl.h=v3.n(v3.add(fl.h,go,Math.min(1,dt*1.5)));fl.p=v3.add(fl.p,fl.h,dt*(calm?.02:.075))}
// ---------- main loop
function frame(now){requestAnimationFrame(frame);if(document.hidden)return;const dt=Math.min(.05,(now-last)/1e3||.016);last=now;T0+=dt;const t=T0;ft=lerp(ft,dt*1e3,.05);
 kv=lerp(kv,kst(),1-Math.exp(-dt*6));const bq=mode==='quake'&&ev.big;wedge=lerp(wedge,S.cut?(bq?.62:.86):0,1-Math.exp(-dt*(t<3?1.8:2.6)));qyaw=lerp(qyaw,bq&&!calm&&S.main==='star'?1:0,1-Math.exp(-dt*(bq?1.6:.7)));turns+=dt/per()*(mode==='quake'?.05:1);phi=(phi+(S.spin?6.28318*dt*vrate():0))%6.28318;
 // time
 if(mode==='load'){if(S.auto&&!hold){const k=crust.load(.012*dt*(.3+.7*Math.random()));if(k>=0)quake(false,k)}crust.fade(dt*.55)}
 else{const T=Math.min(dt,.034)*(ev.user?.05:.05);crust.run(T);ev.t+=T;if(!ev.done&&!crust.front.length)settle();if(crust.ev.area/12.566>.02&&!ev.big){ev.big=true;slowEnd=.7;$('boom').disabled=true}crust.fade(dt*(ev.t>.1?.35:.04));if(ev.big)brk=Math.max(brk,Math.min(1,ev.t/.05)*(mag()>.5?clamp(reach().d/(geo.R-geo.cc),.08,1):1));if(slip>0&&slip<1)slip=Math.min(1,slip+dt*2.2);
  if(ev.t>=slowEnd){mode='load';slip=0;$('boom').disabled=false;if(ev.big){lastSpec=crust.spec(10,170,240);hold=6;if(S.tab==='qk')drawSpec();if(W&&!S.shear)W.postMessage({shear:false})}else crust.nrec=ev.big?crust.nrec:0;crust.psi.fill(0);crust.vel.fill(0)}
  else if(ev.t>slowEnd-.06)for(let i=0;i<crust.n;i++){crust.vel[i]*=.96;crust.psi[i]*=.97}}
 hold=Math.max(0,hold-dt);flash*=Math.exp(-dt*1.5);flare*=Math.exp(-dt*(flare>.5?.28:.14));if(flare<.01)flare=0;alf*=Math.exp(-dt*.22);shake*=Math.exp(-dt*.42);if(shake<.01)shake=0;
 if(lc&&lc.t<402){lc.t+=lc.t<1?dt*.25:dt*24;}
 if(verdictT>0){verdictT-=dt;if(verdictT<=0)$('verdict').style.opacity=0}
 const ck=mode==='quake'?`Slowed 20×, ${(ev.t*1e3).toFixed(0)} ms after the break`:lc&&lc.t<400&&mag()>.5?`Sped up 24×, ${Math.round(lc.t)} s after the break`:S.auto?'Crust stress in time-lapse':'Crust stress on hold';const sp=spinText();if($('spinT').textContent!==sp)$('spinT').textContent=sp;if(S.tab==='st'&&$('turnN'))$('turnN').textContent=Math.floor(turns).toLocaleString('en-US');if($('clock').textContent!==ck){$('clock').textContent=ck;$('clock').className=mode==='quake'?'slow':''}
 crust.slopes();Scene.upload(crust,S.cut?wedge:.3,phi);
 if(S.fly&&S.main==='matter'&&BAND[band()].id==='pasta')pilot(dt);
 // draw
 const L=$('lens').getBoundingClientRect(),sr=stage.getBoundingClientRect(),d=R.d,H=cv.height,full=[0,0,cv.width,H],lr=[Math.round((L.left-sr.left+2)*d),Math.round(H-(L.bottom-sr.top-2)*d),Math.round((L.width-4)*d),Math.round((L.height-4)*d)];
 let al=S.main==='matter'?1:0;if(dive){dive.t+=dt/(calm?.25:1.05);const e=sm(dive.t);if(dive.to==='matter'){S.Z=lerp(dive.z,1,e);al=sm((dive.t-.62)/.36)}else{S.Z=lerp(1,0,e);al=1-sm(dive.t/.34)}if(dive.t>=1){S.main=dive.to;S.Z=0;dive=null;al=S.main==='matter'?1:0;sync()}}
 if(al<1)Scene.star(full,starState(false,t));if(al>0){const m=matterState(t,false);m.alpha=al;Scene.matter(full,m,q)}
 if(!dive){if(S.main==='star')Scene.matter(lr,matterState(t,true),Math.min(1,q*1.2));else Scene.star(lr,starState(true,t))}
 // keep it smooth: trade matter resolution for frame rate
 lowT+=dt;if(lowT>1.2){lowT=0;if(ft>30&&q>.36)q*=.84;else if(ft<19&&q<.95)q=Math.min(1,q*1.08)}
 if(S.tab==='qk'){if(mode==='quake'){drawSeis();if((frame.n=(frame.n|0)+1)%14===0&&ev.big)drawSpec()}if(lc&&lc.t<402)drawLC()}}
// ---------- input
const ptr=new Map();let moved=0,pinch=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=0;pinch=0});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);if(ptr.size===2){const a=[...ptr.values()],l=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pinch)zoom(Math.log(l/pinch)*.9);pinch=l;return}
 if(S.main==='star'){S.yaw-=dx*.006;S.pit=clamp(S.pit+dy*.005,-1.2,1.3)}else{mv.yaw-=dx*.007;mv.pit=clamp(mv.pit+dy*.006,-1.4,1.4)}});
const up=e=>{if(ptr.delete(e.pointerId)&&e.type==='pointerup'&&moved<7&&!ptr.size)tap(e);pinch=0};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(-e.deltaY*.0016)},{passive:false});
function zoom(d){if(dive)return;if(S.main==='star'){S.Z=clamp(S.Z+d*.55,0,1);if(S.Z>=.97)go('matter')}else{mv.dist*=Math.exp(-d);if(mv.dist>4.2){mv.dist=2.15;go('star')}mv.dist=clamp(mv.dist,.3,4.3)}}
function tap(e){if(S.main!=='star')return;const r=stage.getBoundingClientRect(),{c}=starCam(false,T0),nx=(e.clientX-r.left)/r.width*2-1,ny=1-(e.clientY-r.top)/r.height*2,a=(nx-c.shx)*c.asp/c.f,b=(ny-c.shy)/c.f,d=v3.n(v3.add(v3.add(v3.add([0,0,0],c.x,a),c.y,b),c.z,-1));let best=1e9,hit=null;
 if(wedge>.2)for(const s of[1,-1]){const u=v3.add([D[0]*Math.cos(wedge),0,D[2]*Math.cos(wedge)],E2,s*Math.sin(wedge)),n=v3.x(u,[0,1,0]),k=-v3.dot(c.eye,n)/v3.dot(d,n);if(k>0&&k<best){const p=v3.add(c.eye,d,k),x=v3.dot(p,u),l=Math.hypot(...p);if(x>0&&l<1){best=k;hit=['cut',l]}}}
 const bq=v3.dot(c.eye,d),q=bq*bq-v3.dot(c.eye,c.eye)+1;if(q>0){const k=-bq-Math.sqrt(q),p=v3.add(c.eye,d,k);if(Math.abs(Math.atan2(v3.dot(p,E2),v3.dot(p,D)))>wedge&&k<best)hit=['surf',p]}
 if(!hit)return;if(hit[0]==='cut'){setR(unvis(hit[1]));if(S.tab!=='in')tab('in')}else{seis=ry(hit[1],-phi);if(mode==='load')crust.nrec=0;tab('qk')}}
cv.addEventListener('keydown',e=>{const k=e.key;if(k==='ArrowLeft')S.yaw+=.1;else if(k==='ArrowRight')S.yaw-=.1;else if(k==='ArrowUp')S.pit=clamp(S.pit+.08,-1.2,1.3);else if(k==='ArrowDown')S.pit=clamp(S.pit-.08,-1.2,1.3);else if(k==='+'||k==='=')zoom(.2);else if(k==='-')zoom(-.2);else return;e.preventDefault()});
function go(to){if(dive)return;dive={to,t:0,z:S.Z};if(to==='star')S.Z=1;if(to==='matter'){mv.dist=2.15}wakeSoon()}const wakeSoon=()=>setTimeout(wake,60);
$('lens').onclick=()=>go(S.main==='star'?'matter':'star');
const rail=$('rail');rail.innerHTML=BAND.map(b=>`<div style="top:${b.a*100}%;height:${b.h*100}%;background:${b.c}">${b.n}</div>`).join('')+'<i id="knob"></i>';
const rp=e=>{const r=rail.getBoundingClientRect();S.u=clamp((e.clientY-r.top)/r.height,.004,.996);sync()};rail.addEventListener('pointerdown',e=>{rail.setPointerCapture(e.pointerId);rp(e);rail.onpointermove=rp});rail.addEventListener('pointerup',()=>rail.onpointermove=null);rail.addEventListener('pointercancel',()=>rail.onpointermove=null);
rail.addEventListener('keydown',e=>{const d={ArrowDown:.01,ArrowUp:-.01,PageDown:.08,PageUp:-.08}[e.key];if(d){S.u=clamp(S.u+d,.004,.996);sync();e.preventDefault()}});
// step through layers, and through each pasta shape
const stops=()=>{const a=[];for(const b of BAND)if(b.id==='pasta'){let l='';PASTA.forEach((p,i)=>{if(p.name!==l){let j=i;while(j+1<PASTA.length&&PASTA[j+1].name===p.name)j++;a.push(b.a+b.h*(((i+j)/2|0)+.5)/PASTA.length);l=p.name}})}else a.push(b.a+b.h*.5);return a};
$('dn').onclick=()=>{const s=stops().find(x=>x>S.u+.004);if(s){S.u=s;sync()}};$('up').onclick=()=>{const s=stops().reverse().find(x=>x<S.u-.004);if(s!==undefined){S.u=s;sync()}};
function tab(k){S.tab=k;for(const b of $('tabs').children)b.setAttribute('aria-selected',b.dataset.t===k);for(const x of['in','st','qk','re']){$('t-'+x).hidden=x!==k;if(x===k)$('t-'+x).scrollTop=0}if(k==='qk'){drawSeis();drawSpec();drawLC();drawCat()}}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)};
$('boom').onclick=()=>{if(mode==='quake'&&!ev.big){mode='load'}quake(true)};
$('wind').oninput=e=>{S.wind=+e.target.value;$('windO').textContent=S.wind+'%';if(mode==='load'){windUp();crust.seed--}hold=4};
$('hyps').innerHTML=HYP.map(h=>`<button aria-pressed="false">${h[0]}</button>`).join('');$('hyps').onclick=e=>{const i=[...$('hyps').children].indexOf(e.target);if(i>=0){S.hyp=i;sync()}};
$('pre').innerHTML=PRE.map(p=>`<button aria-pressed="false">${p.n}</button>`).join('');$('pre').onclick=e=>{const i=[...$('pre').children].indexOf(e.target);if(i<0)return;const p=PRE[i];S.pre=i;turns=0;S.mass=p.m;S.lB=Math.log10(p.B);S.lP=Math.log10(p.P);S.ls=-1;lc=null;flare=alf=0;syncIn();solve();syncStar();sync()};
let sv;for(const[id,k]of[['mass','mass'],['fld','lB'],['per','lP'],['sig','ls']])$(id).oninput=e=>{S[k]=+e.target.value;S.pre=-1;if(k==='mass'){clearTimeout(sv);sv=setTimeout(()=>{solve();syncStar();sync()},30)}syncStar();if(k==='lB'&&band()===0)sync()};
$('cut').onchange=e=>S.cut=e.target.checked;$('lin').onchange=e=>S.lin=e.target.checked;$('spin').onchange=e=>S.spin=e.target.checked;$('true').onchange=e=>S.tru=e.target.checked;$('auto').onchange=e=>S.auto=e.target.checked;
$('shear').onclick=()=>{S.shear=!S.shear;$('shear').setAttribute('aria-pressed',S.shear);W&&W.postMessage({shear:S.shear})};$('fly').onclick=()=>{S.fly=!S.fly;$('fly').setAttribute('aria-pressed',S.fly);if(S.fly&&S.nuc)$('nuc').click();if(S.fly&&S.main==='star')go('matter')};$('nuc').onclick=()=>{S.nuc=!S.nuc;$('nuc').setAttribute('aria-pressed',S.nuc);if(S.nuc&&S.fly)$('fly').click()};$('fresh').onclick=()=>plate(cookIdx);
$('sq').oninput=e=>{$('sqO').textContent=(+e.target.value).toFixed(3)+' per fm³';W&&W.postMessage({n:+e.target.value})};$('tp').oninput=e=>{$('tpO').textContent=(+e.target.value).toFixed(1)+' MeV';W&&W.postMessage({T:+e.target.value})};$('tpO').textContent='1.0 MeV';
$('hear').onclick=()=>hear(1);$('hear6').onclick=()=>hear(6);
document.addEventListener('visibilitychange',wake);
// ---------- go
function boot(d){if(calm)S.spin=false;S.u=stops()[3+[...new Set(PASTA.map(p=>p.name))].indexOf('Lasagna')];if(d&&d.S){Object.assign(S,d.S);S.Z=0;S.shear=false}crust=new Crust(5);solve();crust.seed=11;windUp();for(let i=0;i<crust.n;i++)crust.s[i]*=.86;let ok=false;try{ok=Scene.init(cv,crust)}catch(e){console.error(e)}
 if(!ok){$('clock').textContent='';say('This view needs WebGL 2','Your browser or device has it switched off, so the 3D star can’t draw. The text and numbers still work.',1e9);$('lens').hidden=true;$('boom').disabled=true;syncIn();syncStar();sync();return}
 size();const ro=new ResizeObserver(()=>{size();if(S.tab==='qk'){drawSeis();drawSpec();drawLC();drawCat()}});ro.observe(stage);syncIn();syncStar();sync();tab(S.tab);for(const k of['fly','nuc'])$(k).setAttribute('aria-pressed',S[k]);window.SIM={S,get crust(){return crust},get md(){return md},get q(){return q},get ft(){return ft},quake,tab,sync,go};requestAnimationFrame(frame)}
const hot=window.claude&&window.claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>({S}));if(hot&&hot.ready)hot.ready(boot);else boot(hot&&hot.data);
}
