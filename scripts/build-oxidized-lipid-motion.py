# Reproduce with Python 3.12, RDKit 2026.09.3, NumPy and SciPy.
# Run from repository root. First ETKDG attempt then random-coordinate retry.
# All 82 records used MMFF94s. UFF branch is available only for future entries.
import sys, json, numpy as np, base64, os, math
from rdkit import Chem, rdBase
from rdkit.Chem import AllChem
from scipy.linalg import null_space
D=json.JSONDecoder().raw_decode(open('assets/oxidized-lipid-gallery.js').read().split('const records=',1)[1])[0]
os.makedirs('motion-results', exist_ok=True)
def calc(r):
 out={k:r[k] for k in ['id','name','status','source','group']}
 if r['status']!='defined':return dict(out,error='Identity is incomplete or a mixture; no specific 3D structure calculated.')
 m0=Chem.MolFromSmiles(r['smiles'])
 if not m0 or Chem.MolToInchiKey(m0)!=r['key']:return dict(out,error='Source identity check failed.')
 m=Chem.AddHs(m0); n=m.GetNumAtoms()
 p=AllChem.ETKDGv3();p.randomSeed=1971;p.numThreads=1;p.maxIterations=300
 if AllChem.EmbedMolecule(m,p)<0:
  p.maxIterations=1000;p.useRandomCoords=True
  if AllChem.EmbedMolecule(m,p)<0:return dict(out,error='Conformer embedding failed.')
 props=AllChem.MMFFGetMoleculeProperties(m,mmffVariant='MMFF94s')
 if props:
  f=AllChem.MMFFGetMoleculeForceField(m,props); model='MMFF94s'
 elif AllChem.UFFHasAllMoleculeParams(m):
  f=AllChem.UFFGetMoleculeForceField(m);model='UFF'
 else:return dict(out,error='No complete force-field parameters.')
 code=f.Minimize(maxIts=3500,forceTol=1e-6,energyTol=1e-9)
 xyz=np.array(m.GetConformer().GetPositions()); shape=xyz.shape; x=xyz.flatten()
 g=np.array(f.CalcGrad(tuple(x))); gr=float(np.max(np.abs(g)))
 masses=np.array([a.GetMass() for a in m.GetAtoms()]); sqrt=np.repeat(np.sqrt(masses),3)
 h=np.empty((3*n,3*n));step=.001
 def grad(y):
  for j,pos in enumerate(y.reshape(-1,3)):m.GetConformer().SetAtomPosition(j,pos)
  ff=AllChem.MMFFGetMoleculeForceField(m,props,nonBondedThresh=100) if props else AllChem.UFFGetMoleculeForceField(m,vdwThresh=100)
  return np.array(ff.CalcGrad())
 for i in range(3*n):
  d=np.zeros(3*n);d[i]=step
  h[:,i]=(grad(x+d)-grad(x-d))/(2*step)
 for j,pos in enumerate(xyz):m.GetConformer().SetAtomPosition(j,pos)
 asym=float(np.max(np.abs(h-h.T)));h=(h+h.T)/2
 center=np.average(xyz,axis=0,weights=masses);coords=xyz-center
 rb=[]
 for a in np.eye(3):rb.append((np.tile(a,(n,1))).flatten()*sqrt)
 for a in np.eye(3):rb.append(np.cross(a,coords).flatten()*sqrt)
 basis=null_space(np.array(rb)); hw=h/sqrt[:,None]/sqrt[None,:]
 evals,ev=np.linalg.eigh(basis.T@hw@basis); vectors=(basis@ev)/sqrt[:,None]
 freq=np.sign(evals)*np.sqrt(abs(evals))*108.59136
 neg=int((freq<-10).sum()); zero=int((abs(freq)<=10).sum())
 out.update(model=model,n=n,energy=round(f.CalcEnergy(tuple(x)),4),gradient=round(gr,6),code=code,asym=round(asym,5),rigid=int(3*n-len(freq)),imag=neg,soft=zero,rdkit=rdBase.rdkitVersion,
   atoms=[a.GetSymbol() for a in m.GetAtoms()],bonds=[[b.GetBeginAtomIdx(),b.GetEndAtomIdx(),b.GetBondTypeAsDouble()] for b in m.GetBonds()],coords=np.round(coords,3).tolist())
 if code or gr>.02 or neg: return dict(out,error='Stationary-point QC failed; conformer only, no reliable harmonic spectrum.')
 oxy=[a.GetIdx() for a in m.GetAtoms() if a.GetSymbol()=='O']; valid=np.flatnonzero(freq>10); chosen=list(valid[:8])+list(valid[-5:])
 score=[]
 for j in valid:
  v=vectors[:,j].reshape(shape);q=np.linalg.norm(v,axis=1)**2
  score.append((sum(q[i] for i in oxy)/max(q.sum(),1e-15),int(j)))
 for _,j in sorted(score,reverse=True):
  if j not in chosen:chosen.append(j)
  if len(chosen)>=18:break
 out['spectrum']=np.round(freq,1).tolist()
 modes=[]
 for j in sorted(set(chosen)):
  v=vectors[:,j].reshape(shape);q=np.linalg.norm(v,axis=1)**2;pct=(q.sum()**2/(n*(q*q).sum()))
  maxnorm=float(np.max(np.linalg.norm(v,axis=1)))
  u=np.round(v/maxnorm*127).astype(np.int8)
  modes.append([int(j+1),round(float(freq[j]),1),round(float(pct),3),round(float(sum(q[i] for i in oxy)/q.sum()),3),base64.b64encode(u.tobytes()).decode()])
 out['modes']=modes
 inertia=np.zeros((3,3))
 for mass,pos in zip(masses,coords): inertia+=mass*((pos@pos)*np.eye(3)-np.outer(pos,pos))
 vals,axes=np.linalg.eigh(inertia)
 out['inertia']=np.round(vals,2).tolist();out['axes']=np.round(axes.T,5).tolist()
 return out
for r in D:
 path='motion-results/'+r['id']+'.json'
 if os.path.exists(path):continue
 try:out=calc(r)
 except Exception as e:out={k:r[k] for k in ['id','name','status','source','group']};out['error']='Calculation failed: '+str(e)
 open(path,'w').write(json.dumps(out,separators=(',',':')))
 print(r['name'],out.get('error','OK'),out.get('gradient'),out.get('imag'),flush=True)

# Pack archive
import gzip
arr=[json.load(open('motion-results/'+r['id']+'.json')) for r in D]
open('assets/oxidized-lipid-motion-data.txt','wb').write(base64.b64encode(gzip.compress(json.dumps(arr,separators=(',',':')).encode(),mtime=0)))
