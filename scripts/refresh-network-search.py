#!/usr/bin/env python3
"""Refresh the public two-host search index without requiring sitemap edits.
Reads only public Pages hosts and GitHub's public repository inventory. Existing
indexed URLs are revisited independently of sitemap membership; new links are
discovered during page parsing. A transient network failure leaves old entries
intact; explicit 404/410 or noindex removes the entry and persists a negative receipt.
New sitemap URLs require a successful fetch before publication. Standard library only.
Run: python scripts/refresh-network-search.py --output /tmp/network-search-refresh
Publish generated JSON shards and manifest atomically in data/network-search/.
"""
import argparse,json,re,time,hashlib,concurrent.futures,urllib.request,urllib.parse,urllib.error,urllib.robotparser,xml.etree.ElementTree as ET,html,datetime
from html.parser import HTMLParser
from pathlib import Path
from collections import Counter,defaultdict
hosts={'thealexkchen.github.io','inquilinekea.github.io'}
FALLBACK_NAMES = ['active-matter-lab', 'adaptive-world-engine', 'aldh5a1-qm', 'alex-k-chen', 'alexkchen', 'amazon-rainforest-macaw', 'bioadductomics-atlas', 'biologicalresilienceobservatory', 'biomolecule-atlas', 'cga-dopamine-semiquinone-hat', 'cognitive-phase-space-observatory', 'da-detox-qc', 'dopamine-lab', 'dopamine-neuron-sim', 'dopamine-quinone-detox-atlas', 'dopamine-redox-chemistry', 'ev-atlas', 'fedichev-aging-3d', 'freespace-twistronics', 'genes-encoding-brain-proteins', 'hugofail', 'hyp-pucker-benchmark-continuation', 'immune-simulator', 'intelligence-neuronal-complexity-atlas', 'jekyll-now', 'manifold-flight', 'mathogenesis-picbreeder', 'MicrobiomeSimulator', 'molecular-epistasis-lab-public', 'neuron-explorer', 'nqo1-molecular-rescue-atlas-public', 'oldgithub', 'planet-climate-lab', 'protein-policy-lab', 'ProtistAquarium', 'quinone-atlas', 'rejuvenation-landscape-public', 'rheos', 'scienceclaw-hackathon-2026', 'scienceclaw-responsive-atlas-2026', 'snc-msn-dopamine-simulator', 'StellarGCM', 'swarm-topology-atlas', 'thymus-sim']
VALID={x.lower() for x in FALLBACK_NAMES}
ROBOT_RULES={}
EXCLUSION_PATH=Path(__file__).with_name('network-search-exclusions.json')
def url_hash(url):
 return hashlib.sha256(url.encode()).hexdigest()
def load_exclusions(path=EXCLUSION_PATH):
 data=json.loads(path.read_text())['excluded_url_sha256']
 if not isinstance(data,list) or any(not re.fullmatch(r'[0-9a-f]{64}',x) for x in data):
  raise ValueError('Invalid review exclusion list')
 return set(data)
EXCLUDED=load_exclusions()
def may_retry(url,negative,today):
 last=negative.get(url_hash(url))
 return not last or (datetime.date.fromisoformat(today)-datetime.date.fromisoformat(last)).days>=7
class OwnRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self, req, fp, code, msg, headers, newurl):
  src=urllib.parse.urlsplit(req.full_url).hostname
  dst=urllib.parse.urlsplit(newurl).hostname
  if (src in hosts and dst not in hosts) or (src=='api.github.com' and dst!='api.github.com'):
   raise urllib.error.HTTPError(req.full_url,403,'Out-of-scope redirect',headers,fp)
  return super().redirect_request(req, fp, code, msg, headers, newurl)
def norm(s,base='https://thealexkchen.github.io/'):
 try:
  u=urllib.parse.urlsplit(urllib.parse.urljoin(base,html.unescape(s)))
  if u.scheme not in ('https','http') or u.hostname not in hosts or u.username or u.password:return None
  path=u.path or '/'
  if u.hostname=='inquilinekea.github.io':
   p=path.strip('/').split('/')[0].lower()
   if p not in VALID and p not in {'','alexkchen'}:return None
  if re.search(r'\.(?:png|jpg|jpeg|webp|svg|gif|pdf|mp4|webm|mp3|css|js|json|tsv|csv|pdb|cif|zip|gz|wasm|woff2?|xml|txt|ico|map|mol|sdf|xlsx?|docx?|pptx?)$',path,re.I):return None
  if not re.search(r'\.(html?|md)$',path,re.I) and '.' in path.rstrip('/').rsplit('/',1)[-1]:return None
  if path.endswith('/index.html'):path=path[:-10]
  if '/assets/' in path or '/data/' in path or '/node_modules/' in path:return None
  rules=ROBOT_RULES.get(u.hostname)
  if rules and not rules.can_fetch('Alex-Network-Search',urllib.parse.urlunsplit(('https',u.hostname,path,'',''))):return None
  normalized=urllib.parse.urlunsplit(('https',u.hostname,path,'',''))
  return None if url_hash(normalized) in EXCLUDED else normalized
 except Exception:return None
