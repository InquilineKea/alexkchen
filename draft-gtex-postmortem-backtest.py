#!/usr/bin/env python3
"""Streaming, low-storage GTEx v8 public sample-expression backtest. No IDs exported.
Prespecified panel: first 1024 rows in official TPM GCT; file-order panel is nonrandom and likely chromosome-1-biased; not genome-wide.
Donor grouping exact sample metadata; all model training and gene prevalence screening train-only.
"""
import csv, gzip, hashlib, io, itertools, json, math, urllib.request
import numpy as np
BASE='https://storage.googleapis.com/adult-gtex/'
MET=BASE+'annotations/v8/metadata-files/GTEx_Analysis_v8_Annotations_SampleAttributesDS.txt'
SUB=BASE+'annotations/v8/metadata-files/GTEx_Analysis_v8_Annotations_SubjectPhenotypesDS.txt'
GCT=BASE+'bulk-gex/v8/rna-seq/GTEx_Analysis_2017-06-05_v8_RNASeQCv1.1.9_gene_tpm.gct.gz'
TISSUES=['Brain - Cortex','Brain - Cerebellum','Liver','Lung','Muscle - Skeletal','Skin - Not Sun Exposed (Suprapubic)','Spleen']
PANEL=1024; SEEDS=list(range(12))
def table(url):
    with urllib.request.urlopen(url,timeout=45) as f:
        return list(csv.DictReader(io.TextIOWrapper(f,encoding='utf-8'),delimiter='\t'))
def number(x):
    try:
        n=float(x)
        return n if math.isfinite(n) else None
    except (ValueError,TypeError):
        return None
def donor(s): return '-'.join(s.split('-')[:2])
subjects={s['SUBJID']:s for s in table(SUB)}
metadata={}
for s in table(MET):
    t=s['SMTSD']
    if t not in TISSUES: continue
    d=donor(s['SAMPID']); su=subjects.get(d,{})
    p=number(s['SMTSISCH']); rin=number(s['SMRIN'])
    # exact public metadata only, complete-case common subset for all model comparisons
    ok=p is not None and p>=0 and rin is not None and 0<rin<=10 and su.get('SEX') in ('1','2') and su.get('AGE') and su.get('DTHHRDY') in ['0','1','2','3','4']
    metadata[s['SAMPID']]={'donor':d,'tissue':t,'p':p,'rin':rin,'age':su.get('AGE'),'sex':su.get('SEX'),'hardy':su.get('DTHHRDY'),'site':s.get('SMCENTER') or 'Missing','eligible':bool(ok)}
with urllib.request.urlopen(GCT,timeout=120) as remote:
    with io.TextIOWrapper(gzip.GzipFile(fileobj=remote),encoding='utf-8') as f:
        version=f.readline().strip();shape=list(map(int,f.readline().split()))
        header=f.readline().rstrip('\n').split('\t')
        assert version=='#1.2' and shape==[56200,17382] and len(header)==17384
        choices={t:[] for t in TISSUES};counts={t:dict(expressionSamples=0,missingPMI=0,negativePMI=0,missingRIN=0,missingOther=0,complete=0,duplicate=0,uniqueDonors=0) for t in TISSUES}
        for k,sid in enumerate(header[2:],2):
            m=metadata.get(sid)
            if not m: continue
            t=m['tissue'];c=counts[t];c['expressionSamples']+=1
            # mutually exclusive exclusions in predeclared order
            if m['p'] is None: c['missingPMI']+=1;continue
            if m['p']<0: c['negativePMI']+=1;continue
            if m['rin'] is None or not (0<m['rin']<=10): c['missingRIN']+=1;continue
            if not m['eligible']: c['missingOther']+=1;continue
            c['complete']+=1;choices[t].append((sid,k,m))
        flat=[];slices={}
        for t in TISSUES:
            dset=set();start=len(flat)
            for sid,k,m in sorted(choices[t]): # deterministic one exact sample per donor and tissue
                if m['donor'] in dset:counts[t]['duplicate']+=1;continue
                dset.add(m['donor']);flat.append((sid,k,m))
            slices[t]=slice(start,len(flat));counts[t]['uniqueDonors']=len(dset)
        indexes=[k for _,k,_ in flat]
        ids=[];mat=[]
        for line in itertools.islice(f,PANEL):
            x=line.rstrip('\n').split('\t');assert len(x)==len(header)
            ids.append((x[0],x[1]))
            mat.append([float(x[k]) for k in indexes])
