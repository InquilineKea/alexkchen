(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('view'), scene=$('scene'), qs=()=>+scene.value;
const params={eye:[0,0,1.72],yaw:-Math.PI/2,pitch:0,view:'cut',time:0,paused:matchMedia('(prefers-reduced-motion: reduce)').matches};
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
const vert=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const frag=`#version 300 es
precision highp float;
out vec4 color;
uniform vec2 res;uniform vec3 eye;uniform float yaw,pitch,time,spacing,neck,diam,len,life,crowd,drive;uniform int mode,folds,lens,clipOn,outerOn,proteinOn;
float capsule(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-h*ba)-r;}
float disk(vec3 p,float halfw,float rad){vec2 d=vec2(abs(p.x)-halfw,length(p.yz)-rad);return length(max(d,0.))+min(max(d.x,d.y),0.)-.008;}
float lumen(vec3 p,int m){float n=floor(p.x/spacing+.5);float h=float(folds-1)*.5;float d=1e3;
for(int j=-1;j<=1;j++){float k=clamp(n+float(j),-h,h);vec3 q=p-vec3(k*spacing,0.,0.);float a=mod(k+h,2.)<.5?1.:-1.;
float body=m==1?capsule(q,vec3(0.,-.23,0.),vec3(0.,.23,0.),.038):disk(q,.012,.255);
float junction=capsule(q,vec3(0.,a*.22,0.),vec3(0.,a*.40,0.),neck);
d=min(d,min(body,junction));}return d;}
vec2 pick(vec2 a,vec2 b){return a.x<b.x?a:b;}
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
vec3 deform(vec3 p){return p+life*vec3(.013*sin(p.y*9.+p.z*5.+time*1.45)*sin(p.x*3.+time*.64),.013*sin(p.x*7.+p.z*4.+time*.91),.009*sin(p.x*5.+p.y*6.-time*.83));}
float enzyme(vec3 p){float k=clamp(floor(p.x/spacing+.5),-float(folds-1)*.5,float(folds-1)*.5);vec3 q=p-vec3(k*spacing,0,0);float angle=atan(q.z,q.y);float a=floor(angle/0.19+.5)*0.19;vec2 r=vec2(cos(a),sin(a));float face=q.x<0.?-1.:1.;vec3 center=vec3(face*.034,r*.248);vec3 joint=vec3(face*.018,r*.248);return min(length(q-center)-.010,capsule(q,joint,center,.003));}
vec2 geom(vec3 p0){vec3 p=deform(p0);
float outD,inD,cr;
if(mode==2){float c=len*.5+.33;vec3 q=vec3(abs(p.x)-c,p.yz);
outD=min(capsule(q,vec3(-.17,0,0),vec3(.17,0,0),.33),capsule(p,vec3(-c,0,0),vec3(c,0,0),diam*.5));
inD=min(capsule(q,vec3(-.17,0,0),vec3(.17,0,0),.292),capsule(p,vec3(-c,0,0),vec3(c,0,0),max(.014,diam*.5-.016)));
cr= max(disk(q,.012,.19),abs(q.x)-.02);
}else{outD=capsule(p,vec3(-.66,0,0),vec3(.66,0,0),.43);inD=capsule(p,vec3(-.66,0,0),vec3(.66,0,0),.39);cr=lumen(p,mode);}
float matrixD=max(inD,-cr);
float mem=abs(matrixD)-.004;
vec2 a=vec2(mem,abs(inD)>abs(cr)?3.:2.);
if(outerOn==1)a=pick(a,vec2(abs(outD)-.004,1.));
if(proteinOn==1&&mode==0)a=pick(a,vec2(enzyme(p),4.));
if(clipOn==1)a.x=max(a.x,p0.z);
return a;}
float gd(vec3 p){return geom(p).x;}
vec3 norm(vec3 p){vec2 e=vec2(.0009,0.);return normalize(vec3(gd(p+e.xyy)-gd(p-e.xyy),gd(p+e.yxy)-gd(p-e.yxy),gd(p+e.yyx)-gd(p-e.yyx)));}
void main(){
vec2 uv=(2.*gl_FragCoord.xy-res)/res.y;
vec3 f=vec3(cos(yaw)*cos(pitch),sin(pitch),sin(yaw)*cos(pitch)),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
vec3 rd=normalize(f+uv.x*r*.58+uv.y*u*.58);float t=.001;vec2 hit=vec2(0);bool ok=false;float haze=0.;vec3 glow=vec3(0.);
for(int i=0;i<160;i++){vec3 pos=eye+rd*t;hit=geom(pos);if(hit.x<.0013){ok=true;break;}float st=clamp(hit.x*.78,.0015,.095);t+=st;haze+=st*.045/(1.+length(pos)*length(pos));
// A visual tracer field, not molecular dynamics or a computed concentration.
if(crowd>.01){vec3 pp=pos*22.+vec3(time*.13,-time*.09,time*.07);vec3 cell=floor(pp);vec3 jitter=vec3(hash(cell),hash(cell+17.),hash(cell+29.));float dotp=exp(-38.*dot(fract(pp)-jitter,fract(pp)-jitter));float inBody=mode==2?exp(-6.*dot(pos.yz,pos.yz)):exp(-5.5*dot(pos.yz,pos.yz))*(1.-smoothstep(.65,1.15,abs(pos.x)));glow+=st*crowd*inBody*dotp*vec3(.08,.85,1.)*1.8;}if(t>5.5)break;}
vec3 bg=vec3(.019,.045,.084)+vec3(.035,.065,.085)*(1.-min(length(uv)*.42,1.));
if(!ok){color=vec4(bg+vec3(.025,.075,.09)*haze+glow,1.);return;}
vec3 pos=eye+rd*t,n=norm(pos);if(dot(n,rd)>0.)n=-n;
vec3 c=hit.y<1.5?vec3(.37,.48,.61):(hit.y<2.5?vec3(.08,.53,.6):vec3(.95,.43,.12));
if(hit.y>3.5)c=vec3(.96,.74,.34);
if(hit.y>2.5&&hit.y<3.5){float rim=smoothstep(.215,.26,length(pos.yz));c=mix(c,vec3(1.,.87,.42),rim*.75);}
if(lens==1){float p=exp(-pow((pos.x-.48*sin(time*.6))/.14,2.));c=mix(c,vec3(1.,.24,.06),p*.83);}
if(lens==2)c=hit.y<1.5?vec3(.57,.65,.73):(hit.y<2.5?vec3(.16,.75,.9):vec3(.87,.37,.88));
float diffuse=max(dot(n,normalize(vec3(.3,.75,.8))),0.);
float wave=.5+.5*sin(time*2.7-pos.x*16.+pos.y*5.);float micro=.92+.08*sin(pos.x*150.+sin(pos.y*85.))*sin(pos.z*110.+pos.y*50.);c*=micro;float edge=pow(1.-abs(dot(n,rd)),2.);
float spec=pow(max(dot(reflect(-normalize(vec3(.3,.75,.8)),n),-rd),0.),28.);
float occ=clamp(gd(pos+n*.018)/.018,.15,1.);
vec3 bounce=vec3(.08,.24,.34)*max(dot(n,normalize(vec3(-.7,-.2,-.4))),0.);vec3 col=c*(.25+.73*diffuse)*(.55+.45*occ)+vec3(.35,.64,.78)*edge*.35+spec*.42+bounce;
if(hit.y>2.5)col+=drive*life*(.07+.20*pow(wave,5.))*vec3(1.,.45,.09);if(hit.y>3.5)col+=drive*life*.19*vec3(1.,.72,.19)*(.6+.4*sin(time*4.+pos.x*22.));col+=glow;
col=mix(col,bg,1.-exp(-t*.10));color=vec4(pow(max(col,0.),vec3(.84)),1.);}
`;
let program,loc={},ready=false,frame=0,dirty=true;
function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
try{if(!gl)throw Error('WebGL2 not available');program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vert));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const at=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);for(const k of ['res','eye','yaw','pitch','time','spacing','neck','diam','len','life','crowd','drive','mode','folds','lens','clipOn','outerOn','proteinOn'])loc[k]=gl.getUniformLocation(program,k);ready=true;$('renderStatus').textContent='WebGL2 ready · living geometry, visual tracers and enzyme rows.'}catch(e){$('fallback').hidden=false;canvas.style.display='none';$('renderStatus').textContent='Static alternative active: '+e.message.slice(0,180);}
const descriptions={cut:['Cutaway architecture','A section through the near half exposes the double membrane and crista invaginations. Gold highlights are schematic rims, not a protein-density measurement.'],matrix:['Matrix flight','The matrix is inside the inner boundary membrane but outside crista lumens. Fly between cristae to see how the folded membrane occupies the matrix.'],lumen:['Intracristal lumen','You are in the narrow space enclosed by the inner membrane. It is topologically continuous with the intermembrane space through crista junctions.'],neck:['Crista junction','A narrow aperture connects the intracristal lumen to IMS. The diameter slider changes the modeled junction; it does not calculate proton trapping or actual voltage.'],tunnel:['Mitochondrial nanotunnel','A double-membrane corridor links two modeled mitochondria. In this open-tunnel illustration, matrix continuity is assumed; real connectivity and transport must be measured.']};
function setView(v){params.view=v;let mode=qs();let spacing=1.08/(+$('count').value-1);
if(v==='tunnel'){scene.value='2';params.eye=[0,0,0];params.yaw=0;params.pitch=0;$('clip').checked=false;}
else {if(mode===2){scene.value='0';mode=0;}
if(v==='cut'){params.eye=[0,0,1.72];params.yaw=-Math.PI/2;params.pitch=0;$('clip').checked=true;}
if(v==='matrix'){params.eye=[spacing*.5,0,0];params.yaw=-.55;params.pitch=.14;$('clip').checked=false;}
if(v==='lumen'){params.eye=[0,0,0];params.yaw=Math.PI/2;params.pitch=.10;$('clip').checked=false;}
if(v==='neck'){const a=((+$('count').value-1)/2)%2===0?1:-1;params.eye=[0,a*.30,0];params.yaw=0;params.pitch=a*1.48;$('clip').checked=false;}}
if(v==='tunnel')$('route').value='tunnel';else $('route').value='neck';
document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));
$('regionTitle').textContent=descriptions[v][0];$('regionText').textContent=descriptions[v][1];refresh();}
function refresh(){
$('countO').textContent=$('count').value;$('neckO').textContent=$('neck').value+' nm';$('diamO').textContent=$('diam').value+' nm';$('lengthO').textContent=(+$('length').value).toFixed(1)+' µm';
$('cameraLabel').textContent=descriptions[params.view][0]+' · '+scene.selectedOptions[0].textContent;
const dist=+$('length').value;if(qs()===2)$('scaleLabel').textContent='Tunnel: '+$('diam').value+' nm × '+dist.toFixed(1)+' µm';else $('scaleLabel').textContent='Model width: 0.86 µm · junction '+$('neck').value+' nm';
const tunnel=$('route').value==='tunnel',d=tunnel?+$('diam').value-32:+$('neck').value,L=tunnel?dist:+$('neckLength').value/1000,D=+$('diff').value,V=+$('vol').value,A=Math.PI*(d/2000)**2,G=D*A/L,T=Math.log(2)*V/(2*G);
$('diffO').textContent=D;$('volO').textContent=V.toFixed(2);$('neckLengthO').textContent=$('neckLength').value;
$('areaO').textContent=Math.round(A*1e6).toLocaleString();$('gO').textContent=G.toPrecision(3);$('tO').textContent=T.toPrecision(3);
$('calculation').textContent='For a '+d+' nm aqueous diameter and '+L.toFixed(3)+' µm length, the idealized half-time is '+T.toPrecision(3)+' s. Doubling diameter alone would increase conductance fourfold.'+(tunnel?' The model subtracts 32 nm from outer diameter to represent its two membrane layers + IMS; not a measured inner diameter.':'');
$('motionO').textContent=$('motion').value+'%';$('crowdO').textContent=$('crowd').value+'%';$('driveO').textContent=$('drive').value+'%';dirty=true;}
function draw(now){if(!ready)return;const pulse=(!params.paused&&($('animate').checked||+$('lens').value===1));if(pulse&&now-(params.last||0)>50){params.last=now;params.time=now/1000;dirty=true;}if(dirty){const box=canvas.getBoundingClientRect();const limit=+$('quality').value?1040:(pulse?500:680);const width=Math.max(2,Math.min(limit,Math.floor(box.width))),height=Math.max(2,Math.floor(width*box.height/Math.max(box.width,1)));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}gl.viewport(0,0,width,height);gl.uniform2f(loc.res,width,height);gl.uniform3fv(loc.eye,params.eye);for(const [k,v]of Object.entries({yaw:params.yaw,pitch:params.pitch,time:params.time,spacing:1.08/(+$('count').value-1),neck:+$('neck').value/2000,diam:+$('diam').value/1000,len:+$('length').value,life:$('animate').checked?+$('motion').value/100:0,crowd:+$('crowd').value/100,drive:+$('drive').value/100}))gl.uniform1f(loc[k],v);for(const[k,v]of Object.entries({mode:qs(),folds:+$('count').value,lens:+$('lens').value,clipOn:+$('clip').checked,outerOn:+$('outer').checked,proteinOn:+$('proteins').checked}))gl.uniform1i(loc[k],v);gl.drawArrays(gl.TRIANGLES,0,3);dirty=false;}frame=requestAnimationFrame(draw);}
function move(key){const f=[Math.cos(params.yaw)*Math.cos(params.pitch),Math.sin(params.pitch),Math.sin(params.yaw)*Math.cos(params.pitch)],r=[-Math.sin(params.yaw),0,Math.cos(params.yaw)];let a=key==='forward'?f:key==='back'?f.map(x=>-x):key==='right'?r:r.map(x=>-x);let step=params.view==='neck'||params.view==='lumen'?.012:.055;params.eye=params.eye.map((x,i)=>Math.max(-4,Math.min(4,x+a[i]*step)));dirty=true;}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>move(b.dataset.move));$('reset').onclick=()=>setView(params.view);
scene.onchange=()=>{if(qs()===2){setView('tunnel');params.eye=[0,0,Math.max(1.8,+$('length').value*.65+1)];params.yaw=-Math.PI/2;$('clip').checked=true;params.view='tunnel';refresh();}else setView('cut');};for(const id of ['count','neck','diam','length','lens','clip','outer','quality','route','diff','vol','neckLength','animate','motion','crowd','drive','proteins'])$(id).addEventListener('input',refresh);
$('pause').onclick=()=>{params.paused=!params.paused;$('pause').setAttribute('aria-pressed',String(params.paused));$('pause').textContent=params.paused?'Resume life':'Pause life';dirty=true;};
let drag=null;canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});});canvas.addEventListener('pointermove',e=>{if(!drag)return;params.yaw+=(e.clientX-drag[0])*.007;params.pitch=Math.max(-1.53,Math.min(1.53,params.pitch-(e.clientY-drag[1])*.007));drag=[e.clientX,e.clientY];dirty=true;});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);canvas.addEventListener('keydown',e=>{const m={w:'forward',ArrowUp:'forward',s:'back',ArrowDown:'back',a:'left',ArrowLeft:'left',d:'right',ArrowRight:'right'};if(m[e.key]){e.preventDefault();move(m[e.key]);}});window.addEventListener('resize',()=>dirty=true);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;cancelAnimationFrame(frame);$('fallback').hidden=false;canvas.style.display='none';$('renderStatus').textContent='Graphics context lost. Reload to retry.';});
if(params.paused){$('pause').textContent='Resume life';$('pause').setAttribute('aria-pressed','true');}refresh();if(ready)frame=requestAnimationFrame(draw);
})();