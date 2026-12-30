#!/usr/bin/env python3
"""Read-only context retrieval. No LLM, external API, credentials, or model tokens."""
import argparse, gzip, json, pathlib, re, shutil, sqlite3, tempfile, urllib.parse

def connect(path):
 c=sqlite3.connect('file:'+urllib.parse.quote(str(path.resolve()))+'?mode=ro',uri=True);c.row_factory=sqlite3.Row;return c

def qrows(c,sql,params=()):return [dict(r) for r in c.execute(sql,params)]
def find(c,q,kind=None,limit=10):
 terms=re.findall(r'[^\W_]+',q,flags=re.UNICODE)[:12]
 if not terms:return []
 query=' AND '.join('"'+t.replace('"','""')+'"' for t in terms)
 return qrows(c,'SELECT r.kind,r.record_id,r.title,r.url FROM search JOIN search_ref r ON r.row_id=search.rowid WHERE search MATCH ? '+('AND r.kind=? ' if kind else '')+'ORDER BY CASE WHEN lower(r.title) LIKE ? THEN 0 ELSE 1 END, CASE WHEN EXISTS(SELECT 1 FROM project_page pp WHERE pp.page_id=r.record_id AND pp.relation="catalogued-root") THEN 0 ELSE 1 END, bm25(search, 3.0, 1.0),r.title LIMIT ?',(query,*([kind] if kind else []),'%'+q.lower()+'%',limit))
def page(c,r):
 p=dict(c.execute('SELECT * FROM page WHERE page_id=?',(r['record_id'],)).fetchone());p['excerpt']=p['excerpt'][:1300];p['headings']=p['headings'][:450];p.pop('terms',None);p['description']=p['description'][:350];return p

def context(c,query,max_chars=7500):
 if max_chars<1500:raise ValueError('minimum --max-chars is 1500')
 exact=c.execute('SELECT page_id FROM page WHERE url=?',(query,)).fetchone()
 if exact: rows=[{'record_id':exact[0]}];topic=c.execute('SELECT title FROM page WHERE page_id=?',(exact[0],)).fetchone()[0]
 else: rows=find(c,query,'page',3);topic=query
 out={'query':query,'snapshot':json.loads(c.execute("SELECT value FROM meta WHERE key='network_manifest_generated'").fetchone()[0]),'scope':'Public indexed excerpts + public catalog, not independent scientific validation. Related lexical search is not claim support. No private data, no cached task approvals.','pages':[],'projects':[],'source_linked_reviews':[],'documented_decisions':[],'related_papers':[],'related_evidence_records':[],'next_step':'Check exact source and artifact versions; use the coordination queue for assignments; do not infer human approval from a proposed test.'}
 def add(key,item):
  out[key].append(item)
  if len(json.dumps(out,ensure_ascii=False))>max_chars:out[key].pop();return False
  return True
 for r in rows:
  p=page(c,r)
  if not add('pages',p):continue
  pid=p['page_id']
  for x in qrows(c,'SELECT p.project_id,p.title,p.kind,p.evidence,p.priority_tier,pp.relation FROM project p JOIN project_page pp USING(project_id) WHERE pp.page_id=? LIMIT 5',(pid,)):
   add('projects',x)
  for x in qrows(c,'SELECT r.review_id,r.documented_direction,r.provenance_url,r.evidence_boundary,r.test,r.pass_criterion,r.reversal_condition,r.source_url,r.status FROM review_proposal r JOIN review_target t USING(review_id) WHERE t.page_id=?',(pid,)):
   add('source_linked_reviews',x)
  for x in qrows(c,'SELECT decision_id,date,title,origin,user_direction,agent_action,boundary,evidence_url,status FROM decision WHERE page_id=? LIMIT 5',(pid,)):add('documented_decisions',x)
 # Search the literal user query, or page title for a selected URL; exact decision links remain separate.
 terms=re.findall(r'[^\W_]+',topic)[:4];term=' '.join(terms)
 for x in find(c,term,'paper',5):add('related_papers',x)
 for x in find(c,term,'evidence',4):add('related_evidence_records',x)
 return out

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--db',type=pathlib.Path,default=pathlib.Path('research-ledger.sqlite'));sub=ap.add_subparsers(dest='cmd',required=True)
 s=sub.add_parser('search');s.add_argument('query');s.add_argument('--kind',choices=['page','paper','decision','evidence','review','fork']);s.add_argument('--limit',type=int,default=10)
 s=sub.add_parser('context');s.add_argument('query');s.add_argument('--max-chars',type=int,default=7500)
 s=sub.add_parser('record');s.add_argument('id');sub.add_parser('datasets');sub.add_parser('stats');args=ap.parse_args()
 with tempfile.TemporaryDirectory() as td:
  path=args.db
  if path.suffix=='.gz':
   dst=pathlib.Path(td)/'ledger.sqlite';
   with gzip.open(path,'rb') as src,dst.open('wb') as dest:shutil.copyfileobj(src,dest)
   path=dst
  c=connect(path)
  if args.cmd=='search':res=find(c,args.query,args.kind,max(1,min(args.limit,100)))
  elif args.cmd=='context':res=context(c,args.query,args.max_chars)
  elif args.cmd=='stats':res={r['key']:json.loads(r['value']) for r in c.execute('SELECT * FROM meta')}
  elif args.cmd=='datasets':res=qrows(c,'SELECT dataset_id,title,row_count,scope,source_url,sha256 FROM dataset ORDER BY title')
  else:
   res=None
   for table,key in [('page','page_id'),('project','project_id'),('paper','paper_id'),('decision','decision_id'),('review_proposal','review_id'),('evidence_record','record_id'),('attention_branch','branch_id')]:
    row=c.execute(f'SELECT * FROM {table} WHERE {key}=?',(args.id,)).fetchone()
    if row:res={'type':table,'record':dict(row)};break
  print(json.dumps(res,ensure_ascii=False,indent=None if args.cmd=='context' else 2));c.close()
if __name__=='__main__':main()
