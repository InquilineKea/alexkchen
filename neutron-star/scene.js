// WebGL2 renderer: the star (cutaway, field, cracks, waves) and the matter view (ray-marched microscope).
const Scene=(()=>{
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
const vec3 PET=vec3(.016,.115,.135),CRM=vec3(.98,.93,.81),DUR=vec3(.95,.765,.36),TOM=vec3(1.,.31,.17),TEA=vec3(.36,.78,.74),ICE=vec3(.80,.91,.86);
float h1(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 h3(vec3 p){return vec3(h1(p),h1(p+31.7),h1(p+77.1));}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .55*vn(p)+.28*vn(p*2.1+3.)+.17*vn(p*4.3+7.);}
`;
const FS_OUT=`out vec4 o;`;
let gl,cv,P={},B={},V={},T={},fbo=null,ok=false;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)&&!gl.isContextLost()){const e=gl.getShaderInfoLog(x);console.error(e,s.split('\n').slice(0,3).join(' '));throw Error('shader: '+e)}return x};
function prog(v,f){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,HEAD+v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,HEAD+FS_OUT+f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=[gl.getUniformLocation(p,a.name),a.type]}return{p,u}}
let cur;const use=(k,U)=>{cur=typeof P[k]==='function'?P[k]=P[k]():P[k];gl.useProgram(cur.p);set(U)};
const set=U=>{for(const k in U){const q=cur.u[k];if(!q)continue;const v=U[k],l=q[0];switch(q[1]){case gl.FLOAT:gl.uniform1f(l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(l,v);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(l,false,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(l,false,v);break;default:gl.uniform1i(l,v)}}};
const buf=(d,dyn,t)=>{const b=gl.createBuffer();t=t||gl.ARRAY_BUFFER;gl.bindBuffer(t,b);gl.bufferData(t,d,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);return b};
function vao(list,idx){const v=gl.createVertexArray();gl.bindVertexArray(v);for(const[loc,b,n,stride=0,off=0]of list){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride,off)}if(idx)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bindVertexArray(null);return v}
// ---- vectors
const v3={add:(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],x:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],n:a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]}};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
const S2=Math.SQRT1_2,D=[S2,0,S2],E2=[S2,0,-S2]; // wedge direction and its sideways partner
function camera(yaw,pit,dist,tgt,asp,shx,shy){const f=1/Math.tan(.30),cp=Math.cos(pit),dir=[Math.sin(yaw)*cp,Math.sin(pit),Math.cos(yaw)*cp],eye=v3.add(tgt,dir,dist),z=dir,x=v3.n(v3.x([0,1,0],z)),y=v3.x(z,x),n=.01,F=60;
 const Vw=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-v3.dot(x,eye),-v3.dot(y,eye),-v3.dot(z,eye),1]);
 const Pr=new Float32Array([f/asp,0,0,0,0,f,0,0,-shx,-shy,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0]);return{m:mul(Pr,Vw),eye,x,y,z,f,asp,shx,shy}}
const VQ=`in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}`;
// ================= programs
function programs(){
P.bg=prog(VQ,`in vec2 q;uniform float uA;void main(){float r=length((q-vec2(0.,.1))*vec2(uA,1.));vec3 c=mix(vec3(.024,.17,.19),vec3(.008,.062,.078),smoothstep(.1,1.5,r));o=vec4(c+(h1(vec3(gl_FragCoord.xy,1.))-.5)*.008,1.);}`);
P.stars=prog(`layout(location=0)in vec4 a;uniform mat4 uM;uniform float uR,uD;out float b;void main(){float c=cos(uR),s=sin(uR);vec3 p=vec3(a.x*c+a.z*s,a.y,a.z*c-a.x*s)*30.;gl_Position=uM*vec4(p,1.);b=a.w;gl_PointSize=(1.+2.2*a.w*a.w)*uD;}`,`in float b;void main(){float d=length(gl_PointCoord-.5);o=vec4(CRM*smoothstep(.5,.1,d)*(.25+.75*b),1.);}`);
P.surf=prog(`layout(location=0)in vec3 a;layout(location=1)in vec4 s;layout(location=2)in vec3 g;uniform mat4 uM;uniform mat3 uQ;out vec3 w,G,bd;out vec4 S;void main(){bd=a;w=uQ*a;S=s;G=uQ*g;gl_Position=uM*vec4(w*(1.+clamp(s.x*.05,-.02,.02)),1.);}`,
`in vec3 w,G,bd;in vec4 S;uniform vec3 uE,uMg,uD,uS;uniform float uW,uT,uMag,uStr,uPix;
vec2 cell(vec3 x){vec3 i=floor(x),f=fract(x);float a=9.,b=9.;for(int X=-1;X<2;X++)for(int Y=-1;Y<2;Y++)for(int Z=-1;Z<2;Z++){vec3 g=vec3(X,Y,Z);float d=length(g+h3(i+g)-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
void main(){vec3 n=normalize(w);if(abs(atan(dot(w,uS),dot(w,uD)))<uW)discard;
 vec3 v=normalize(uE-w);vec3 N=normalize(n-1.0*(G-n*dot(G,n)));float mu=max(dot(n,v),0.);
 vec3 bn=normalize(bd);float t=fbm(bn*7.),t2=vn(bn*34.),pt=smoothstep(.38,.66,fbm(bn*2.3+4.));vec3 c=mix(CRM,ICE,.35+.35*t);c*=.86+.16*t2;c=mix(c*vec3(.74,.84,.86),c*vec3(1.06,.96,.80),pt);
 float md=abs(dot(n,uMg)),pole=smoothstep(.93,.985,md);c=mix(c,vec3(1.,.74,.42),smoothstep(.84,.95,md)*.65);c=mix(c,vec3(1.,.98,.90)*1.35,pole*.9);
 float st=smoothstep(.72,1.02,S.y)*uStr;c=mix(c,mix(DUR,TOM,smoothstep(.2,.9,st)),st*.8);
 c=mix(c,TEA*.75,clamp(-S.x*14.,0.,.75));c=mix(c,vec3(1.,.72,.42),clamp(S.x*14.,0.,.7));
 float L=dot(N,normalize(vec3(-.35,.8,.55)));c*=.46+.58*clamp(L*.5+.5,0.,1.)+.12*pole;c*=.42+.62*pow(mu,.55);
 if(S.w>.03){vec2 k=cell(bn*8.5+.35*vec3(vn(bn*22.),vn(bn*22.+9.),vn(bn*22.+5.)));float e=k.y-k.x,px=uPix*13.,wd=max(.012+.055*S.w,px),ln=smoothstep(wd+px,max(wd-px,0.),e)*clamp((.02+.07*S.w)/px,.35,1.);
  vec3 hot=mix(TOM*.9,vec3(1.,.86,.52),S.z*S.z);c=mix(c,mix(vec3(.05,.03,.03),hot,smoothstep(.0,.25,S.z+.55*S.w*uMag)),ln*smoothstep(.03,.2,S.w));c=mix(c,c*vec3(1.05,.62,.42),S.z*.55*smoothstep(.55,.0,e));}
 o=vec4(c,1.);}`);
P.cut=prog(`layout(location=0)in vec2 a;uniform mat4 uM;uniform vec3 uU;out vec2 q;out vec3 w;void main(){q=a;w=uU*a.x+vec3(0.,a.y,0.);gl_Position=uM*vec4(w,1.);}`,
`in vec2 q;in vec3 w;uniform vec4 uB;uniform float uRow,uT,uMag,uAlf,uBrk,uPr,uHyp;uniform vec3 uMg;uniform mat3 uQ;uniform sampler2D uMer;
float ln(float x,float k){float f=fract(x)-.5,d=fwidth(x);return smoothstep(k+d,k,abs(f))*smoothstep(1.2,.3,d);}
void main(){float r=length(q);if(r>1.)discard;float th=acos(clamp(q.y/max(r,1e-4),-1.,1.)),fw=fwidth(r);vec4 M=texture(uMer,vec2(th/3.14159,uRow));
 vec3 c;float cc=uB.z;bool crust=r>cc;float arc=th*r;
 if(r>uB.x){float k=(r-uB.x)/(1.-uB.x);c=mix(ICE*.80,ICE,k);vec2 g=vec2(arc,r-uB.x)*vec2(150.,150.);g.x+=.5*floor(mod(g.y,2.));float d=length(fract(g)-.5);c=mix(c,PET*2.4,smoothstep(.24,.16,d)*.55*smoothstep(1.,.35,fwidth(g.y)));}
 else if(r>uB.y){float k=(r-uB.y)/(uB.x-uB.y);c=mix(DUR,mix(DUR,ICE,.45),k);vec2 g=vec2(arc,r-uB.y)*100.;g.x+=.5*floor(mod(g.y,2.));float d=length(fract(g)-.5);c=mix(c,vec3(.42,.22,.07),smoothstep(.36,.26,d)*.6*smoothstep(1.,.35,fwidth(g.y)));}
 else if(crust){float k=(r-uB.z)/(uB.y-uB.z);c=mix(vec3(.74,.13,.09),TOM,k);float wv=.10*sin(arc*90.)+.05*sin(arc*41.+2.);float y=(k+wv)*4.;float lin=ln(y,.17);float br=smoothstep(.45,.95,k);float dots=smoothstep(.2,.5,abs(fract(arc*34.)-.5));c=mix(c,CRM,lin*mix(1.,dots,br)*.92);}
 else if(r>uB.w){float k=(r-uB.w)/(uB.z-uB.w);c=mix(vec3(.05,.33,.37),vec3(.07,.45,.47),k);float sh=vn(vec3(q*vec2(5.,2.),uT*.08));c*=.82+.36*sh;
  float xw=q.x*26.+.5*sin(q.y*5.+uT*.5+floor(q.x*26.)*2.);c+=TEA*.34*ln(xw,.035);c+=CRM*.05*step(.985,h1(floor(vec3(q*220.,uT*2.))));}
 else{float k=r/uB.w;vec3 pp=(w*uQ)*7.+vec3(3.1,uT*.10,1.7);pp+=1.6*vec3(vn(pp*1.3),vn(pp*1.3+5.),0.);float f=fbm(pp);vec3 a=mix(vec3(.02,.20,.25),vec3(.16,.56,.56),f);vec3 hy=uHyp<.5?TEA:uHyp<1.5?TOM:uHyp<2.5?DUR:CRM;c=mix(a,hy,smoothstep(.52,.72,f)*(1.-.55*k));c+=hy*.18*exp(-k*k*5.);}
 // boundaries
 for(int i=0;i<4;i++){float b=i==0?uB.x:i==1?uB.y:i==2?uB.z:uB.w;c=mix(c,vec3(.02,.09,.1),smoothstep(fw*1.6,fw*.4,abs(r-b))*(i==3?.45:.75));}
 // interior field of a magnetar: poloidal contours + buried toroidal ring
 if(uMag>.01){float m=dot(w,uMg),s2=max(r*r-m*m,0.),f=s2*(1.-.62*r*r)*(crust?.9:1.);float L=ln(f*22.-uAlf*.5*sin(uT*9.),.03);float tor=smoothstep(.27,.34,f);c=mix(c,CRM,L*.55*uMag);c=mix(c,mix(TOM,DUR,.5+.5*sin(f*260.-uT*2.)),tor*.62*uMag);}
 // shear waves live only in the solid crust; magnetar core answers with slower waves along the field
 if(crust){float p=M.x*16.;c=mix(c,vec3(1.,.97,.86),clamp(p,0.,.75));c=mix(c,vec3(.02,.22,.25),clamp(-p,0.,.75));
  float dp=(1.-r)/(1.-cc);float jag=th*70.+2.2*(vn(vec3(r*60.,th*30.,1.))-.5);float ck=smoothstep(.13,.0,abs(fract(jag)-.5))*step(h1(vec3(floor(jag),uRow,3.)),.7)*step(dp,uBrk*(.6+.5*h1(vec3(floor(jag),2.,2.))));float g=smoothstep(.05,.4,M.w);c=mix(c,mix(vec3(.04,.02,.02),mix(TOM,vec3(1.,.95,.75),M.z),clamp(M.z*2.,0.,1.)),ck*g);c+=TOM*M.z*.35;}
 else c+=TEA*uAlf*.35*sin(dot(w,uMg)*42.-uT*7.)*smoothstep(0.,.2,r);
 c*=.80+.28*smoothstep(-1.,1.,q.y)+.04*uRow;c*=1.-.35*exp(-q.x*16.);
 // probe ring
 float pr=smoothstep(fw*1.7,fw*.6,abs(r-uPr));c=mix(c,vec3(1.),pr*.55*step(.35,fract(th*14.)));
 o=vec4(c,1.);}`);
P.line=prog(`layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec4 c;uniform mat4 uM;uniform mat3 uR;uniform float uTw,uSh,uT,uPx,uAs,uWid;uniform vec3 uD;out vec2 s;out float A;
vec3 tw(vec3 p){float an=uTw*p.y/length(p)*(1.6-.18*length(p));an+=uSh*.10*sin(uT*11.+c.w*40.+length(p)*1.6);float C=cos(an),S=sin(an);return uR*vec3(p.x*C+p.z*S,p.y,p.z*C-p.x*S);}
void main(){vec3 pa=tw(a),pb=tw(b);vec4 x=uM*vec4(pa,1.),y=uM*vec4(pb,1.);vec2 d=(y.xy/y.w-x.xy/x.w)*vec2(uAs,1.);d=normalize(d+1e-6);vec2 n=vec2(-d.y/uAs,d.x);x.xy+=n*c.x*uWid*uPx*x.w;gl_Position=x;s=vec2(c.x,c.y);
 float face=dot(normalize(pa*vec3(1.,.6,1.)),uD);A=mix(1.,.05,smoothstep(.1,.55,face));}`,
`in vec2 s;in float A;uniform vec3 uC;uniform float uI,uT;void main(){float e=1.-abs(s.x);float f=.65+.35*sin(s.y*30.-uT*3.);o=vec4(uC*uI*f*A*smoothstep(0.,.8,e)*smoothstep(0.,.06,s.y)*smoothstep(1.,.94,s.y),0.);}`);
P.part=prog(`layout(location=0)in vec4 a;uniform mat4 uM;uniform mat3 uR;uniform float uT,uF,uPd;uniform vec3 uQ;out float A;out float h;void main(){float L=1.35+3.4*a.x*a.x,lm=acos(sqrt(1./L)),l=lm*sin(uT*(1.2+2.*a.z)+a.w*6.28),r=L*cos(l)*cos(l),ph=a.y*6.283;vec3 p=uR*vec3(r*cos(l)*cos(ph),r*sin(l),r*cos(l)*sin(ph));vec3 f1=uR*vec3(cos(lm)*cos(ph),sin(lm),cos(lm)*sin(ph)),f2=uR*vec3(cos(lm)*cos(ph),-sin(lm),cos(lm)*sin(ph));float k=max(dot(f1,uQ),dot(f2,uQ));A=uF*smoothstep(.45,.95,k);h=a.z;gl_Position=uM*vec4(p,1.);gl_PointSize=A<.01?0.:(1.5+4.*a.z)*uPd*3.2/gl_Position.w;}`,`in float A,h;void main(){float d=length(gl_PointCoord-.5);o=vec4(mix(TOM,CRM,h)*A*smoothstep(.5,.0,d),0.);}`);
P.glow=prog(`layout(location=0)in vec2 a;uniform mat4 uM;uniform vec3 uP,uX,uY;uniform float uR;out vec2 q;void main(){q=a;gl_Position=uM*vec4(uP+(uX*a.x+uY*a.y)*uR,1.);}`,`in vec2 q;uniform vec3 uC;uniform float uI,uK;void main(){float r=length(q);if(r>1.)discard;o=vec4(uC*uI*(exp(-r*r*uK)-exp(-uK)),0.);}`);
P.beam=prog(`layout(location=0)in vec2 a;uniform mat4 uM;uniform vec3 uA,uE;out vec2 q;void main(){vec3 s=normalize(cross(uA,uE));q=a;float l=1.+a.y*4.5;gl_Position=uM*vec4(uA*l+s*a.x*(.05+.17*(l-1.)),1.);}`,`in vec2 q;uniform float uI;void main(){float e=exp(-q.x*q.x*5.)-exp(-5.);o=vec4(mix(CRM,TEA,q.y)*e*uI*pow(1.-q.y,1.6),0.);}`);
P.flat=prog(VQ,`uniform vec4 uC;void main(){o=uC;}`);
P.blit=prog(VQ,`in vec2 q;uniform sampler2D uS;uniform float uA;void main(){o=vec4(texture(uS,q*.5+.5).rgb,uA);}`);
P.dot=prog(`uniform mat4 uM;uniform vec3 uP;uniform float uS;void main(){gl_Position=uM*vec4(uP,1.);gl_Position.z-=.002*gl_Position.w;gl_PointSize=uS;}`,`void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;vec3 c=d>.72?vec3(.02,.09,.1):d>.5?CRM:TOM;o=vec4(c,1.);}`);
// ---- matter: shared ray set-up
const RAY=`in vec2 q;uniform float uA,uF,uT,uSt,uSlip,uShk;uniform vec3 uPo;uniform mat3 uC;uniform vec2 uOf;
const vec3 LG=vec3(-.42,.76,.49);vec3 bgc(vec3 d){return mix(vec3(.010,.075,.092),vec3(.03,.20,.22),clamp(d.y*.5+.5,0.,1.));}
vec3 lit(vec3 c,vec3 n,vec3 d){float l=dot(n,LG)*.5+.5;float s=pow(max(dot(reflect(d,n),LG),0.),26.);float f=pow(1.-max(dot(n,-d),0.),3.);return c*(.20+.92*l*l)+s*.24*CRM+f*.16*TEA;}
void ray(out vec3 a,out vec3 d){vec2 u=(q-uOf)*vec2(uA,1.);d=normalize(uC*vec3(u,-uF));a=uPo;}`;
// crystal crust
P.lat=()=>prog(VQ,RAY+`uniform float uRn,uDrip,uVor;
vec3 wp(vec3 p){p.x+=uSt*p.y;float up=step(.25,p.y);p.x+=uSlip*(up-.5);p+=uShk*.10*sin(vec3(p.y*2.+uT*21.,p.z*2.+uT*17.,p.x*2.+uT*25.));return p;}
float map(vec3 p,out vec3 id){p=wp(p);vec3 a=floor(p+.5),b=floor(p)+.5;vec3 da=p-a,db=p-b;vec3 j1=(h3(a)-.5)*.05*sin(uT*4.+h1(a)*40.),j2=(h3(b)-.5)*.05*sin(uT*4.+h1(b)*40.);da+=j1;db+=j2;float x=length(da),y=length(db);vec3 d;if(x<y){id=a;d=da;}else{id=b;d=db;x=y;}
 d/=max(x,1e-4);float bm=.5+.5*sin(d.x*9.+h1(id)*9.)*sin(d.y*9.+2.)*sin(d.z*9.+4.);return x-uRn*(1.-.16*bm);}
void main(){vec3 a,d;ray(a,d);vec3 c=bgc(d),id,g=vec3(0.);float t=.02,hz=0.;bool hit=false;for(int i=0;i<84;i++){vec3 p=a+d*t;float m=map(p,id);if(m<.002){hit=true;break;}
  if(uVor>.01){vec3 x=p-vec3(.25,0.,.25);float dd=length(x.xz-.12*vec2(sin(p.y*1.7+uT*.6),cos(p.y*1.3+uT*.4)));float sw=.6+.4*sin(atan(x.z,x.x)*3.-uT*5.+dd*14.+p.y*2.);g+=TEA*uVor*.010*sw/(dd*dd*9.+.10);}
  t+=min(max(m*.8,.012),.22);if(t>13.)break;}
 vec3 D=vec3(0.);float fog=exp(-t*t*.018);
 if(hit){vec3 p=a+d*t,k;vec2 e=vec2(.004,0.);float m=map(p,k);vec3 n=normalize(vec3(map(p+e.xyy,k)-m,map(p+e.yxy,k)-m,map(p+e.yyx,k)-m));map(p,k);vec3 dir=normalize(wp(p)-k);float nuc=vn(dir*5.+k*3.);vec3 b=nuc>.5?mix(DUR,CRM,.15):mix(TEA,CRM,.35);b=mix(b,TOM,clamp(uSt*5.-.12,0.,.55)*smoothstep(1.4,.0,abs(p.y-.25)));c=mix(c,lit(b,n,d),fog);}
 // free electrons (and dripped neutrons) as passing motes
 for(int i=0;i<4;i++){float z=.7+float(i)*.9;vec3 p=a+d*z;if(hit&&z>t)break;vec3 r=p*(3.+float(i));r.y+=uT*(.8+.4*float(i));vec3 I=floor(r);vec3 h=h3(I+float(i)*17.);float s=length(fract(r)-.25-h*.5);D+=mix(TEA*.8,CRM,step(uDrip,h.z))*smoothstep(.06,.0,s)*(.25+.5*uDrip)*step(.5,h.x);}
 c+=D+g*(hit?1.:.8);c+=TEA*.02*uDrip*min(t,8.);o=vec4(c,1.);}`);
// thin skin: atoms, squeezed to needles along B in a magnetar
P.skin=()=>prog(VQ,RAY+`uniform float uNe;
float map(vec3 p,out vec3 id){float bst=9.;for(int k=0;k<2;k++){vec3 s=p+vec3(.5,.37,.61)*float(k);s.y+=uT*.05*(k==0?1.:-1.)*(1.-uNe);vec3 i=floor(s),f=fract(s)-.5,h=h3(i+float(k)*13.);f-=(h-.5)*vec3(.42,mix(.42,.06,uNe),.42);float H=.40*uNe;f.y-=clamp(f.y,-H,H);float d=length(f)-mix(.085+.05*h.x,.045,uNe);if(d<bst){bst=d;id=i+float(k)*13.;}}return bst*.75;}
void main(){vec3 a,d;ray(a,d);vec3 c=bgc(d),id,gl=vec3(0.);float t=.02;bool hit=false;for(int i=0;i<80;i++){float m=map(a+d*t,id);if(m<.003){hit=true;break;}float w=min(max(m,.015),.3);gl+=mix(ICE,TOM,uNe*.7)*w*.35*exp(-t*.25)*.004/(m*m+.004);t+=w;if(t>14.)break;}
 if(hit){vec3 p=a+d*t,k;vec2 e=vec2(.004,0.);float m=map(p,k);vec3 n=normalize(vec3(map(p+e.xyy,k)-m,map(p+e.yxy,k)-m,map(p+e.yyx,k)-m));vec3 b=mix(ICE,mix(DUR,CRM,h1(id)),uNe);c=mix(c,lit(b,n,d),exp(-t*t*.014));}
 o=vec4(c+gl,1.);}`);
// nuclear pasta: isosurface of the live proton density
P.pas=()=>prog(VQ,RAY+`uniform sampler3D uV;uniform float uG,uIso,uFly,uHalf,uHot;
vec3 fr(vec3 p){return vec3(p.x-uG*p.y,p.yz)+.5;}
float De(vec3 p){return texture(uV,fr(p)+uHalf).r-uIso;}
void main(){vec3 a,d;ray(a,d);vec3 c=bgc(d);float t0=0.,t1=2.6;vec3 fn=vec3(0.);
 if(uFly<.5){vec3 A=fr(a)-.5,Q=vec3(d.x-uG*d.y,d.yz),iv=1./Q,x=(-.5-A)*iv,y=(.5-A)*iv,mn=min(x,y),mx=max(x,y);t0=max(max(mn.x,mn.y),max(mn.z,0.));t1=min(mx.x,min(mx.y,mx.z));fn=-sign(Q)*step(vec3(t0),mn+1e-5);fn=normalize(vec3(fn.x,fn.y-uG*fn.x,fn.z)+1e-9);if(t1<=t0){o=vec4(c,1.);return;}}
 float n=uFly<.5?92.:130.,s=(uFly<.5?1.75:t1)/n,t=t0+(uFly<.5?1e-4:.03),v=De(a+d*t);bool cap=v>0.&&uFly<.5,hit=cap;float pv=v,acc=0.;
 if(!cap){t+=s*h1(vec3(gl_FragCoord.xy,2.));for(int i=0;i<130;i++){if(t>t1||float(i)>n+2.)break;v=De(a+d*t);if(v>0.&&pv<=0.){t-=s*v/(v-pv+1e-6);v=De(a+d*t);t-=s*.35*sign(v)*min(abs(v)/uIso,1.);hit=true;break;}acc+=max(v+uIso,0.)*s;pv=v;t+=s;}}
 if(hit){vec3 p=a+d*t;vec3 k;if(cap){float g=clamp((v)/(uIso*1.6),0.,1.);k=mix(TOM,CRM,smoothstep(.0,.35,g));k*=.94+.10*vn(p*90.);k=k*(.55+.5*max(dot(fn,LG),0.))*1.05;}
  else{float e=.017;vec3 N=-normalize(vec3(De(p+vec3(e,0,0))-De(p-vec3(e,0,0)),De(p+vec3(0,e,0))-De(p-vec3(0,e,0)),De(p+vec3(0,0,e))-De(p-vec3(0,0,e)))+1e-7);float ao=clamp(-De(p+N*.055)/uIso*1.1+.12,.25,1.);k=lit(mix(DUR,CRM,.12+.1*vn(p*30.)),N,d)*ao;k=mix(k,TOM*(.4+.6*ao),uHot*.45);}
  c=uFly<.5?k:mix(bgc(d),k,exp(-t*t*.62));}
 else c+=TEA*acc*1.2;
 o=vec4(c,1.);}`);
P.nuc=()=>prog(`layout(location=0)in vec3 a;uniform mat3 uC;uniform vec3 uPo;uniform float uF,uA,uG,uPx,uRn;uniform vec2 uOf;out float k;out float z;void main(){vec3 f=a-.5;vec3 w=vec3(f.x+uG*f.y,f.yz)-uPo;vec3 v=transpose(uC)*w;k=gl_VertexID<1600?1.:0.;z=-v.z;float d=max(-v.z,.02);gl_Position=vec4(v.x*uF/uA+uOf.x*d,v.y*uF+uOf.y*d,(d-.02)/(8.)*d*2.-d,d);gl_PointSize=uRn*(k>.5?1.15:.95)*uF*uPx/d;}`,`in float k,z;void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);if(r>1.)discard;vec3 n=vec3(u.x,-u.y,sqrt(1.-r));float l=dot(n,vec3(-.42,.76,.49))*.5+.5;vec3 c=(k>.5?mix(TOM,DUR,.25):TEA*.75)*(.22+.95*l*l);o=vec4(mix(vec3(.012,.09,.11),c,clamp(1.9-z*.55,.25,1.)),1.);}`);
// liquid core: neutron-superfluid vortices + proton flux tubes
P.core=()=>prog(VQ,RAY+`uniform float uMag;
void main(){vec3 a,d;ray(a,d);vec3 c=mix(vec3(.01,.10,.12),vec3(.02,.19,.21),d.y*.5+.5),g=vec3(0.);float t=.05;for(int i=0;i<90;i++){vec3 p=a+d*t;vec2 s=p.xz*.62;s.x+=.5*floor(s.y);vec2 I=floor(s),f=fract(s)-.5;f+=.10*sin(vec2(p.y*1.4+uT*.8+I.x*2.,p.y*1.1-uT*.7+I.y*3.));float r=length(f);float an=atan(f.y,f.x);float sw=pow(.5+.5*sin(an*2.-uT*(2.5/(r+.25))+r*22.),3.);float fg=exp(-t*.42);
  float st=clamp(min(r*.45,.2),.035,.14);
  vec3 w=p;w.yz=mat2(.82,.57,-.57,.82)*w.yz;vec2 e=fract(w.xy*1.15+.05*sin(w.z*3.+uT*(1.+7.*uShk)))-.5;float q2=length(e);st=clamp(min(r*.7,q2*.45),.03,.17);g+=fg*st*(TEA*(11.*.0005/(r*r+.0005)+1.1*sw*smoothstep(.34,.05,r)*smoothstep(.02,.1,r))+mix(CRM,TOM,uMag)*(3.+5.*uMag)*.00022/(q2*q2+.00022));
  t+=st;}
 vec3 D=vec3(0.);for(int i=0;i<5;i++){float z=.5+float(i)*.6;vec3 r=(a+d*z)*(5.+1.5*float(i));r+=.6*sin(uT*vec3(1.1,.9,1.3)+float(i));vec3 I=floor(r),h=h3(I+float(i)*7.);D+=(h.z>.94?DUR:h.z>.9?CRM:TEA)*smoothstep(.20,.0,length(fract(r)-.3-h*.4))*.11;}
 o=vec4(c+g+D,1.);}`);
// innermost: pick your hypothesis
P.inn=()=>prog(VQ,RAY+`uniform float uHyp;
void main(){vec3 a,d;ray(a,d);float hot=uHyp>1.5?1.:0.;vec3 c=mix(vec3(.02,.12,.15),mix(vec3(.05,.25,.27),vec3(.30,.12,.08),hot*.7),d.y*.5+.5),g=vec3(0.);float t=.05;bool hit=false;vec3 hc,hn;float fade=1.-smoothstep(1.5,2.,uHyp);
 for(int i=0;i<76;i++){vec3 p=a+d*t;vec3 I=floor(p+.5),f=p-I;vec3 h=h3(I);f+=(h-.5)*.12*sin(uT*2.+h*9.);float R=.46,rr=length(f);bool str=uHyp>.5&&uHyp<1.5&&h.x>.62;float m=9.;vec3 mc=vec3(0.),mn=vec3(0.);
  for(int k=0;k<3;k++){float w=float(k)*2.094+uT*(1.4+h.y)*(h.z>.5?1.:-1.)+h.x*6.;vec3 u=vec3(cos(w),sin(w)*cos(h.y*6.),sin(w)*sin(h.y*6.));float sp=mix(.21,.36+.12*sin(uT*1.7+h.z*20.+float(k)*3.),hot);vec3 e=f-u*sp;float q1=length(e)-mix(.085,.10,hot);if(q1<m){m=q1;mn=e;mc=k==0?(str?TOM:CRM):k==1?DUR:TEA;if(uHyp>2.5)mc=k==0?CRM:k==1?TOM:TEA;}}
  if(m<.004){hit=true;hc=mc;hn=normalize(mn);break;}float sh=abs(rr-R);float st=clamp(min(m*.7,max(sh*.6,.03)),.02,.16);g+=(str?TOM*1.5:TEA)*fade*exp(-t*.85)*st*2.1*.0005/(sh*sh+.0005);
  if(uHyp>2.5){vec3 w=fract(p*1.0)-.5;float b=length(w.xz);g+=CRM*exp(-t*.3)*st*.9*.002/(b*b+.002)*(.5+.5*sin(p.y*7.-uT*6.));}
  t+=st;if(t>9.)break;}
 if(hit)c=mix(c,lit(hc,hn,d),exp(-t*t*.03));o=vec4(c+g,1.);}`);
}
// ================= geometry
function geometry(crust){
 V.quad=vao([[0,buf(new Float32Array([-1,-1,1,-1,-1,1,1,1])),2]]);
 const st=[];for(let i=0;i<900;i++){const z=Math.random()*2-1,a=Math.random()*6.283,q=Math.sqrt(1-z*z);st.push(q*Math.cos(a),z,q*Math.sin(a),Math.random()**2)}V.stars=vao([[0,buf(new Float32Array(st)),4]]);
 B.S=buf(new Float32Array(crust.n*4),1);B.G=buf(new Float32Array(crust.n*3),1);V.surf=vao([[0,buf(crust.P),3],[1,B.S,4],[2,B.G,3]],buf(crust.T,0,gl.ELEMENT_ARRAY_BUFFER));V.ns=crust.T.length;
 V.half=vao([[0,buf(new Float32Array([0,-1,1,-1,0,1,1,1])),2]]);V.beam=vao([[0,buf(new Float32Array([-1,0,1,0,-1,1,1,1])),2]]);
 const L=[],I=[];let k=0;for(const[l,nf]of[[1.35,9],[1.8,10],[2.5,10],[3.5,9],[5,8]])for(let f=0;f<nf;f++){const ph=(f+l*.7)*6.283/nf,lm=Math.acos(Math.sqrt(1/l)),n=46,id=Math.random();const pt=i=>{const x=lm*(2*i/n-1),r=l*Math.cos(x)**2;return[r*Math.cos(x)*Math.cos(ph),r*Math.sin(x),r*Math.cos(x)*Math.sin(ph)]};
  for(let i=0;i<=n;i++){const a=pt(i),b=pt(i+.05);for(const s of[-1,1])L.push(...a,...b,s,i/n,l,id);if(i<n){I.push(k,k+1,k+2,k+1,k+3,k+2)}k+=2}}
 const b=buf(new Float32Array(L));V.line=vao([[0,b,3,40,0],[1,b,3,40,12],[2,b,4,40,24]],buf(new Uint16Array(I),0,gl.ELEMENT_ARRAY_BUFFER));V.nl=I.length;
 const pa=new Float32Array(4*1600).map(Math.random);V.part=vao([[0,buf(pa),4]]);
 B.nuc=buf(new Float32Array(12000),1);V.nuc=vao([[0,B.nuc,3]]);
 T.mer=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,T.mer);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,256,2,0,gl.RGBA,gl.FLOAT,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 T.vol=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,T.vol);gl.texImage3D(gl.TEXTURE_3D,0,gl.R16F,40,40,40,0,gl.RED,gl.FLOAT,new Float32Array(64000));for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_3D,a,b);
}
let mer=new Float32Array(2048),Sd=null,kk=0;
function upload(c,w,phi){ // vertex state + the two meridians that are passing the slice right now
 if(!Sd)Sd=new Float32Array(c.n*4);for(let i=0;i<c.n;i++){Sd[4*i]=c.psi[i];Sd[4*i+1]=c.s[i]/c.th[i];Sd[4*i+2]=c.glow[i];Sd[4*i+3]=c.scar[i]}
 gl.bindBuffer(gl.ARRAY_BUFFER,B.S);gl.bufferSubData(gl.ARRAY_BUFFER,0,Sd);gl.bindBuffer(gl.ARRAY_BUFFER,B.G);gl.bufferSubData(gl.ARRAY_BUFFER,0,c.grad);
 const C=Math.cos(phi),N=Math.sin(phi),P=c.P;for(let r=0;r<2;r++){const s=r?-1:1,ux=D[0]*Math.cos(w)+E2[0]*s*Math.sin(w),uz=D[2]*Math.cos(w)+E2[2]*s*Math.sin(w),bx=ux*C-uz*N,bz=ux*N+uz*C;
  for(let i=0;i<256;i++){const t=(i+.5)/256*Math.PI,q=Math.sin(t),x=q*bx,y=Math.cos(t),z=q*bz;kk=c.walk(kk,x,y,z);let W=0,m0=0,m1=0,m2=0,m3=0;for(let o=c.off[kk]-1;o<c.off[kk+1];o++){const j=o<c.off[kk]?kk:c.J[o],v=1/(1e-5+(P[3*j]-x)**2+(P[3*j+1]-y)**2+(P[3*j+2]-z)**2);W+=v;m0+=v*Sd[4*j];m1+=v*Sd[4*j+1];m2+=v*Sd[4*j+2];m3+=v*Sd[4*j+3]}
   const o=4*(r*256+i);mer[o]=m0/W;mer[o+1]=m1/W;mer[o+2]=m2/W;mer[o+3]=m3/W}}
 gl.bindTexture(gl.TEXTURE_2D,T.mer);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,2,gl.RGBA,gl.FLOAT,mer)}
function pasta(f,p){if(!ok)return;gl.bindTexture(gl.TEXTURE_3D,T.vol);gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,40,40,40,gl.RED,gl.FLOAT,f);gl.bindBuffer(gl.ARRAY_BUFFER,B.nuc);gl.bufferSubData(gl.ARRAY_BUFFER,0,p)}
const quad=()=>{gl.bindVertexArray(V.quad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
const ry=(p,f)=>{const c=Math.cos(f),n=Math.sin(f);return[p[0]*c+p[2]*n,p[1],p[2]*c-p[0]*n]};
const mag=(t,f)=>{const a=[E2[0]*Math.sin(t),Math.cos(t),E2[2]*Math.sin(t)],x=v3.n(v3.x(a,D)),z=v3.x(x,a),A=ry(a,f);return{a:A,R:new Float32Array([...ry(x,f),...A,...ry(z,f)]),Q:new Float32Array([...ry([1,0,0],f),0,1,0,...ry([0,0,1],f)])}};
// ================= star
function star(r,s){const[x,y,w,h]=r;gl.viewport(x,y,w,h);gl.scissor(x,y,w,h);gl.enable(gl.SCISSOR_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);const C=s.cam,M=mag(s.tilt,s.phi),px=s.dpr;
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);use('bg',{uA:w/h});quad();
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use('stars',{uM:s.camFar.m,uR:0,uD:px});gl.bindVertexArray(V.stars);gl.drawArrays(gl.POINTS,0,900);
 use('glow',{uM:C.m,uP:[0,0,0],uX:C.x,uY:C.y,uR:2.1,uC:s.mag>.5?[.75,.42,.28]:[.32,.62,.60],uI:.5+1.2*s.flare,uK:4.2});gl.bindVertexArray(V.quad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
 use('surf',{uM:C.m,uQ:M.Q,uE:C.eye,uMg:M.a,uD:D,uS:E2,uW:s.wedge,uT:s.t,uMag:s.mag,uStr:s.showStrain,uPix:s.pix});gl.bindVertexArray(V.surf);gl.drawElements(gl.TRIANGLES,V.ns,gl.UNSIGNED_SHORT,0);
 if(s.wedge>.01){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,T.mer);gl.bindVertexArray(V.half);[1,-1].forEach((q,i)=>{const u=v3.add([D[0]*Math.cos(s.wedge),0,D[2]*Math.cos(s.wedge)],E2,q*Math.sin(s.wedge));use('cut',{uM:C.m,uQ:M.Q,uU:u,uB:s.bounds,uRow:.25+.5*i,uT:s.t,uMag:s.mag,uAlf:s.alf,uBrk:s.brk,uPr:s.probeR,uMg:M.a,uMer:0,uHyp:s.hyp});gl.drawArrays(gl.TRIANGLE_STRIP,0,4)})}
 gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 if(s.lines>.01){use('line',{uM:C.m,uR:M.R,uTw:s.twist,uSh:s.shake,uT:s.t,uPx:2/h,uAs:w/h,uWid:(s.small?1.0:1.35)*px*(1+.8*s.mag),uD:D,uC:s.mag>.5?[1,.70,.45]:[.50,.88,.84],uI:s.lines*(.34+.36*s.mag+1.5*s.flare)});gl.bindVertexArray(V.line);gl.drawElements(gl.TRIANGLES,V.nl,gl.UNSIGNED_SHORT,0)}
 if(s.beam>.01){gl.bindVertexArray(V.beam);const ed=v3.n(C.eye);for(const q of[1,-1]){const ax=M.a.map(c=>c*q),al=Math.max(0,v3.dot(ax,ed))**10;gl.bindVertexArray(V.beam);use('beam',{uM:C.m,uA:ax,uE:C.eye,uI:s.beam*(1+1.6*al)});gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(al>.02){gl.disable(gl.DEPTH_TEST);use('glow',{uM:C.m,uP:v3.add([0,0,0],ax,1.05),uX:C.x,uY:C.y,uR:.25+.55*al,uC:[.75,1,.92],uI:.8*al*s.beam,uK:4});gl.bindVertexArray(V.quad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.DEPTH_TEST)}}}
 if(s.flare>.01){use('part',{uM:C.m,uR:M.R,uT:s.t,uF:Math.min(1,s.flare*1.5),uPd:px*h/900,uQ:s.quake});gl.bindVertexArray(V.part);gl.drawArrays(gl.POINTS,0,1600);
  use('glow',{uM:C.m,uP:v3.add([0,0,0],s.quake,1.04),uX:C.x,uY:C.y,uR:.35+1.0*s.flare,uC:[1,.74,.46],uI:1.25*s.flare,uK:3.2});gl.bindVertexArray(V.quad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 gl.depthMask(true);gl.disable(gl.BLEND);
 if(s.probe&&s.wedge>.2){use('dot',{uM:C.m,uP:s.probe,uS:(s.small?13:20)*px});gl.bindVertexArray(V.quad);gl.drawArrays(gl.POINTS,0,1)}
 if(s.seisP){use('dot',{uM:C.m,uP:s.seisP,uS:(s.small?0:11)*px});gl.drawArrays(gl.POINTS,0,1)}
 if(s.flash>.003){gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);use('flat',{uC:[1,.95,.84,s.flash]});quad();gl.disable(gl.BLEND)}
 gl.disable(gl.SCISSOR_TEST)}
// ================= matter
function target(w,h){if(!fbo){fbo={f:gl.createFramebuffer(),t:gl.createTexture(),d:gl.createRenderbuffer(),w:0,h:0}}if(fbo.w!==w||fbo.h!==h){fbo.w=w;fbo.h=h;gl.bindTexture(gl.TEXTURE_2D,fbo.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.bindRenderbuffer(gl.RENDERBUFFER,fbo.d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,fbo.t,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,fbo.d)}gl.bindFramebuffer(gl.FRAMEBUFFER,fbo.f)}
function matter(r,m,q){const[x,y,w,h]=r,W=Math.max(8,Math.round(w*q)),H=Math.max(8,Math.round(h*q));target(W,H);gl.viewport(0,0,W,H);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
 const cp=Math.cos(m.pit),z=[Math.sin(m.yaw)*cp,Math.sin(m.pit),Math.cos(m.yaw)*cp],X=v3.n(v3.x([0,1,0],z)),Y=v3.x(z,X),po=v3.add(m.org||[0,0,0],z,m.dist),U={uA:w/h,uF:m.f||1.7,uT:m.t,uSt:m.strain,uSlip:m.slip,uShk:m.shake,uPo:po,uC:new Float32Array([...X,...Y,...z]),uOf:m.off||[0,0]};
 if(m.kind==='pas'&&m.nucleons){use('bg',{uA:w/h});quad();gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);use('nuc',Object.assign(U,{uG:m.g,uPx:H,uRn:1.55/m.L}));gl.bindVertexArray(V.nuc);gl.drawArrays(gl.POINTS,0,4000);gl.disable(gl.DEPTH_TEST)}
 else{if(m.kind==='pas'){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,T.vol);gl.activeTexture(gl.TEXTURE0)}use(m.kind,Object.assign(U,{uRn:m.rn,uDrip:m.drip,uVor:m.vor,uNe:m.needle,uV:1,uG:m.g,uIso:.026,uFly:m.fly?1:0,uHalf:.5/40,uHot:m.hot,uMag:m.mag,uHyp:m.hyp}));quad()}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(x,y,w,h);if(m.alpha<1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fbo.t);use('blit',{uS:0,uA:m.alpha});quad();gl.disable(gl.BLEND)}
function init(canvas,crust){cv=canvas;gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return false;gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');programs();geometry(crust);ok=true;return true}
return{init,star,matter,camera,upload,pasta,v3,D,E2,mag,ry,get gl(){return gl}}})();
