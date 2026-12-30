(function bipolarApp(){
const root=document.getElementById("bipolar-neurons");if(!root)return;
const data=JSON.parse(document.getElementById("bipolar-data").textContent);
const el=id=>document.getElementById(id);
const NS="http://www.w3.org/2000/svg";
function add(s,tag,attr={},txt){const x=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attr))x.setAttribute(k,String(v));if(txt!==undefined)x.textContent=txt;s.appendChild(x);return x}
const specs=[["morph","bdMorphChart","bdMorphText","data-bd-morph","length"],["firing","bdFiringChart","bdFiringText","data-bd-firing","evoked"],["spheroid","bdSpheroidChart","bdSpheroidText","data-bd-spheroid","voltage"]];
function chart(key,k,chartId,textId){const d=data[key][k],s=el(chartId);s.textContent="";s.setAttribute("aria-label",d.name+" ("+d.unit+"), "+d.err);const vals=d.values,err=d.errors,lo=Math.min(0,...vals.map((v,i)=>v-err[i])),hi=Math.max(0,...vals.map((v,i)=>v+err[i]));let min=lo<0?lo*1.14:0,max=hi>0?hi*1.13:0;const x=v=>182+(v-min)/(max-min)*423;const y0=63;
add(s,"text",{x:13,y:19,fill:"#eff6f9","font-size":16,"font-weight":650},d.name);
add(s,"text",{x:13,y:37,fill:"#bdd0de","font-size":11},`${d.unit} · ${d.err} · ${d.source}`);
for(let i=0;i<=4;i++){const v=min+(max-min)*i/4,xx=x(v);add(s,"line",{x1:xx,x2:xx,y1:50,y2:210,stroke:"#314659","stroke-dasharray":"3 3"});add(s,"text",{x:xx,y:229,"text-anchor":"middle",fill:"#c7dbea","font-size":11},v.toFixed(d.precision===2&&max-min<2?2:1).replace(/\.0$/,""))}
add(s,"line",{x1:x(0),x2:x(0),y1:48,y2:211,stroke:"#d2e6ed","stroke-width":1.3});
vals.forEach((v,i)=>{const yy=y0+i*50,c=d.colors[i];add(s,"text",{x:12,y:yy+17,fill:"#e8f4fa","font-size":12},d.category[i]);add(s,"rect",{x:Math.min(x(0),x(v)),y:yy,width:Math.max(1,Math.abs(x(v)-x(0))),height:21,rx:4,fill:c,opacity:.82});add(s,"line",{x1:x(v-err[i]),x2:x(v+err[i]),y1:yy+10.5,y2:yy+10.5,stroke:"#edf6fd","stroke-width":1.8});for(const b of [v-err[i],v+err[i]]) add(s,"line",{x1:x(b),x2:x(b),y1:yy+5,y2:yy+16,stroke:"#edf6fd","stroke-width":1.8});add(s,"text",{x:x(v),y:yy+34,"text-anchor":v<0?"start":"end",fill:c,"font-size":12,"font-weight":640},`${v.toFixed(d.precision)} ± ${err[i].toFixed(d.precision)}`);});
el(textId).textContent=d.note;}
specs.forEach(([key,chartId,textId,attr,first])=>{
const buttons=root.querySelectorAll("["+attr+"]");
buttons.forEach(b=>b.addEventListener("click",()=>{buttons.forEach(q=>q.setAttribute("aria-pressed",String(q===b)));chart(key,b.getAttribute(attr),chartId,textId)}));
chart(key,first,chartId,textId)
});
const messages={
mertens:["Mertens 2015 • 6 bipolar donors, 4 controls; fibroblast-derived DG-like neurons.","In young neurons, increased evoked and spontaneous firing coincided with greater calcium activity and mitochondrial differences. Lithium reduced hyperactivity selectively in cells from clinically responsive donors.","https://doi.org/10.1038/nature15526"],
mertensLR:["DG-like LR cells • young in vitro neurons","Both Mertens (2015) and Stern (2018) reported higher evoked firing; chronic lithium exposure reduced hyperactivity in the responder-derived group. Do not interpret this as a universal drug response.","https://pmc.ncbi.nlm.nih.gov/articles/PMC5573640/"],
mertensNR:["DG-like NR cells • young in vitro neurons","Higher evoked firing was observed in both cohorts. Lithium failed to normalize the hyperexcitability in this cohort’s NR-derived cells; spontaneous rate alone did not significantly differ from controls in Stern's study.","https://pmc.ncbi.nlm.nih.gov/articles/PMC5573640/"],
stern:["Stern 2018 • 4 control, 3 LR and 3 NR donors","Figure 2: pooled cells show elevated DG-like evoked firing in the two BD groups, despite differences in sodium currents and spike shape. Donors—not individual patches—are the independent clinical units.","https://doi.org/10.1038/mp.2016.260"],
ca3:["Stern 2020 • DG/CA3 comparison","In CA3-like cells, only the LR group exhibited significant hyperexcitability, unlike DG-like cells. In the same study, motor-neuron excitability was not significantly different.","https://doi.org/10.1016/j.biopsych.2019.09.018"],
ca3LR:["CA3-like LR • Stern 2020","Increased evoked activity and reduced excitability following chronic lithium treatment. Fast potassium current changes are a candidate mechanism.","https://doi.org/10.1016/j.biopsych.2019.09.018"],
ca3NR:["CA3-like NR • Stern 2020","No significant hyperexcitability in this comparison; sodium currents were reduced. A subsequent paper modeled and investigated unstable excitability in NR cells, so 'not significant' does not imply an identical state.","https://doi.org/10.1016/j.biopsych.2020.01.020"],
motor:["Motor neurons • Stern 2020","No significant difference in the summed current-evoked spikes across the three groups (Figure 4). No general extrapolation to all motor neurons or all bipolar patients.","https://doi.org/10.1016/j.biopsych.2019.09.018"],
osete:["Cortical spheroids • Osete 2023","At 180 days, BD-derived spheroids showed less excitability, smaller size and lower neuron proportion. Threshold of peak whole-cell current was shifted upward by 5.32 ± 2.93 mV. This is a different developmental culture model.","https://doi.org/10.1038/s41380-023-01944-0"],
oseteLR:["Cortical spheroids • clinically lithium-responsive","Lithium exposure increased peak whole-cell current in the responder-derived group. The study’s endpoint differs from the DG-like total evoked spike count.","https://doi.org/10.1038/s41380-023-01944-0"],
oseteNR:["Cortical spheroids • clinically lithium-non-treated (not non-responsive)","In the Li-N group, exposure lowered the threshold for peak current. The five donors had not been treated clinically with lithium, so cannot be classified as nonresponders.","https://doi.org/10.1038/s41380-023-01944-0"],
akt:["eBioMedicine 2024 • glutamatergic iPSC cultures","Higher evoked spike rates and lower rheobase at about 4 weeks. Current-clamp, calcium imaging and transcriptomic results suggest altered ion-channel and signaling pathways.","https://doi.org/10.1016/j.ebiom.2024.105161"],
aktLR:["eBioMedicine 2024 • clinical LR-derived cells","Chronic lithium exposure reduced AP firing and raised rheobase in this subgroup; sodium-conductance changes accompanied the phenotype.","https://doi.org/10.1016/j.ebiom.2024.105161"],
aktNR:["eBioMedicine 2024 • clinical LNR-derived cells","Lithium did not rescue hyperexcitability in LNR-derived cultures. AMPK activation changed network activity in vitro, which does not establish a clinical treatment.","https://doi.org/10.1016/j.ebiom.2024.105161"]
};
root.querySelectorAll("[data-bd-result]").forEach(b=>b.addEventListener("click",()=>{
const [title,body,url]=messages[b.dataset.bdResult],dest=el("bdResult");dest.textContent="";
let strong=document.createElement("strong");strong.textContent=title;dest.appendChild(strong);
let p=document.createElement("p");p.textContent=body;dest.appendChild(p);
let a=document.createElement("a");a.href=url;a.textContent="Source paper →";dest.appendChild(a)
}));
function integrate(current,C,R,threshold){let v=-70,ref=0,spikes=[],samples=[];const dt=.2;for(let n=0;n<=4000;n++){const t=n*dt,i=t>=100&&t<700?current:0;if(ref>0){ref-=dt;v=-65;}else{v+=dt*(-(v+70)/(R/1000)+i)/C;if(v>=threshold){spikes.push(t);v=-65;ref=3;}}samples.push([t,v]);}return {spikes,samples}}
function toy(){
const current=+el("bdCurrent").value,C=+el("bdCap").value,R=+el("bdRes").value,thr=+el("bdThreshold").value;for(const [id,v] of [["bdCurrentVal",current],["bdCapVal",C],["bdResVal",R],["bdThresholdVal",thr]])el(id).textContent=String(v);
const A=integrate(current,100,260,-50),B=integrate(current,C,R,thr),s=el("bdToy");s.textContent="";const x=t=>62+t/800*552;
for(const [j,rec,color,params] of [[0,A,"#70dec9","A • reference"],[1,B,"#f2b36f","B • adjustable"]]){
const y0=25+j*105,y=v=>y0+77-(v+75)/40*70;
add(s,"rect",{x:x(100),y:y0,width:x(700)-x(100),height:82,fill:"#24445a",opacity:.28});
for(const v of [-70,-50,-40]){add(s,"line",{x1:62,x2:614,y1:y(v),y2:y(v),stroke:"#355064","stroke-dasharray":"3 5"});add(s,"text",{x:55,y:y(v)+4,fill:"#9fb8ca","font-size":10,"text-anchor":"end"},v+" mV")}
add(s,"polyline",{points:rec.samples.map(([t,v])=>`${x(t).toFixed(2)},${y(v).toFixed(2)}`).join(" "),fill:"none",stroke:color,"stroke-width":1.4});
rec.spikes.forEach(t=>add(s,"line",{x1:x(t),x2:x(t),y1:y(-65),y2:y(-38),stroke:color,"stroke-width":1.4}));
add(s,"text",{x:13,y:y0-7,fill:color,"font-size":14,"font-weight":600},params+" · "+rec.spikes.length+" events");
}
const iy=265;add(s,"path",{d:`M${x(0)} ${iy}H${x(100)}V${iy-24}H${x(700)}V${iy}H${x(800)}`,fill:"none",stroke:"#8abfe2","stroke-width":2});add(s,"text",{x:13,y:iy-12,fill:"#8abfe2","font-size":11},"I (pA)");add(s,"text",{x:x(400),y:iy-29,"text-anchor":"middle",fill:"#b7d6e9","font-size":11},current+" pA");
for(const t of [0,200,400,600,800])add(s,"text",{x:x(t),y:293,"text-anchor":"middle",fill:"#b7d6e9","font-size":11},t+" ms");
el("bdToyText").textContent=`Synthetic firing: A ${A.spikes.length} events, B ${B.spikes.length} events in 600 ms stimulation (${(A.spikes.length/.6).toFixed(1)} and ${(B.spikes.length/.6).toFixed(1)} events/s). B membrane time constant ${(R*C/1000).toFixed(1)} ms; A 26.0 ms. Estimated steady-state rheobase (no refractory or finite step effects) A ${(((-50+70)*1000)/260).toFixed(1)} pA, B ${(((thr+70)*1000)/R).toFixed(1)} pA.`;
}
for(const id of ["bdCurrent","bdCap","bdRes","bdThreshold"])el(id).addEventListener("input",toy);
for(const [id,vals] of [["bdReset",[100,100,260,-50]],["bdFast",[100,100,360,-53]],["bdLarge",[100,170,260,-50]]])el(id).addEventListener("click",()=>{["bdCurrent","bdCap","bdRes","bdThreshold"].forEach((k,i)=>el(k).value=String(vals[i]));toy()});
toy();
})();
