'use strict';
const $=id=>document.getElementById(id),E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const short=t=>t.replace('Brain - ','').replace('Muscle - Skeletal','Skeletal muscle').replace('Skin - Not Sun Exposed (Suprapubic)','Skin, non-sun-exposed');
const fmt=(v,n=4)=>v==null||!Number.isFinite(v)?'—':v.toFixed(n);
const signfmt=(v,n=4)=>v==null||!Number.isFinite(v)?'—':(v>0?'+':'')+v.toFixed(n);
function median(xs){let a=xs.filter(Number.isFinite).slice().sort((x,y)=>x-y);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null}
const med=(s,k)=>median(s.map(x=>x[k])),range=(s,k)=>[Math.min(...s.map(x=>x[k])),Math.max(...s.map(x=>x[k]))];
const fmtPct=v=>fmt(100*v,1)+'%';
let D,T,M='single';
const opts={dRaw:'PMI alone vs intercept',dAdj:'PMI added to donor/center covariates',dRin:'PMI added to donor/center + RIN',fracRaw:'PMI alone: improvement fraction',fracAdj:'Adjusted: improvement fraction',fracRin:'Adjusted + RIN: improvement fraction',topAdjAgreement:'Test sign agreement of 20 train-selected adjusted effects'};
function table(headers,rows){return '<table><thead><tr>'+headers.map(x=>'<th>'+E(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
function paintChart(){
 const metric=$('metric').value,keys=M==='all'?['dRaw','dAdj','dRin']:[metric],series=keys.flatMap(k=>T.map(t=>({k,t,vals:D.tissues[t].splits.map(x=>x[k]).filter(Number.isFinite)})));
 const all=series.flatMap(s=>s.vals),fraction=metric.startsWith('frac')||metric.startsWith('top'),isFraction=M!=='all'&&fraction;
 let lo=isFraction?0:Math.min(0,...all),hi=isFraction?1:Math.max(0,...all);if(hi===lo)hi=lo+.01;
 if(!isFraction){const pad=.05*(hi-lo);lo-=pad;hi+=pad}
 const pos=v=>100*(v-lo)/(hi-lo),label=v=>isFraction?fmtPct(v):signfmt(v,3);
 $('chart-axis').innerHTML='<span>'+label(lo)+'</span><span>'+label((lo+hi)/2)+'</span><span>'+label(hi)+'</span>';
 $('metric-note').textContent=M==='all'?'Compare time added to each nested baseline. Different baseline models answer different questions; do not read their differences as causal attenuation.':opts[metric]+(isFraction?'; proportions of eligible genes (or top selected set).':' · Δ held-out R² per eligible gene, median per split, then median over 12 splits.');
 $('split-chart').innerHTML=series.map(s=>{let v=s.vals,a=Math.min(...v),b=Math.max(...v),me=median(v),colored=s.k==='dRaw'?'#73cad7':s.k==='dAdj'?'#f1c983':'#c5acf9';
  return '<div class="chart-row"><span>'+E(short(s.t))+(M==='all'?'<br><small style="color:'+colored+'">'+E(s.k==='dRaw'?'Raw':s.k==='dAdj'?'Adjusted':'Adjusted + RIN')+'</small>':'')+'</span><div class="track" title="'+E(opts[s.k]+': '+label(a)+' to '+label(b))+'"><i class="zero" style="left:'+pos(0)+'%"></i><i class="line" style="left:'+pos(a)+'%;width:'+Math.max(0,pos(b)-pos(a))+'%"></i>'+v.map(q=>'<i class="dot" style="left:'+pos(q)+'%;background:'+colored+'"></i>').join('')+'<i class="med" style="left:'+pos(me)+'%;background:'+colored+'"></i></div><b>'+label(me)+'</b></div>'
 }).join('');
}
function modelTable(){
 let rows=T.map(t=>{let z=D.tissues[t],s=z.splits;
 return ['<strong>'+E(short(t))+'</strong>',E(String(z.counts.uniqueDonors)),E(med(s,'genes').toFixed(0)),...['dRaw','dAdj','dRin'].map(k=>{const v=med(s,k),[a,b]=range(s,k);return '<span class="'+(v<0?'negative':'positive')+'">'+signfmt(v,4)+'</span><br><small class="quiet">['+signfmt(a,3)+', '+signfmt(b,3)+']</small>'}),fmtPct(med(s,'fracAdj')),fmtPct(med(s,'topAdjAgreement'))]
 });$('model-summary').innerHTML=table(['Tissue','Donors','Median eligible genes','Raw ΔR²','Adjusted ΔR²','Adjusted + RIN ΔR²','Adjusted > 0','Selected sign agreement'],rows);
}
function tissueOptions(){
 for(let id of ['rin-tissue','gene-tissue']){$(id).innerHTML=T.map(t=>'<option value="'+E(t)+'">'+E(short(t))+'</option>').join('');$(id).value=id==='rin-tissue'?'Liver':'Lung'}
}
function rin(){
 let t=$('rin-tissue').value,z=D.tissues[t],p=z.pmiHours;
 $('rin-summary').innerHTML=['n = '+z.counts.uniqueDonors+' donors','Time median '+fmt(p[2],1)+' h','RIN median '+fmt(z.rinMedian,1),'Pearson r = '+fmt(z.rinR,3),'Raw slope / 6 h '+signfmt(z.rinSlope6h,3),'500 donor bootstrap 95% interval ['+fmt(z.rinSlopeCI[0],3)+', '+fmt(z.rinSlopeCI[1],3)+']','Adjusted slope / 6 h '+signfmt(z.rinAdjSlope6h,3)].map(s=>'<span class="pill">'+E(s)+'</span>').join('');
 const bins=z.rinBins,max=Math.max(12,...bins.map(b=>b[1]===100?b[3]+1:b[1])),X=p=>50+568*p/max,Y=q=>242-(q/10)*205;
 let g='<title>Actual '+E(short(t))+' binned RIN values</title>';
 for(let j=0;j<=5;j++){let k=j*2;g+='<line x1="50" x2="618" y1="'+Y(k)+'" y2="'+Y(k)+'" stroke="#284354"/><text x="41" y="'+(Y(k)+4)+'" text-anchor="end" fill="#a7bfcc" font-size="11">'+k+'</text>'}
 for(let i=0;i<=5;i++){let x=i*max/5;g+='<text x="'+X(x)+'" y="261" text-anchor="middle" fill="#a7bfcc" font-size="11">'+fmt(x,1)+'</text>'}
 g+='<path d="M50 37V242H618" fill="none" stroke="#597986"/><text x="335" y="282" text-anchor="middle" fill="#b6c9d3" font-size="12">Sample ischemic hours (bin median)</text><text x="19" y="25" fill="#a7bfcc" font-size="12">RIN</text>';
 for(const b of bins){const x=X(b[3]),ym=Y(b[4]),y0=Y(b[5]),y1=Y(b[6]);g+='<g><title>'+E(b[0]+'–'+b[1]+' h, n='+b[2]+', median '+fmt(b[4],2)+', IQR '+fmt(b[5],2)+'–'+fmt(b[6],2))+'</title><line x1="'+x+'" x2="'+x+'" y1="'+y0+'" y2="'+y1+'" stroke="#8ecfd5" stroke-width="3"/><path d="M'+(x-5)+' '+y0+'h10M'+(x-5)+' '+y1+'h10" stroke="#8ecfd5" stroke-width="2"/><circle cx="'+x+'" cy="'+ym+'" r="'+Math.min(7,3+Math.sqrt(b[2])/5)+'" fill="#f1c983" stroke="#132534" stroke-width="1"/><text x="'+x+'" y="'+(ym-10)+'" text-anchor="middle" fill="#a7bfcc" font-size="10">'+b[2]+'</text></g>'}
 $('rin-chart').innerHTML=g;
 $('rin-bins').innerHTML=table(['Hours bin','n','Median hours','Median RIN','RIN IQR'],bins.map(b=>[E(b[0]+'–'+(b[1]===100?'100':b[1])),b[2],fmt(b[3],2),fmt(b[4],2),fmt(b[5],2)+'–'+fmt(b[6],2)]));
}
function pairs(){
 $('paired').innerHTML=table(['Pair (A − B)','Matched donors','Observed Δhours range','Pearson r','RIN slope / 6 h','500-pair bootstrap interval'],D.pairs.map(x=>[E(short(x.a)+' − '+short(x.b)),x.n,E(fmt(x.deltaPMIRange[0],2)+' to '+fmt(x.deltaPMIRange[1],2)),fmt(x.r,3),x.deltaPMIRange[1]-x.deltaPMIRange[0]<1?'<span class="quiet">Withheld · narrow support</span>':signfmt(x.slope6h,3),x.deltaPMIRange[1]-x.deltaPMIRange[0]<1?'—':fmt(x.ci[0],3)+' to '+fmt(x.ci[1],3)]));
}
function genes(){
 let t=$('gene-tissue').value,m=$('gene-model').value,q=$('gene-query').value.toLowerCase(),z=D.tissues[t],s=z.splits[0],off={raw:[2,5,8],adj:[3,6,9],rin:[4,7,10]}[m];
 let js=z.genes.filter(x=>!q||x[0].toLowerCase().includes(q)||x[1].toLowerCase().includes(q));
 $('gene-note').textContent='Split 0: '+s.train+' training and '+s.test+' held-out donors, '+s.genes+' eligible gene rows. '+js.length+' selected display rows; ranking is fixed by adjusted train effect.';
 $('gene-table').innerHTML=js.map(g=>{let a=g[off[0]],b=g[off[1]],c=g[off[2]],same=Math.sign(a)===Math.sign(b);return '<tr><td>'+E(g[0])+'<br><small class="quiet">'+E(g[1])+'</small></td><td class="'+(a<0?'negative':'positive')+'">'+signfmt(a,3)+'</td><td class="'+(b<0?'negative':'positive')+'">'+signfmt(b,3)+'</td><td class="'+(same?'positive':'negative')+'">'+(same?'Same':'Reversed')+'</td><td class="'+(c<0?'negative':'positive')+'">'+signfmt(c,4)+'</td><td>'+fmt(g[11],2)+'</td></tr>'}).join('')||'<tr><td colspan="6">No matches in the selected display subset.</td></tr>';
}
function coverage(){
 $('coverage-table').innerHTML=table(['Tissue','GCT exact matches','Missing time','Negative time','Missing/invalid RIN','Other missing/invalid','Complete','Duplicate donor','Final donors','Time min–max h'],T.map(t=>{let z=D.tissues[t],c=z.counts;return ['<strong>'+E(short(t))+'</strong>',c.expressionSamples,c.missingPMI,c.negativePMI,c.missingRIN,c.missingOther,c.complete,c.duplicate,c.uniqueDonors,fmt(z.pmiHours[0],2)+'–'+fmt(z.pmiHours[4],2)]}));
}
fetch('draft-gtex-postmortem-data.json').then(r=>{if(!r.ok)throw Error('dataset unavailable');return r.json()}).then(d=>{
 D=d;T=Object.keys(D.tissues);$('status').textContent='Verified aggregate source file loaded · use filters to inspect all seven tissues.';
 tissueOptions();modelTable();paintChart();rin();pairs();genes();coverage();
 $('metric').onchange=()=>{M='single';paintChart()};$('compare-models').onclick=()=>{M=M==='all'?'single':'all';paintChart()};
 $('rin-tissue').onchange=rin;for(let id of ['gene-tissue','gene-model'])$(id).onchange=genes;$('gene-query').oninput=genes;
}).catch(e=>{$('status').textContent='Data unavailable: '+e.message+'. Methods and static summary remain readable; retry loading.'});