Y0=np.array(mat,dtype=np.float64).T
assert len(ids)==PANEL and np.isfinite(Y0).all() and min(np.min(Y0),0)==0
Y=np.log2(Y0+1)
def split(donors,seed):
    # all tissues share donor partition; no donor crossing within a seed
    return np.array([int.from_bytes(hashlib.sha256(('GTEx-v8-split-'+str(seed)+':'+d).encode()).digest()[:8],'big')%100>=30 for d in donors])
def dummies(vals,train,mincount=1):
    levels=sorted(set(vals[train])); counts={x:int(sum(vals[train]==x)) for x in levels}
    keep=[x for x in levels if counts[x]>=mincount];cols=[(vals==x).astype(float) for x in keep[1:]]
    # rare and unseen values use reference; if pooling categorical site, explicit 'other'
    if mincount>1 and any(c<mincount for c in counts.values()):
        cols.append((~np.isin(vals,keep)).astype(float))
    return cols
def data_design(rows,train):
    n=len(rows);p=np.array([r['p']/360 for r in rows]);rin=np.array([r['rin'] for r in rows])
    age=np.array([r['age'] for r in rows]);sex=np.array([r['sex'] for r in rows]);hardy=np.array([r['hardy'] for r in rows]);site=np.array([r['site'] for r in rows])
    C=np.column_stack([np.ones(n),*dummies(age,train),*dummies(sex,train),*dummies(hardy,train),*dummies(site,train,10)])
    return p,rin,C
def coeff(X,y,mask):return np.linalg.lstsq(X[mask],y[mask],rcond=None)[0]
def score(X,y,train):
    b=coeff(X,y,train);test=~train;pred=X[test]@b
    den=np.sum((y[test]-np.mean(y[test],axis=0))**2,axis=0)
    err=np.sum((y[test]-pred)**2,axis=0)
    return b,np.divide(err,den,out=np.full(err.shape,np.nan),where=den>1e-10)
def med(a):return float(np.nanmedian(a))
def q(a,p):return float(np.nanquantile(a,p))
def roundv(n):return None if not np.isfinite(n) else round(float(n),6)
def binned(p,rin):
    edges=[0,2,4,6,8,10,12,16,20,24,36,100]
    out=[]
    for i in range(len(edges)-1):
        z=(p>=edges[i])&(p<edges[i+1])
        if sum(z)>=5:
            out.append([edges[i],edges[i+1],int(sum(z)),roundv(np.median(p[z])),roundv(np.median(rin[z])),roundv(np.quantile(rin[z],.25)),roundv(np.quantile(rin[z],.75))])
    return out
def correlation(p,r):
    return float(np.corrcoef(p,r)[0,1]) if len(p)>2 else np.nan
def bootstrap_slope(p,r,seed=123,n=500):
    rng=np.random.default_rng(seed);vals=[]
    for _ in range(n):
        i=rng.integers(0,len(p),len(p))
        if np.std(p[i])>0: vals.append(np.linalg.lstsq(np.column_stack([np.ones(len(i)),p[i]]),r[i],rcond=None)[0][-1])
    return [roundv(np.quantile(vals,.025)),roundv(np.quantile(vals,.975))]