def get(url,limit=5_000_000):
 for repeat in range(2):
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'Alex-Network-Search/1.0 (public page indexing)','Accept':'text/html,application/xhtml+xml,application/xml,text/plain;q=0.8,*/*;q=0.2'})
   opener=urllib.request.build_opener(OwnRedirect())
   with opener.open(req,timeout=9) as r:
    return (r.status,r.url,r.headers.get('Content-Type',''),r.read(limit).decode('utf-8','replace'),r.headers.get('X-Robots-Tag',''))
  except urllib.error.HTTPError as e:return (e.code,url,'','','')
  except Exception as e:
   if repeat==1:return (0,url,'','','')
class Parser(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True);self.skip=0;self.mode='';self.title=[];self.headings=[];self.parts=[];self.links=[];self.desc='';self.robots='';self.canonical='';self.refresh='';self.in_main=False;self.main=[]
 def handle_starttag(self,t,attrs):
  a=dict(attrs)
  if t in ('script','style','noscript','svg','template','canvas'):self.skip+=1
  if self.skip:return
  if t in ('title','h1','h2','h3','h4'):self.mode=t
  if t=='main':self.in_main=True
  if t=='a' and a.get('href'):self.links.append(a['href'])
  if t=='meta':
   name=a.get('name','').lower()
   if name=='description':self.desc=a.get('content','')
   if name in ('robots','alex-network-search'):self.robots+=' '+a.get('content','').lower()
   if a.get('http-equiv','').lower()=='refresh':self.refresh=a.get('content','')
  if t=='link' and a.get('rel','').lower()=='canonical':self.canonical=a.get('href','')
 def handle_endtag(self,t):
  if t in ('script','style','noscript','svg','template','canvas'):
   self.skip=max(0,self.skip-1)
  if t==self.mode:self.mode=''
  if t=='main':self.in_main=False
 def handle_data(self,s):
  if self.skip:return
  s=' '.join(s.split())
  if not s:return
  if self.mode=='title':self.title.append(s);return
  if self.mode.startswith('h'):self.headings.append(s)
  self.parts.append(s)
  if self.in_main:self.main.append(s)
def extract(url):
 status,final,ct,raw,xrobots=get(url)
 if status!=200:return (url,None,[],status)
 final=norm(final)
 if not final:return (url,None,[],status)
 if re.search(r'\b(?:noindex|none)\b',xrobots,re.I):return (url,None,[],status)
 if not ('html' in ct or final.endswith('.md') or '<html' in raw[:2000].lower()):return (url,None,[],status)
 if final.endswith('.md') and 'html' not in ct:
  title=next((x.lstrip('# ').strip() for x in raw.splitlines() if x.startswith('# ')),final.split('/')[-1]);desc=' '.join(raw.split())[:450]
  return (url,{'url':final,'title':title,'description':desc,'headings':'','text':' '.join(raw.split())[:4500],'kind':'text'},[],status)
 p=Parser()
 try:p.feed(raw)
 except Exception:pass
 if re.search(r'\b(?:noindex|none)\b',p.robots):return (url,None,[],status)
 links=[] if re.search(r'\bnofollow\b',p.robots+' '+xrobots,re.I) else [u for v in p.links if (u:=norm(v,final))]
 if p.refresh:
  m=re.search(r'url\s*=\s*([^;]+)',p.refresh,re.I)
  if m and (u:=norm(m.group(1).strip("' \""),final)):links.append(u)
  return (url,None,links,status)
 canon=norm(p.canonical,final) if p.canonical else None
 if p.canonical and canon!=final:
  if canon:links.append(canon)
  return (url,None,links,status)
 title=' '.join(p.title).strip() or (p.headings[0] if p.headings else '') or urllib.parse.unquote(final.rstrip('/').split('/')[-1]).replace('-',' ').title()
 if not title or title.lower() in ('404','page not found','site not found'):return (url,None,links,status)
 body=' '.join(p.main or p.parts)
 h=' · '.join(dict.fromkeys(p.headings))[:2200]
 desc=p.desc.strip() or body[:420]
 # All visible vocabulary, mapped to unique normalized word tokens. This retains terms beyond the excerpt.
 words=re.findall(r"(?u)[\w][\w+–−-]{1,35}",body.lower())
 counts=Counter(words)
 stop=set('the and for are this with that from you your not was have has all but can use its also will into more how where one which about our their than each there these were when such most what other page source data used'.split())
 # Keep informative long/rare terms first, followed by common terms; cap to bounded index size.
 vocab=sorted((t for t in counts if t not in stop and not t.isdigit()),key=lambda t:(-min(counts[t],5),-len(t),t))[:450]
 return (url,{'url':final,'title':title[:250],'description':desc[:520],'headings':h,'text':body[:3500],'terms':' '.join(vocab),'kind':'interactive' if (len(body)<250 and ('<script' in raw or '<canvas' in raw)) else 'page'},links,status)
