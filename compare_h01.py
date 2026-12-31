import json, zipfile,collections,io,numpy as np, scipy.linalg as la, hashlib
from pathlib import Path
exec(Path('analyze_h01.py').read_text().split('records=[];big={}')[0])
s=json.load(open('h01-summary.json'));material=json.load(open('material-summary.json'));M=json.load(open('material-geometry.json'))
def metric(coords,edges):
 n=len(coords); A=np.zeros((n,n))
 for i,j in edges:A[i,j]=A[j,i]=1
 d=A.sum(1); assert min(d)>0
 D=1/np.sqrt(d); L=np.eye(n)-D[:,None]*A*D[None,:];ev=la.eigvalsh(L)
 tri=((A@A)*A).sum(1);den=d*(d-1);cl=np.divide(tri,den,out=np.zeros_like(d),where=den>0).mean()
 assert abs(ev[0])<1e-9 and ev[1]>0
 return dict(n=n,e=len(edges),degreeMean=d.mean(),degreeCV=d.std()/d.mean(),maxDegree=int(max(d)),clustering=cl,cycleRank=len(edges)-n+1,lambda2=ev[1],spectrum=np.round(ev,8).tolist())
def bfs(adj,start,nmax):
 out=[start]; parent={start:-1};i=0
 while i<len(out) and len(out)<nmax:
  for j in sorted(adj[out[i]]):
   if j not in parent: parent[j]=out[i];out.append(j)
   if len(out)>=nmax:break
  i+=1
 remap={i:k for k,i in enumerate(out)};edges=[[remap[parent[j]],remap[j]]for j in out if parent[j]>=0]
 return out,edges
eligible=sorted([r for r in s['records'] if r['biggest']['contracted']>=512],key=lambda r:r['biggest']['contracted']); selected=[eligible[i] for i in np.linspace(0,len(eligible)-1,12,dtype=int)]
gallery=[]
for r in selected:
 a,p=read(z.getinfo(r['biggest']['file']));d=full_d(p);keep,pp=shrink(p,d);adj=[[] for _ in keep]
 for i,j in enumerate(pp):
  if j>=0:adj[i].append(j);adj[j].append(i)
 roots=np.flatnonzero(pp<0);assert len(roots)==1
 inds,edge=bfs(adj,int(roots[0]),2048);assert len(inds)>=512
 matched=[e for e in edge if max(e)<512];assert len(matched)==511
 coords=a[keep[inds],2:5];coords=coords-coords[0];types=a[keep[inds],1].astype(int)
 gallery.append(dict(id=r['id'],file=r['biggest']['file'],largestRaw=r['biggest']['n'],largestBranch=r['biggest']['contracted'],coords=np.round(coords,3).tolist(),edges=edge,types=types.tolist(),matched=metric(coords[:512],matched)))
mat=[]
for g in M:
 c=np.array(g['coords']);e=g['edges'];adj=[[] for _ in c]
 for i,j in e:adj[i].append(j);adj[j].append(i)
 ix,tree=bfs(adj,0,len(c));assert len(ix)==512
 # exact matched geometry in original order, BFS tree edges converted to original indices
 tree=[[ix[i],ix[j]]for i,j in tree]
 mat.append(dict(id=g['id'],coords=c.tolist(),edges=e,tree=tree,full=metric(c,e),treeMetric=metric(c,tree)))
for r in mat:print(r['id'],'full',r['full']['lambda2'],'tree',r['treeMetric']['lambda2'])
print('neuron matched lambda2 range',min(g['matched']['lambda2'] for g in gallery),max(g['matched']['lambda2'] for g in gallery))
print('neuron matched degreeCV median',np.median([g['matched']['degreeCV'] for g in gallery]))
s['material']=[{k:r[k] for k in ['id','n','E','degreeMean','degreeCV','maxDegree','clustering','cycleRank','lambda2','aligned','clustered','fabricGap']}for r in material['rows']]
s['matSource']={'url':'https://inquilinekea.github.io/scienceclaw-hackathon-2026/data/graph-spectrum-3d-summary.json','sha256':hashlib.sha256(Path('material-summary.json').read_bytes()).hexdigest(),'geom':'https://inquilinekea.github.io/scienceclaw-hackathon-2026/data/graph-geometry-512-11.json','geomSha256':hashlib.sha256(Path('material-geometry.json').read_bytes()).hexdigest(),'originalArchiveSha256':material['archiveSha256']}
s['matched']=[{k:g[k] for k in ['id','file','largestRaw','largestBranch','matched']} for g in gallery]
s['matchedMaterial']=[{k:g[k] for k in ['id','full','treeMetric']}for g in mat]
Path('h01-comparison-data.json').write_text(json.dumps(s,separators=(',',':')))
for i in range(0,len(gallery),4):Path(f'h01-gallery-{i//4}.json').write_text(json.dumps(gallery[i:i+4],separators=(',',':')))
Path('h01-material-gallery.json').write_text(json.dumps(mat,separators=(',',':')))