out={}
for t in TISSUES:
    ss=slices[t];rows=[m for _,_,m in flat[ss]];donors=[m['donor'] for m in rows]
    v=Y[ss];raw=Y0[ss];n=len(rows)
    if n<25: continue
    p,rin,C=data_design(rows,np.ones(n,dtype=bool))
    full=np.ones(n,dtype=bool)
    R=np.column_stack([np.ones(n),p]);A=np.column_stack([C,p])
    ringrad=coeff(R,rin,full)[-1]
    ringradadj=coeff(A,rin,full)[-1]
    splits=[];gene_view=[]
    for seed in SEEDS:
        tr=split(donors,seed);te=~tr
        if min(sum(tr),sum(te))<12:continue
        # prevalence and variance gate strictly on train, no outcome-based gene discovery on held-out data
        mask=(np.mean(raw[tr]>=1,axis=0)>=.5)&(np.std(v[tr],axis=0)>1e-6)
        idx=np.flatnonzero(mask);yv=v[:,mask]
        p,rin,C=data_design(rows,tr)
        X0=np.ones((n,1));X1=np.column_stack([X0,p]);X2=C;X3=np.column_stack([C,p]);X4=np.column_stack([C,rin]);X5=np.column_stack([C,rin,p])
        ba,s0=score(X0,yv,tr);b1,s1=score(X1,yv,tr);b2,s2=score(X2,yv,tr);b3,s3=score(X3,yv,tr);b4,s4=score(X4,yv,tr);b5,s5=score(X5,yv,tr)
        # independent held-out effect fit; no held-out outcomes used for model fitting or selection
        test1=coeff(X1,yv,te)[-1];test3=coeff(X3,yv,te)[-1];test5=coeff(X5,yv,te)[-1]
        deltaRaw=s0-s1;deltaAdj=s2-s3;deltaRin=s4-s5
        sd=np.std(yv[tr],axis=0)
        # discovery on training only: largest absolute adjusted standardized coefficient
        top=np.argsort(-np.abs(b3[-1]/sd))[:20]
        def agree(trainB,testB,ii):return float(np.mean(np.sign(trainB[ii])==np.sign(testB[ii])))
        splits.append(dict(seed=seed,train=int(sum(tr)),test=int(sum(te)),genes=len(idx),baselineR2=roundv(med(1-s0)),rawR2=roundv(med(1-s1)),covariateR2=roundv(med(1-s2)),adjustedR2=roundv(med(1-s3)),qualityR2=roundv(med(1-s5)),dRaw=roundv(med(deltaRaw)),dAdj=roundv(med(deltaAdj)),dRin=roundv(med(deltaRin)),fracRaw=roundv(np.mean(deltaRaw>0)),fracAdj=roundv(np.mean(deltaAdj>0)),fracRin=roundv(np.mean(deltaRin>0)),topRawAgreement=roundv(agree(b1[-1],test1,top)),topAdjAgreement=roundv(agree(b3[-1],test3,top)),topRinAgreement=roundv(agree(b5[-1],test5,top))))
        if seed==0:
            # display ranked by abs train adjusted standardized effect; include up to 18, label selected.
            for j in top[:18]:
                gene_view.append([ids[idx[j]][1],ids[idx[j]][0],roundv(b1[-1,j]),roundv(b3[-1,j]),roundv(b5[-1,j]),roundv(test1[j]),roundv(test3[j]),roundv(test5[j]),roundv(deltaRaw[j]),roundv(deltaAdj[j]),roundv(deltaRin[j]),roundv(np.median(raw[tr,idx[j]]))])
    p,rin,C=data_design(rows,full)
    out[t]=dict(counts=counts[t],pmiHours=[roundv(np.quantile(p*6,k)) for k in [0,.25,.5,.75,1]],rinMedian=roundv(np.median(rin)),rinR=roundv(correlation(p,rin)),rinSlope6h=roundv(ringrad),rinAdjSlope6h=roundv(ringradadj),rinSlopeCI=bootstrap_slope(p,rin),rinBins=binned(p*6,rin),splits=splits,genes=gene_view)
# paired within-donor RIN contrast using prespecified pairs between high and low PMI-sensitive tissues.
def donor_rows(t):return {m['donor']:m for _,_,m in flat[slices[t]]}
pairs=[]
for a,b in [('Liver','Skin - Not Sun Exposed (Suprapubic)'),('Lung','Muscle - Skeletal'),('Brain - Cortex','Brain - Cerebellum')]:
    x,y=donor_rows(a),donor_rows(b);ds=sorted(set(x)&set(y))
    pp=np.array([(x[d]['p']-y[d]['p'])/360 for d in ds]);rr=np.array([x[d]['rin']-y[d]['rin'] for d in ds])
    if len(ds)<15 or np.std(pp)<1e-6: continue
    slope=np.linalg.lstsq(np.column_stack([np.ones(len(ds)),pp]),rr,rcond=None)[0][-1]
    pairs.append(dict(a=a,b=b,n=len(ds),deltaPMIRange=[roundv(np.min(pp)*6),roundv(np.max(pp)*6)],r=roundv(correlation(pp,rr)),slope6h=roundv(slope),ci=bootstrap_slope(pp,rr),medianDeltaRIN=roundv(np.median(rr))))
result=dict(source={'gct':GCT,'sample':MET,'subject':SUB,'rows':PANEL,'first':ids[0],'last':ids[-1],'gctShape':shape,'subsetSamples':len(flat),'uniqueDonors':len(set(m['donor'] for _,_,m in flat)),'seeds':SEEDS,'study':'GTEx v8', 'selection':'first 1024 GCT rows; train-only >=1 TPM in >=50% samples and nonconstant log2(TPM+1)'},tissues=out,pairs=pairs)
print(json.dumps(result,separators=(',',':'),allow_nan=False))