def sm(url):
 status,final,ct,raw,_=get(url,2_000_000)
 if status!=200:return []
 try:
  root=ET.fromstring(raw);out=[]
  for el in root.iter():
   if el.tag.split('}')[-1]=='loc' and el.text:
    u=norm(el.text,url)
    if u:out.append(u)
  return out
 except: return []
def json_get(url):
 status,final,ct,text,_=get(url,8_000_000)
 if status!=200:raise RuntimeError(f'{status}: {url}')
 return json.loads(text)

def metadata(url):
 path=urllib.parse.urlsplit(url).path
 stem=re.sub(r'\.(html?|md)$','',urllib.parse.unquote(path.rstrip('/').split('/')[-1]),flags=re.I)
 if '/intelligence-neuronal-complexity-atlas/genes/' in path:title=stem.upper()+' — Intelligence and neuronal complexity'
 elif '/intelligence-neuronal-complexity-atlas/records/' in path:title=stem.upper()+' — Protein complex record'
 else:title=stem.replace('-',' ').replace('_',' ').title() or 'Alex K. Chen'
 return {'url':url,'title':title,'description':'Listed in the published sitemap; searchable title and URL only. Body not yet crawled.','headings':'','text':'','terms':'','kind':'sitemap'}

def main():
 global VALID
 ap=argparse.ArgumentParser();ap.add_argument('--output',required=True);ap.add_argument('--previous-dir',help='Local directory containing prior manifest and index shards');ap.add_argument('--max-pages',type=int,default=1150);args=ap.parse_args()
 out=Path(args.output);out.mkdir(parents=True,exist_ok=True)
 today=datetime.datetime.now(datetime.timezone.utc).date().isoformat()
 home='https://thealexkchen.github.io/'
 base=home+'data/network-search/'
 prevdir=Path(args.previous_dir) if args.previous_dir else None
 def read_previous(filename):
  return json.loads((prevdir/filename).read_text()) if prevdir else json_get(base+filename)
 manifest=read_previous('manifest.json')
 negative=dict(manifest.get('negativeReceipts',{}))
 if any(not re.fullmatch(r'[0-9a-f]{64}',k) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}',v) for k,v in negative.items()):raise RuntimeError('Invalid negative receipt') 
 names=manifest.get('shards',[])
 if not names or any(not re.fullmatch(r'(?:part|seed)-[0-9a-f]+\.json',x) for x in names):raise RuntimeError('Invalid previous index manifest')
 with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
  old_lists=list(ex.map(read_previous,names))
 previous={d['url']:d for rows in old_lists for d in rows if d.get('url')}
 inventory=[]
 try:
  for i in range(1,11):
   row=json_get(f'https://api.github.com/users/InquilineKea/repos?per_page=100&page={i}')
   inventory.extend(row)
   if len(row)<100:break
  enabled=[r['name'] for r in inventory if not r.get('private') and r.get('has_pages')]
  if enabled:VALID={x.lower() for x in enabled}
  else:enabled=FALLBACK_NAMES
 except Exception as e:
  print('Public repository inventory unavailable; using prior allow-list',e,flush=True)
  enabled=manifest.get('rootNames') or FALLBACK_NAMES
  VALID={x.lower() for x in enabled}
 roots=[home]+['https://inquilinekea.github.io/'+name+'/' for name in enabled]
 for host in hosts:
  status,_,_,txt,_=get('https://'+host+'/robots.txt',500000)
  if status==200:
   rp=urllib.robotparser.RobotFileParser();rp.parse(txt.splitlines());ROBOT_RULES[host]=rp
 previous={u:d for u,d in previous.items() if norm(u)}
 with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
  discoveries=list(pool.map(sm,[r+'sitemap.xml' for r in roots]))
 sitemap_urls={v for rows in discoveries for v in rows}
 old_alias='https://inquilinekea.github.io/genes-encoding-brain-proteins/'
 new_alias='https://inquilinekea.github.io/intelligence-neuronal-complexity-atlas/'
 def canonical_alias(u):
  new=new_alias+u[len(old_alias):] if u.startswith(old_alias) else u
  return new if new in sitemap_urls or new in previous else u
 sitemap_urls={canonical_alias(u) for u in sitemap_urls if norm(u)}
 docs={canonical_alias(u):d for u,d in previous.items() if canonical_alias(u)==u and url_hash(u) not in negative}
 # No new titles or URLs are published until a successful content fetch.
 # Existing title-only entries from the historical seed are retained and rotated.
 new_sitemap_pages=sorted(u for u in sitemap_urls if u not in docs and may_retry(u,negative,today))
 for d in docs.values():d.setdefault('last_checked',manifest.get('generated',''))
 # Existing full-text pages plus a rotating sample of sitemap-only entries. New
 # discovered pages are crawled in later rounds; no sitemap changes needed for existing pages.
 old_pages=sorted((u for u,d in docs.items() if d.get('kind')!='sitemap'),key=lambda u:docs[u].get('last_checked',''))
 metadata_pages=sorted((u for u,d in docs.items() if d.get('kind')=='sitemap'),key=lambda u:docs[u].get('last_checked',''))
 initial=list(dict.fromkeys(roots+old_pages[:min(len(old_pages),max(0,args.max_pages-250))]+metadata_pages[:100]+new_sitemap_pages[:100]))
 initial=[u for u in initial if norm(u) and canonical_alias(u)==u and u!=home+'network-search.html' and may_retry(u,negative,today)]
 seen=set();queue=initial;failures=0;checked=0
 for round_no in range(4):
  wanted=[u for u in dict.fromkeys(queue) if u not in seen and norm(u) and canonical_alias(u)==u and u!=home+'network-search.html' and may_retry(u,negative,today)][:max(0,args.max_pages-len(seen))]
  if not wanted:break
  seen.update(wanted);discovered=[]
  with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
   for fut in concurrent.futures.as_completed([pool.submit(extract,u) for u in wanted]):
    try:u,doc,links,status=fut.result()
    except Exception:failures+=1;continue
    discovered.extend(links);checked+=1
    if doc:
     if doc['url']!=u:docs.pop(u,None)
     negative.pop(url_hash(u),None);negative.pop(url_hash(doc['url']),None)
     doc['last_checked']=today;docs[doc['url']]=doc
    elif status in (404,410,200):
     # 200 with no document means detected nonindexable or canonical redirect.
     docs.pop(u,None);negative[url_hash(u)]=today
    elif u in docs:
     failures+=1
   # newly linked pages are prioritized over already known sitemap-only pages.
  queue=sorted(set(discovered),key=lambda u:(u in docs,u))
  print(f'Round {round_no}: {len(wanted)} checked; {len(docs)} records; {failures} transient failures',flush=True)
 if checked==0 or failures>checked/3:raise RuntimeError('Too many unavailable pages; refuse to overwrite existing index')
 docs.pop(home+'network-search.html',None)
 for d in docs.values():
  d['text']=d.get('text','')[:1800];d['headings']=d.get('headings','')[:1600];d['terms']=' '.join(d.get('terms','').split()[:380])
 chunks=[];cur=[];size=0
 for d in sorted(docs.values(),key=lambda a:(a.get('kind')=='sitemap',a['url'])):
  if not norm(d['url']) or url_hash(d['url']) in negative:continue
  n=len(json.dumps(d,ensure_ascii=False).encode())
  if size+n>210000 and cur:chunks.append(cur);cur=[];size=0
  cur.append(d);size+=n
 if cur:chunks.append(cur)
 newnames=[]
 for i,chunk in enumerate(chunks):
  body=json.dumps(chunk,ensure_ascii=False,separators=(',',':'))
  file='part-'+hashlib.sha256(body.encode()).hexdigest()[:24]+'.json';(out/file).write_text(body);newnames.append(file)
 packed=[d for x in chunks for d in x]
 result={'generated':today,'crawled':sum(d.get('kind') not in ('sitemap','metadata') for d in packed),'additionalVerified':sum(d.get('kind')=='metadata' for d in packed),'sitemapOnly':sum(d.get('kind')=='sitemap' for d in packed),'rootCount':len(roots),'rootNames':enabled,'shards':newnames,'checkedThisRefresh':checked,'transientFailures':failures,'negativeReceipts':negative,'note':'Existing pages are recrawled independent of their sitemap status, with new pages discovered via links and public sitemaps. A rotating budget covers large collections; historical title-only records persist until checked. New URLs require successful fetch; known negative receipts are retried after seven days if rediscovered.'}
 (out/'manifest.json').write_text(json.dumps(result,ensure_ascii=False))
 print('FINAL',json.dumps(result),flush=True)
if __name__=='__main__':main()
