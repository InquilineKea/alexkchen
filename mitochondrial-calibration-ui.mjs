
import {thermalBudget,contrastMix,dyeVolume,finiteTube} from './mitochondrial-calibration.mjs';
const $=id=>document.getElementById(id),value=id=>Number($(id).value),write=(id,t)=>{$(id).textContent=t},watch=(ids,fn)=>{for(const id of ids)$(id)?.addEventListener('input',fn);fn()};
const sci=x=>x.toExponential(2);
if($('heatRef'))watch(['pwr','rad','kap'],()=>{const x=thermalBudget(10**value('pwr'),value('rad'),value('kap'));write('heatRef',sci(x.referenceDeltaK)+' K');write('heatRatio',sci(x.ratio)+'×');write('heatSelectedRef',sci(10**value('pwr')/1e-10)+'×')});
if($('cristaContrast')){
 watch(['cristaContrast','contrastIsolation'],()=>{const x=contrastMix(value('cristaContrast'),value('contrastIsolation')/100);write('contrastO',value('cristaContrast')+' mV');write('contrastIsolationO',value('contrastIsolation')+'%');write('contrastIdeal',x.ideal.toFixed(2)+'×');write('contrastSeen',x.observed.toFixed(2)+'×');write('contrastBias',x.apparentMV.toFixed(1)+' mV')});
}
if($('exchangeTime')){
 watch(['route','diam','neck','length','neckLength','diff','vol','exchangeTime'],()=>{const tunnel=$('route').value==='tunnel',d=tunnel?value('diam')-32:value('neck'),L=tunnel?value('length'):value('neckLength')/1e3,x=finiteTube(d,L,value('diff'),value('vol'),value('exchangeTime'));write('exchangeTimeO',value('exchangeTime')+' s');write('exchangeIndex',(100*x.exchange).toFixed(2)+'%');$('exchangeBar').style.width=(100*x.exchange)+'%';write('exchangeHalf',x.tHalf.toPrecision(3)+' s');});
 $('setKissDuration').addEventListener('click',()=>{$('exchangeTime').value=49;$('exchangeTime').dispatchEvent(new Event('input',{bubbles:true}))});
}
if($('dyeTrueFraction')){
 const draw=()=>{const x=dyeVolume(value('mv'),value('dyeTrueFraction')/100,value('dyeAssumedFraction')/100);write('dyeTrueO',value('dyeTrueFraction')+'%');write('dyeAssumedO',value('dyeAssumedFraction')+'%');write('dyeIdealSignal',x.signal.toFixed(2)+'×');write('dyeInferred',x.inferredMV.toFixed(1)+' mV');write('dyeBias',(x.biasMV>=0?'+':'')+x.biasMV.toFixed(1)+' mV');};
 watch(['mv','dyeTrueFraction','dyeAssumedFraction'],draw);
 for(const b of document.querySelectorAll('[data-mv-reference]'))b.addEventListener('click',()=>{$('mv').value=b.dataset.mvReference;$('mv').dispatchEvent(new Event('input',{bubbles:true}));});
}
