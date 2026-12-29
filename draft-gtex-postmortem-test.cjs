const fs=require('node:fs'),assert=require('node:assert/strict');
const p=require('node:path'),data=JSON.parse(fs.readFileSync(p.join(__dirname,'draft-gtex-postmortem-data.json'),'utf8'));
assert.equal(data.source.rows,1024);assert.deepEqual(data.source.gctShape,[56200,17382]);assert.equal(data.source.subsetSamples,2932);assert.equal(data.source.uniqueDonors,902);
assert.equal(Object.keys(data.tissues).length,7);assert.equal(Object.values(data.tissues).reduce((a,z)=>a+z.counts.uniqueDonors,0),2932);
for(const [t,z] of Object.entries(data.tissues)){const c=z.counts;assert.equal(c.expressionSamples,c.missingPMI+c.negativePMI+c.missingRIN+c.missingOther+c.complete);assert.equal(c.complete-c.duplicate,c.uniqueDonors);assert.equal(z.splits.length,12);for(const s of z.splits){assert.equal(s.train+s.test,c.uniqueDonors);assert(s.genes<=1024&&s.genes>0);for(const k of ['fracRaw','fracAdj','fracRin','topRawAgreement','topAdjAgreement','topRinAgreement'])assert(s[k]>=0&&s[k]<=1);}assert(z.genes.length===18);assert(z.rinR>=-1&&z.rinR<=1);}
const liver=data.tissues.Liver;assert(Math.abs(liver.rinR+.58333)<1e-5);assert(Math.abs(data.tissues['Skin - Not Sun Exposed (Suprapubic)'].rinR+.0181)<1e-5);
assert(data.tissues.Lung.genes.some(x=>x[0]==='PTAFR'&&x[3]<0&&x[6]<0&&x[9]>0));assert(liver.genes.some(x=>x[0]==='ARID1A'&&x[9]<0));assert(data.tissues['Brain - Cerebellum'].genes.some(x=>x[0]==='KDF1'&&x[3]>0&&x[6]<0));
assert(data.pairs.some(x=>x.a==='Lung'&&x.n===505));assert(data.pairs.some(x=>x.a==='Brain - Cortex'&&x.n===183&&x.deltaPMIRange[1]-x.deltaPMIRange[0]<1));
const raw=JSON.stringify(data);assert(!/GTEX-[A-Z0-9]{5}/.test(raw),'no donor ID pattern in exported aggregate');
const html=fs.readFileSync(p.join(__dirname,'draft-gtex-postmortem.html'),'utf8');assert(html.includes('noindex,nofollow,noarchive'));assert(html.includes('Negative values mean adding time harmed prediction'));
new (require('node:vm').Script)(fs.readFileSync(p.join(__dirname,'draft-gtex-postmortem.js'),'utf8'));
console.log('GTEx v8 source counts, donor split accounting, sign examples, paired contrasts, no donor ID pattern and script syntax verified.');