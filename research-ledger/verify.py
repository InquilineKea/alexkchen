#!/usr/bin/env python3
import argparse,gzip,hashlib,json,pathlib,sqlite3,tempfile,shutil
from query import context,find,connect
p=argparse.ArgumentParser();p.add_argument('--db',type=pathlib.Path,required=True);p.add_argument('--manifest',type=pathlib.Path,required=True);a=p.parse_args();m=json.loads(a.manifest.read_text())
with tempfile.TemporaryDirectory() as td:
 f=a.db
 if f.suffix=='.gz':
  assert hashlib.sha256(f.read_bytes()).hexdigest()==m['gzip_sha256']
  dst=pathlib.Path(td)/'db.sqlite';
  with gzip.open(f,'rb') as src,dst.open('wb') as dest:shutil.copyfileobj(src,dest)
  f=dst
 assert hashlib.sha256(f.read_bytes()).hexdigest()==m['sqlite_sha256'];c=connect(f)
 assert c.execute('pragma integrity_check').fetchone()[0]=='ok';assert not c.execute('pragma foreign_key_check').fetchall()
 for table,n in m['counts'].items():assert c.execute('select count(*) from '+table).fetchone()[0]==n,table
 assert c.execute('select count(*) from page where scope!=\'catalog-only\'').fetchone()[0]==m['network_count']
 assert c.execute('select count(distinct url) from page').fetchone()[0]==m['counts']['page']
 for q in ['NQO1','microplastics','dendrites','mitochondrial','Raman']:
  assert find(c,q,None,5),q
  d=context(c,q,7500);assert len(json.dumps(d,ensure_ascii=False))<=7500,q
 d=context(c,'https://inquilinekea.github.io/nqo1-molecular-rescue-atlas-public/full/',7500);assert len(d['source_linked_reviews'])==1 and d['pages'][0]['url'].endswith('/full/')
 assert len(json.dumps(d,ensure_ascii=False))<=7500
 print('PASS: compressed/download checksum, sqlite integrity, foreign keys, counts, URL uniqueness, five searches, bounded contexts and exact review linkage.')
