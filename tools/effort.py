"""Refresh the effort figures in project-index.json from commit history.

Usage: python3 tools/effort.py FOLDER   (FOLDER holds a full clone of each project repository, by name)

For each project with a repository it counts commits on every branch, leaving out merges and housekeeping
(share pictures, READMEs, renames, search tags), the separate days they fall on, and rough working hours:
the time between commits up to 90 minutes apart, plus half an hour for each new sitting. The page is ordered
by those hours. A project whose history can't show its real effort carries "placed", a position set by hand
in the same unit, with "why". This script never changes those two. Then run: node tools/project-index.mjs
"""
import datetime as D, json, os, re, subprocess, sys

HOUSEKEEPING = re.compile(r'share picture|link[- ]preview|preview (picture|image|card)|home link|site verification|google|sitemap|robots|favicon|readme|disclos|social (card|preview)|open graph|rename|seo\b|typo|licen[cs]e|pages (deploy|workflow)|canonical|metadata|discoverab|initial commit', re.I)
EST = D.timezone(D.timedelta(hours=-5))

def figures(repo):
    out = subprocess.run(['git', '-C', repo, 'log', '--all', '--no-merges', '--format=%at\t%s'], capture_output=True, text=True, check=True).stdout
    ts = sorted(int(t) for t, s in (l.split('\t', 1) for l in out.splitlines()) if not HOUSEKEEPING.search(s))
    if not ts: return None
    hours = .5 + sum(g if g <= 1.5 else .5 for g in ((b - a) / 3600 for a, b in zip(ts, ts[1:])))
    day = [D.datetime.fromtimestamp(t, EST).date() for t in ts]
    return {'commits': len(ts), 'days': len(set(day)), 'hours': round(hours, 1), 'first': str(day[0]), 'last': str(day[-1])}

if __name__ == '__main__':
    path = os.path.join(os.path.dirname(__file__), '..', 'project-index.json')
    data = json.load(open(path, encoding='utf8'))
    for p in data['projects']:
        name = (p.get('code') or '').rstrip('/').split('/')[-1]
        repo = os.path.join(sys.argv[1], name)
        if name and os.path.isdir(repo):
            keep = {k: v for k, v in p.get('effort', {}).items() if k in ('placed', 'why')}
            p['effort'] = {**(figures(repo) or {}), **keep}
    data['effortChecked'] = str(D.datetime.now(EST).date())
    json.dump(data, open(path, 'w', encoding='utf8'), ensure_ascii=False, indent=2)
