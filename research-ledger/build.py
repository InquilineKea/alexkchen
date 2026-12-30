#!/usr/bin/env python3
"""Build a deterministic public catalog from pinned public source files. Python standard library only."""
import argparse, concurrent.futures, gzip, hashlib, json, pathlib, re, sqlite3, subprocess, urllib.parse, urllib.request
HERE=pathlib.Path(__file__).resolve().parent
MAIN='thealexkchen/thealexkchen.github.io'
REPOS={MAIN:'main','InquilineKea/bioadductomics-atlas':'main','InquilineKea/biomolecule-atlas':'main'}
MAIN_FILES=['data/project-review-workbench.json','data/site-decision-records.json','project-index.json','attention-fork-map.html','research-papers.html','scripts/network-search-exclusions.json']
DATASETS=[(MAIN,p,'measurement') for p in ['mnp-human-data.json','mnp-animal-data.json','mnp-soil-data.json','mnp-method-data.json','mnp-exposure-data.json','mnp-composite-data.json']]+[(MAIN,'mnp-quality-audits.json','quality audit'),(MAIN,'mitocarta-molecular-data.json','gene catalog'),('InquilineKea/bioadductomics-atlas','expanded-chemistry.json','evidence catalog'),('InquilineKea/biomolecule-atlas','public/library/plant-metabolites.json','curated occurrence'),('InquilineKea/biomolecule-atlas','public/library/plant-compound-occurrences.json','occurrence catalog')]
HOSTS={'thealexkchen.github.io','inquilinekea.github.io'}
def j(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'),sort_keys=True)
def sha(b):return hashlib.sha256(b if isinstance(b,bytes) else b.encode()).hexdigest()
def sid(prefix,x):return prefix+'-'+sha(x)[:24]
def parse(p):return json.loads(p.read_text())
def url(v):
 if not isinstance(v,str) or not v.strip(): return None
 x=urllib.parse.urlsplit(urllib.parse.urljoin('https://thealexkchen.github.io/',v.strip()))
 if x.scheme not in ('http','https') or not x.netloc or x.username or x.password:return None
 return urllib.parse.urlunsplit((x.scheme.lower(),x.netloc.lower(),x.path or '/',x.query,x.fragment))
def getsha(repo,ref):
 out=subprocess.check_output(['git','ls-remote','https://github.com/'+repo+'.git','refs/heads/'+ref],text=True).split()
 if not out or not re.fullmatch(r'[0-9a-f]{40}',out[0]):raise RuntimeError('cannot resolve '+repo+':'+ref)
 return out[0]
def download(root,refs=None):
 root.mkdir(parents=True,exist_ok=True)
 v=refs or {'main':getsha(MAIN,'main'),'network':getsha(MAIN,'network-search-data'),'external':{k:getsha(k,branch) for k,branch in REPOS.items() if k!=MAIN}}
 def fetch(repo,ref,p,local):
  if not re.fullmatch(r'[0-9a-f]{40}',ref):raise ValueError('invalid commit')
  request=urllib.request.Request('https://raw.githubusercontent.com/'+repo+'/'+ref+'/'+p,headers={'User-Agent':'public-research-ledger'})
  with urllib.request.urlopen(request,timeout=50) as r:data=r.read()
  local.parent.mkdir(parents=True,exist_ok=True);local.write_bytes(data);return len(data)
 fetch(MAIN,v['network'],'data/network-search/manifest.json',root/'network/manifest.json')
 m=parse(root/'network/manifest.json');assert all(re.fullmatch(r'(part|seed)-[0-9a-f]+\.json',p) for p in m['shards'])
 jobs=[(MAIN,v['network'],'data/network-search/'+p,root/'network'/p) for p in m['shards']]+[(MAIN,v['main'],p,root/p) for p in MAIN_FILES]
 ds=[]
 for repo,p,scope in DATASETS:
  ref=v['main'] if repo==MAIN else v['external'][repo];local=root/'evidence'/p.split('/')[-1];jobs.append((repo,ref,p,local));ds.append({'repo':repo,'commit':ref,'path':p,'file':str(local),'scope':scope})
 with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(lambda t:fetch(*t),jobs))
 (root/'versions.json').write_text(j({'repo':MAIN,**v}));(root/'evidence-registry.json').write_text(j(ds))
def extract(path,id):
 s=path.read_text();m=re.search(r'<script\b(?=[^>]*\bid=["\']'+re.escape(id)+r'["\'])[^>]*>(.*?)</script>',s,re.S);assert m,id;return json.loads(m.group(1))
