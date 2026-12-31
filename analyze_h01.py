import zipfile,hashlib,collections,io,json,numpy as np,scipy.linalg as la,sys,time
from pathlib import Path
z=zipfile.ZipFile('h01.zip'); groups=collections.defaultdict(list)
for f in z.infolist():
 if f.filename.endswith('.swc'):groups[f.filename.split('.')[0]].append(f)
def read(f):
 a=np.loadtxt(io.BytesIO(z.read(f)),ndmin=2)
 assert a.shape[1]==7
 ids=a[:,0].astype(int);p=a[:,6].astype(int);assert len(np.unique(ids))==len(ids)
 order=np.argsort(ids);loc=np.searchsorted(ids[order],p); parent=np.full(len(a),-1,int)
 valid=(p>=0)&(loc<len(a)); assert np.all(ids[order][loc[valid]]==p[valid])
 parent[valid]=order[loc[valid]]
 assert np.all(parent[valid]<np.flatnonzero(valid)),(f.filename,'not parent ordered')
 return a,parent
def full_d(p):
 valid=p>=0;deg=np.bincount(p[valid],minlength=len(p))+valid.astype(int);return deg
def shrink(p,d):
 # Remove degree-2 path interior only, retaining all roots, leaf and branch vertices.
 keep=(d!=2)|(p<0)
 kept=np.flatnonzero(keep); ix=np.full(len(p),-1,int);ix[kept]=np.arange(len(kept)); last=np.empty(len(p),int); pp=[]
 for i,k in enumerate(p):
  if keep[i]:
   pp.append(last[k] if k>=0 else -1);last[i]=ix[i]
  else:last[i]=last[k]
 return kept,np.array(pp,int)
def d_stats(deg,n,e,c):
 return dict(n=int(n),e=int(e),components=int(c),cycleRank=int(e-n+c),degreeMean=float(deg.mean()),degreeCV=float(deg.std()/deg.mean()) if deg.mean() else 0,clustering=0.,maxDegree=int(deg.max()),degreeHistogram={str(i):int(v) for i,v in enumerate(np.bincount(deg)) if v},branchVertices=int((deg>=3).sum()),leaves=int((deg==1).sum()))
records=[];big={}
for gid,files in sorted(groups.items()):
 hist=collections.Counter();chist=collections.Counter(); n=e=c=cn=ce=cc=0; largest=None;types=collections.Counter()
 for f in files:
  a,p=read(f);d=full_d(p);k,pp=shrink(p,d);cd=full_d(pp)
  hist.update(d.tolist());chist.update(cd.tolist());n+=len(d);e+=int((p>=0).sum());c+=int((p<0).sum());cn+=len(cd);ce+=int((pp>=0).sum());cc+=int((pp<0).sum())
  types.update(a[:,1].astype(int).tolist())
  if largest is None or len(a)>largest[0]:largest=(len(a),f.filename,len(k),int((p<0).sum()))
 def fromhist(h,n,e,c):
  # expand cheaply
  d=np.repeat(np.array(list(h)),np.array(list(h.values())))
  return d_stats(d,n,e,c)
 records.append(dict(id=gid,files=len(files),raw=fromhist(hist,n,e,c),contracted=fromhist(chist,cn,ce,cc),biggest=dict(n=largest[0],file=largest[1],contracted=largest[2],components=largest[3]),rawTypes=dict(types)))
 big[gid]=largest
print('records',len(records),'n',sum(x['raw']['n'] for x in records),'e',sum(x['raw']['e'] for x in records),'roots',sum(x['raw']['components'] for x in records),'contracted',sum(x['contracted']['n'] for x in records))
print('largest frac contracted quantiles',np.percentile([x['biggest']['contracted'] for x in records],[0,10,25,50,75,90,100]))
print('largest frac raw quantiles',np.percentile([x['biggest']['n'] for x in records],[0,10,25,50,75,90,100]))
Path('h01-summary.json').write_text(json.dumps(dict(archive='https://storage.googleapis.com/h01-release/data/20210601/proofread_104/skeletons/104_proofread_neurons_swc.zip',sha256=hashlib.sha256(Path('h01.zip').read_bytes()).hexdigest(),records=records),separators=(',',':')))
