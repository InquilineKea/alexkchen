export const norm=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function organOf(row){
 if(row.category!=='Human')return '';
 const m=norm(row.matrix);
 if(/placent/.test(m))return 'placenta';
 if(/thrombus|plaque|heart|pericard|artery|vascular|vein/.test(m))return 'vascular';
 if(/brain|olfactory bulb|cerebrospinal|cns|spinal cord|glioma|meningioma|dura mater/.test(m))return 'brain';
 if(/tonsil|upper airway|nasal|nasophar/.test(m))return 'airway';
 if(/lung|bronch|airway/.test(m))return 'lung';
 if(/kidney|urine|renal/.test(m))return 'kidney';
 if(/liver|hepatic/.test(m))return 'liver';
 if(/intestin|gut|stool|colon|feces|bowel/.test(m))return 'gut';
 if(/testis|testes|semen|sperm|ovari|reproductive|uterine|follicular/.test(m))return 'repro';
 if(/blood|serum|plasma/.test(m))return 'blood';
 return 'other';
}
export function point(row){return typeof row.value==='number'&&Number.isFinite(row.value)}
export function range(row){return !point(row)&&(typeof row.low==='number'&&Number.isFinite(row.low)||typeof row.high==='number'&&Number.isFinite(row.high))}
const campenIds=/^(nihart-|hu-testes|dog-hu|garcia-placenta|joc-)/;
export function indexedText(row){
 const aliases=campenIds.test(row.id)?' Matthew Campen UNM ':row.id?.startsWith('materic-tonsil')?' Dusan Matt Materic tonsil ':'';
 return norm(Object.values(row).flat().filter(x=>x!=null).join(' ')+aliases);
}
export function filterRows(rows,query){
 const terms=norm(query.search).split(' ').filter(Boolean);
 return rows.filter(r=>(!query.category||r.category===query.category)&&(!query.organ||organOf(r)===query.organ)&&(!query.polymer||r.polymers?.includes(query.polymer))&&(!query.method||r.method===query.method)&&(!query.kind||r.kind===query.kind)&&(!query.unit||r.unit===query.unit)&&(!query.numeric||point(r))&&terms.every(t=>indexedText(r).includes(t)));
}
export function sphere(micrograms,diameterNm,density){
 const dcm=diameterNm*1e-7, volume=Math.PI/6*dcm**3, massG=micrograms*1e-6;
 const count=massG/(volume*density),areaMm2=count*Math.PI*dcm**2*100;
 return {count,areaMm2};
}
export function phi(x){
 const sign=x<0?-1:1,z=Math.abs(x)/Math.SQRT2,t=1/(1+0.3275911*z),
 erf=sign*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-z*z));
 return Math.max(0,Math.min(1,(1+erf)/2));
}
export function thresholdFractions(median,gsd,cut){
 const mu=Math.log(median),s=Math.log(gsd),lnCut=Math.log(cut);
 return {number:1-phi((lnCut-mu)/s),mass:1-phi((lnCut-(mu+3*s*s))/s)};
}
export function csvEncode(records){
 const columns=['id','category','matrix','species','study','year','n','method','measurement','value','low','high','interval','unit','basis','stat','polymers','size','geography','url','note','kind','cohort','researcher','uncertainty','controversy'];
 const field=x=>{let s=Array.isArray(x)?x.join('; '):x==null?'':String(x);if(/^[=+@-]/.test(s)&&!/^[-+]?\d+(?:\.\d+)?$/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 return columns.map(field).join(',')+'\n'+records.map(r=>columns.map(c=>field(r[c])).join(',')).join('\n');
}
