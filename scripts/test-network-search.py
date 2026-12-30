#!/usr/bin/env python3
"""No-network two-generation regression for review-gated index discovery."""
import contextlib,datetime,importlib.util,io,json,pathlib,sys,tempfile,unittest
from unittest.mock import patch
HERE=pathlib.Path(__file__).parent
spec=importlib.util.spec_from_file_location('crawler',HERE/'refresh-network-search.py')
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
HOME='https://thealexkchen.github.io/'
GOOD=HOME+'good.html'; HELD=HOME+'held-test.html'; MISSING=HOME+'missing-test.html'
EXPLICIT=HOME+'review-gated-test.html'; NEW=HOME+'never-seen-test.html'; FRESH=HOME+'fresh-unverified-test.html'
def page(title,extra=''):
 return f'<html><head><title>{title}</title>{extra}</head><body><main>Public text</main></body></html>'
class ReviewGate(unittest.TestCase):
 def test_two_generations_and_recovery(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);seed=root/'seed';seed.mkdir()
   (seed/'manifest.json').write_text(json.dumps({'generated':'2026-12-28','rootNames':['test'],'shards':['part-00.json']}))
   (seed/'part-00.json').write_text(json.dumps([c.metadata(u) for u in (HELD,MISSING,GOOD,EXPLICIT)]))
   fetched=[];recovered=False;extra=[]
   def get(u,limit=0):
    fetched.append(u)
    if u.endswith('robots.txt'):return (200,u,'text/plain','User-agent: *\nAllow: /','')
    if u==HELD and not recovered:return (200,u,'text/html',page('Unlisted','<meta name="robots" content="noindex,nofollow">'),'')
    if u==MISSING and not recovered:return (404,u,'','','')
    if u==NEW:return (200,u,'text/html',page('Unlisted header'),'noindex')
    return (200,u,'text/html',page('OK'),'')
   def sm(u):return [HELD,MISSING,GOOD,EXPLICIT,NEW]+extra if u==HOME+'sitemap.xml' else []
   def run(previous,out,budget):
    fetched.clear()
    with patch.object(sys,'argv',['crawler','--previous-dir',str(previous),'--output',str(out),'--max-pages',str(budget)]), contextlib.redirect_stdout(io.StringIO()):
     c.main()
    m=json.loads((out/'manifest.json').read_text())
    d={r['url'] for n in m['shards'] for r in json.loads((out/n).read_text())}
    return m,d,set(fetched)
   with patch.object(c,'json_get',lambda *_:[{'name':'test','has_pages':True,'private':False}]),patch.object(c,'get',get),patch.object(c,'sm',sm),patch.object(c,'EXCLUDED',c.EXCLUDED|{c.url_hash(EXPLICIT)}):
    m1,d1,f1=run(seed,root/'one',12)
    self.assertTrue({HELD,MISSING,NEW}<=f1)
    self.assertTrue({HELD,MISSING,NEW,EXPLICIT}.isdisjoint(d1))
    self.assertNotIn(EXPLICIT,f1)
    self.assertIn(GOOD,d1)
    self.assertEqual(set(m1['negativeReceipts']),{c.url_hash(u) for u in (HELD,MISSING,NEW)})
    extra.append(FRESH)
    m2,d2,f2=run(root/'one',root/'two',2)
    self.assertTrue({HELD,MISSING,NEW,EXPLICIT}.isdisjoint(d2))
    self.assertTrue({HELD,MISSING,NEW,EXPLICIT,FRESH}.isdisjoint(f2))
    self.assertNotIn(FRESH,d2)
    self.assertEqual(m2['negativeReceipts'],m1['negativeReceipts'])
    # Simulate seven days elapsing; only a newly successful read can restore a URL.
    m2['negativeReceipts']={k:(datetime.date.today()-datetime.timedelta(days=8)).isoformat() for k in m2['negativeReceipts']}
    (root/'two'/'manifest.json').write_text(json.dumps(m2))
    recovered=True
    m3,d3,_=run(root/'two',root/'three',12)
    self.assertTrue({HELD,MISSING,GOOD,FRESH}<=d3)
    self.assertTrue({EXPLICIT,NEW}.isdisjoint(d3))
    self.assertNotIn(c.url_hash(HELD),m3['negativeReceipts'])
 def test_noindex_suppresses_links_and_redirects(self):
  with patch.object(c,'get',lambda *_:(200,HELD,'text/html',page('Hidden','<meta name="robots" content="none"><meta http-equiv="refresh" content="0;url=/link.html">'),'') ):
   self.assertEqual(c.extract(HELD)[1:3],(None,[]))
 def test_new_metadata_does_not_leak_when_outside_budget(self):
  # Two-generation test ensures blocked metadata cannot reappear; normalized
  # exclusion also handles query and index.html aliases without listing URLs.
  with patch.object(c,'EXCLUDED',{c.url_hash(HOME+'held/')}):
   self.assertIsNone(c.norm(HOME+'held/index.html?q=123'))
if __name__=='__main__':unittest.main()