def build(root,out):
 v=parse(root/'versions.json');m=parse(root/'network/manifest.json');pr=parse(root/'project-index.json');rv=parse(root/'data/project-review-workbench.json');dv=parse(root/'data/site-decision-records.json');pp=extract(root/'research-papers.html','atlas-data');f=extract(root/'attention-fork-map.html','route-data');reg=parse(root/'evidence-registry.json')
 exclude=set(parse(root/'scripts/network-search-exclusions.json')['excluded_url_sha256']) if (root/'scripts/network-search-exclusions.json').exists() else set()
 assert exclude, 'refuse public export without explicit hold filter'
 if out.exists():out.unlink() # generated output only, never edit existing source DB
 db=sqlite3.connect(out);db.row_factory=sqlite3.Row;db.execute('PRAGMA foreign_keys=ON');db.executescript((HERE/'schema.sql').read_text());db.executescript('CREATE TABLE search_ref (row_id INTEGER PRIMARY KEY, kind TEXT NOT NULL, record_id TEXT NOT NULL, url TEXT, title TEXT); CREATE VIRTUAL TABLE search USING fts5(title,text,content="",detail=column,tokenize="unicode61 remove_diacritics 2");')
 meta={};pages={};search=[]
 def blocked(u):return not u or sha(u) in exclude or sha(u.rstrip('/')) in exclude
 def pg(u,title='',desc='',scope='catalog-only',source='catalog',headings='',excerpt='',terms='',kind='',checked=None,group=None,artifact=None,evidence=None):
  u=url(u)
  if blocked(u):return None
  if u in pages:
   db.execute('UPDATE page SET group_name=COALESCE(group_name,?),artifact_kind=COALESCE(artifact_kind,?),catalog_evidence=COALESCE(catalog_evidence,?) WHERE page_id=?',(group,artifact,evidence or None,pages[u]));return pages[u]
  i=sid('page',u);pages[u]=i;db.execute('INSERT INTO page VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(i,u,title or u,desc or '',headings or '',excerpt or '',terms or '',scope,kind or scope,checked,group,artifact,evidence or None,source));return i
 network=[]
 for shard in m['shards']:
  for r in parse(root/'network'/shard):
   u=url(r['url']);assert urllib.parse.urlsplit(u).hostname in HOSTS
   network.append(u)
   k=r.get('kind',''); scope='sitemap-only' if 'sitemap' in k.lower() else 'crawled' if k.lower() in ('crawled','page','text','interactive') else 'verified-url' if 'verified' in k.lower() else 'crawled' if r.get('text') else 'sitemap-only'
   pg(u,r.get('title'),r.get('description'),scope,'network-search-data/'+shard,r.get('headings'),r.get('text'),r.get('terms'),k,r.get('last_checked'))
 assert len(network)==len(set(network))==m['crawled']+m['sitemapOnly']+m.get('additionalVerified',0)
 for r in rv['records']:pg(r['url'],r['title'],r.get('desc'),source='project-review-workbench.json',group=r.get('group'),artifact=r.get('kind'),evidence=r.get('evidence'))
 for p in pr['projects']:
  root_url=url(p['url']);pid=pg(root_url,p['title'],p.get('description'),source='project-index.json',group=p.get('family'),artifact=p.get('kind'),evidence=p.get('evidence'))
  if pid is None:continue
  db.execute('INSERT INTO project VALUES (?,?,?,?,?,?,?,?,?,?,?)',(p['key'],p['title'],root_url,p.get('code'),p.get('description'),p.get('family'),p.get('kind'),p.get('evidence'),p.get('status'),p.get('showcaseTier'),j(p)))
  db.execute('INSERT INTO project_page VALUES (?,?,?)',(p['key'],pid,'catalogued-root'))
  x=urllib.parse.urlsplit(root_url)
  if x.hostname=='inquilinekea.github.io' and x.path!='/':
   prefix='https://'+x.netloc+x.path.rstrip('/')+'/'
   for u,pi in pages.items():
    if u!=root_url and u.startswith(prefix):db.execute('INSERT OR IGNORE INTO project_page VALUES (?,?,?)',(p['key'],pi,'url-prefix-candidate (not verified membership)'))
  for e in p.get('extraLinks',[]):
   u=url(e.get('url'))
   if u in pages:db.execute('INSERT OR IGNORE INTO project_page VALUES (?,?,?)',(p['key'],pages[u],'explicit catalog cross-link'))
 for r in rv['prototypes']:
  db.execute('INSERT INTO review_proposal VALUES (?,?,?,?,?,?,?,?,?,?,?)',(r['id'],r['title'],r['taskUrl'],r.get('human'),r.get('provenance'),r.get('boundary'),r.get('task'),r.get('pass'),r.get('reverse'),r.get('source'),r['status']))
  for u in r['targets']:
   if url(u) in pages:db.execute('INSERT INTO review_target VALUES (?,?)',(r['id'],pages[url(u)]))
  search.append(('review',r['id'],r['taskUrl'],r['title'],' '.join(str(r.get(k,'')) for k in ['human','boundary','task','pass','reverse'])))
 for r in dv['records']:
  db.execute('INSERT INTO decision VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(r['id'],r.get('date'),r['title'],r.get('area'),r.get('origin'),r.get('user_direction'),r.get('agent_action'),r.get('evidence_url'),r.get('evidence_type'),r.get('status'),r.get('boundary'),r.get('verification'),j(r.get('evidence',{})),j(r.get('alternatives',[])),r.get('next_fork'),pages.get(url(r.get('evidence_url')))))
  search.append(('decision',r['id'],r.get('evidence_url'),r['title'],' '.join(str(r.get(k,'')) for k in ['area','user_direction','agent_action','boundary','next_fork'])))
 for tier in ['active','reading','archive']:
  for n,r in enumerate(pp[tier]):
   u=url(r['url']);i=sid('paper',u);doi=urllib.parse.urlsplit(u).path.lstrip('/') if urllib.parse.urlsplit(u).hostname=='doi.org' else None; pm=re.search(r'pubmed\.ncbi\.nlm\.nih\.gov/(\d+)',u);pmid=pm.group(1) if pm else None
   db.execute('INSERT OR IGNORE INTO paper VALUES (?,?,?,?,?,?)',(i,u,r['title'],doi,pmid,'Public bibliography; title and link, not claim validation'))
   db.execute('INSERT INTO paper_selection VALUES (?,?,?,?,?,?,?,?)',(sid('selection',tier+':'+str(n)+':'+u),i,tier,r.get('category'),r['title'],r.get('idea'),r.get('selection'),j(r)))
 for r in f:
  q=r['id'];db.execute('INSERT INTO attention_question VALUES (?,?,?,?,?)',(q,r.get('area'),r['question'],r.get('constraint'),'https://thealexkchen.github.io/attention-fork-map.html'))
  for n,b in enumerate(r['branches']):
   i=sid('branch',q+':'+str(n));db.execute('INSERT INTO attention_branch VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',(i,q,b.get('name'),b.get('tag'),b.get('kind'),b.get('desc'),b.get('artifact'),b.get('url'),b.get('proof'),b.get('bound'),b.get('test'),j(b)))
   search.append(('fork',i,'https://thealexkchen.github.io/attention-fork-map.html',r['question']+' · '+b.get('name',''),j(b)))
 reg=reg+[dict(d,view="table") for d in reg if d["path"]=="mnp-quality-audits.json"]
 for d in reg:
  file=root/'evidence'/d['path'].split('/')[-1];raw=file.read_bytes();obj=json.loads(raw);base=d['path'].split('/')[-1];did=sid('dataset',d['repo']+'/'+d['path']+('#table' if d.get('view')=='table' else ''));sc=d.get('scope') or next((t[2] for t in DATASETS if t[1]==d['path']),'public catalog');rows=obj if isinstance(obj,list) else obj.get(d.get('view') or 'rows',obj.get('entries',obj.get('audits',[])));cols={k:obj[k] for k in ['columns','rubric','sources','version','source','citation','taxa','fams'] if k in obj} if isinstance(obj,dict) else None;source='https://github.com/'+d['repo']+'/blob/'+d['commit']+'/'+d['path'];scope=str(obj.get('scope',obj.get('note',obj.get('caveat',sc)))) if isinstance(obj,dict) else sc
  db.execute('INSERT INTO dataset VALUES (?,?,?,?,?,?,?,?,?,?)',(did,base+(' · comparative table' if d.get('view')=='table' else ''),d['repo'],d['path'],d['commit'],source,sha(raw),len(rows),scope,j(cols)))
  for n,r in enumerate(rows):
   if isinstance(r,dict):
    key=str(r.get('id',r.get('name',n)));title=str(r.get('title',r.get('study',r.get('name',key))));cat=str(r.get('category',r.get('family',r.get('lane',sc))));su=url(r.get('url')); entry=obj.get('sources',{}).get(r.get('source')) if isinstance(obj,dict) and isinstance(obj.get('sources'),dict) else None;su=su or (url(entry[1]) if isinstance(entry,list) and len(entry)>1 else None);method=r.get('method');matrix=r.get('matrix',r.get('taxon'));meas=r.get('measurement',r.get('observation'));numeric=r.get('value') if isinstance(r.get('value'),(float,int)) else None;unit=r.get('unit');caveat=r.get('note',r.get('limit'));caveat=str(caveat) if caveat is not None else None
   else:
    key=str(r[0])+':'+str(r[1]);title=str(r[1]);cat=sc;su=('https://pubchem.ncbi.nlm.nih.gov/compound/'+str(r[2]) if 'occurrences' in base and str(r[2]).isdigit() else None);method=matrix=meas=numeric=unit=None;caveat='Catalog membership/occurrence, not abundance, activity or toxicity.'
   rid=sid('evidence',did+':'+str(n));db.execute('INSERT INTO evidence_record VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(rid,did,key,n,title,cat,su,method,matrix,meas,numeric,unit,caveat,j(r)));search.append(('evidence',rid,su or source,title,' '.join(str(x or '') for x in [key,cat,method,matrix,meas,unit,caveat,j(r)[:1800]])))
 for row in db.execute('SELECT page_id,url,title,description,headings,excerpt,terms,group_name FROM page'):search.append(('page',row['page_id'],row['url'],row['title'],' '.join(str(row[k] or '') for k in ['description','headings','excerpt','terms','group_name'])))
 for row in db.execute('SELECT paper_id,url,title,doi,pmid FROM paper'):search.append(('paper',row['paper_id'],row['url'],row['title'],' '.join(str(row[k] or '') for k in ['doi','pmid'])))
 db.executemany('INSERT INTO search_ref VALUES (?,?,?,?,?)',[(i,*r[:4]) for i,r in enumerate(search,1)]);db.executemany('INSERT INTO search(rowid,title,text) VALUES (?,?,?)',[(i,r[3],r[4]) for i,r in enumerate(search,1)]);db.execute('INSERT INTO search(search) VALUES (\'optimize\')')
 counts={t:db.execute('SELECT count(*) FROM '+t).fetchone()[0] for t in ['page','project','project_page','review_proposal','review_target','decision','paper','paper_selection','attention_question','attention_branch','dataset','evidence_record','search_ref']}
 meta={'schema_version':'1','versions':v,'network_count':len(network),'network_manifest_generated':m['generated'],'network_scope_counts':{k:db.execute('SELECT count(*) FROM page WHERE scope=?',(k,)).fetchone()[0] for k in ['crawled','sitemap-only','verified-url','catalog-only']},'counts':counts,'caveat':'Public-source catalog and excerpts; no claim of comprehensive crawl or independently verified papers; dataset rows may repeat and are not commensurate. Private task state stored separately.','excluded_receipts':len(exclude)}
 db.executemany('INSERT INTO meta VALUES (?,?)',[(k,j(val)) for k,val in meta.items()]);db.commit();assert db.execute('PRAGMA integrity_check').fetchone()[0]=='ok';assert not db.execute('PRAGMA foreign_key_check').fetchall();assert all(not blocked(r[0]) for r in db.execute('SELECT url FROM page'));db.execute('VACUUM');db.close();return meta
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--input',type=pathlib.Path,default=pathlib.Path('input'));p.add_argument('--output',type=pathlib.Path,default=pathlib.Path('research-ledger.sqlite'));p.add_argument('--online',action='store_true',help='Fetch current public source commits. Optional --refs pins earlier source versions.');p.add_argument('--refs',type=pathlib.Path);a=p.parse_args()
 if a.online:download(a.input,parse(a.refs) if a.refs else None)
 meta=build(a.input,a.output);meta['sqlite_sha256']=sha(a.output.read_bytes());meta['sqlite_bytes']=a.output.stat().st_size
 gz=a.output.with_suffix(a.output.suffix+'.gz');gz.write_bytes(gzip.compress(a.output.read_bytes(),compresslevel=9,mtime=0));meta['gzip_sha256']=sha(gz.read_bytes());meta['gzip_bytes']=gz.stat().st_size
 a.output.with_name('manifest.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n');print(json.dumps(meta,indent=2,ensure_ascii=False))
