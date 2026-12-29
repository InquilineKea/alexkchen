// Writes project-index.html from project-index.json. Edit the JSON, then run: node tools/project-index.mjs
// Order: within every section, the projects with the most work behind them come first. That is effort.placed when set by hand, otherwise effort.hours (tools/effort.py).
// showcaseTier: flagship and spotlight (the ten most worked on, with a picture), selected (its subject), antigravity, hackathon, game (their own sections).
// In a subject, the first six that open in a browser are cards; the rest, and code-only ones, sit in the fold under them.
// atlases lists the pages hosted on this site itself, in groups; they are searchable but not counted as projects.
// Every project keeps its own #project-<key> link.
import { readFileSync, writeFileSync } from 'node:fs'
const root = new URL('../', import.meta.url), at = f => new URL(f, root)
const data = JSON.parse(readFileSync(at('project-index.json'), 'utf8')), P = data.projects, N = P.length
const byKey = Object.fromEntries(P.map(p => [p.key, p])), SITE = 'https://thealexkchen.github.io/'
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const ext = (u, t, c = '') => `<a${c} href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`
const work = p => p.effort?.placed ?? p.effort?.hours ?? 0, byWork = (a, b) => work(b) - work(a)
const tier = t => P.filter(p => p.showcaseTier === t).sort(byWork)
// Shown only where the public history covers the whole build.
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const built = p => { const e = p.effort; return e && e.placed === undefined && e.commits >= 15 && e.days >= 2 ? `<p class="built">${e.commits} commits on ${e.days} days, ${day(e.first)} to ${day(e.last)}</p>` : '' }
const TITLE = 'Scientific Project Index — Alex K. Chen | Research Atlases & Interactive Simulations'
const DESC = `Explore ${N} public projects by Alex K. Chen: a living protist aquarium, gut microbiome ecology, molecular damage, six dopamine tools, cell atlases, aging models, climate and stars.`

const attrs = p => `id="project-${p.key}" data-key="${p.key}" data-family="${p.family}" data-status="${esc(p.status)}" data-kind="${esc(p.kind)}" data-search="${esc([p.title, p.description, p.kind, p.evidence, p.formerly, ...(p.extraLinks || []).map(e => e.label)].join(' '))}"`
const links = p => [...(p.extraLinks || []).map(e => ext(e.url, esc(e.label))), p.code && p.code !== p.url ? ext(p.code, 'Code') : ''].filter(Boolean).join('')
const more = p => `<details class="more"><summary>Evidence</summary><p>${p.description && p.description !== p.summary ? esc(p.description) + ' ' : ''}<b>${esc(p.kind)}.</b> ${esc(p.evidence)}${p.formerly ? ` Formerly ${esc(p.formerly)}.` : ''}${p.lastPush ? ` Code updated ${p.lastPush}.` : ''}</p></details>`
const foot = p => `<div class="statusline"><span>${esc(p.kind)}</span><span>${esc(p.status === 'Page reachable' ? 'Browser' : p.status === 'Repository only' ? 'Code only' : 'External / not checked')}</span></div><div class="links">${links(p)}${more(p)}</div>`
const picture = (p, size, eager) => `<article class="card pic ${size}" ${attrs(p)}><a class="cover" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true"><img src="${esc(p.cover)}" alt="${esc(p.coverAlt)}" width="960" height="640" loading="${eager ? 'eager' : 'lazy'}"></a><div class="body"><h3>${ext(p.url, esc(p.title))}</h3><p>${esc(p.summary)}</p>${built(p)}${foot(p)}</div></article>`
const plain = p => `<article class="card plain" ${attrs(p)}><h3>${ext(p.url, esc(p.title))}</h3><p>${esc(p.summary)}</p>${built(p)}${foot(p)}</article>`
const row = p => `<li class="card row" ${attrs(p)}><h4>${ext(p.url, esc(p.title))}</h4><p>${esc(p.summary)}</p>${foot(p)}</li>`
// Antigravity apps open at the original; a separate reviewed edition keeps its own link.
const originals = Object.fromEntries((data.antigravityCollection || []).map(a => [a.key, a]))
const antigravity = p => { const a = originals[p.key] || {}, extra = (p.extraLinks || []).filter(e => e.url !== a.original); return picture({ ...p, url: a.original || p.url, extraLinks: a.reviewedPublicEdition ? [{ label: 'Reviewed edition', url: a.reviewedPublicEdition }, ...extra] : extra }, 'antigravity') }
const opens = p => p.status !== 'Repository only', CARDS = 6
// "shelf": true in the data keeps a project in its subject's fold, after the others there.
const subject = f => { const all = tier('selected').filter(p => p.family === f.id).sort((a, b) => !!a.shelf - !!b.shelf), cards = all.filter(p => opens(p) && !p.shelf).slice(0, CARDS); return { cards, rest: all.filter(p => !cards.includes(p)) } }
const fold = (label, list) => list.length ? `<details class="shelf"><summary>${label}</summary><ul>${list.map(row).join('')}</ul></details>` : ''
const family = f => { const { cards, rest } = subject(f); return `<section class="group family" id="${f.id}"><h2>${esc(f.name)}</h2><p class="intro">${esc(f.description)}</p><div class="grid">${cards.map(plain).join('')}</div>${fold(`${rest.length} more: smaller studies, notes and source code`, rest)}</section>` }
const atlasPage = b => p => `<li class="card row" id="page-${p.key}" data-family="${b.family}" data-status="Page reachable" data-kind="${esc(p.kind || 'Site notebook')}" data-search="${esc([p.title, p.summary,p.kind].join(' '))}"><h4><a href="${esc(p.url)}">${esc(p.title)}</a></h4><p>${esc(p.summary)}</p><span class="page-kind">${esc(p.kind || 'Site notebook')}</span></li>`
const atlasGroup = b => `<section class="bundle" id="group-${b.id}"><h3>${esc(b.title)}</h3><p>${esc(b.intro)}</p><ul>${b.pages.map(atlasPage(b)).join('')}</ul></section>`
const atlases = (data.atlases || []), pages = atlases.flatMap(b => b.pages).length, kinds = [...new Set([...P.map(p=>p.kind),...atlases.flatMap(b=>b.pages).map(p=>p.kind||'Site notebook')])].sort()
const shown = [...tier('flagship'), ...tier('spotlight'), ...data.families.flatMap(f => { const { cards, rest } = subject(f); return [...cards, ...rest] }), ...tier('antigravity'), ...tier('hackathon'), ...tier('game')]
if (shown.length !== N || new Set(shown).size !== N) throw new Error(`the page would show ${shown.length} of ${N} projects`)
const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': SITE + 'project-index.html#page', url: SITE + 'project-index.html', name: TITLE, description: DESC, isPartOf: { '@type': 'WebSite', '@id': SITE + '#website', url: SITE, name: 'Alex K. Chen' }, mainEntity: { '@type': 'ItemList', name: 'Public scientific projects and code', numberOfItems: N, itemListElement: shown.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'CreativeWork', name: p.title, url: p.url, description: p.description || p.summary } })) }, inLanguage: 'en' }

const css = `:root{color-scheme:light;--ink:#24312d;--muted:#546660;--paper:#f6f4ef;--card:#fffefb;--accent:#245b52;--edge:#d9dcd3;font-family:system-ui,-apple-system,sans-serif;color:var(--ink);background:var(--paper);line-height:1.5}
*{box-sizing:border-box}body{margin:0}a{color:var(--accent);text-underline-offset:.19em}a:hover{color:#90633d}:focus-visible{outline:3px solid #be8936;outline-offset:2px}[hidden]{display:none!important}
main{max-width:1160px;margin:auto;padding:clamp(1rem,3vw,2.2rem) clamp(1rem,4vw,2.5rem) 4rem}
.mast{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:.6rem 2rem;margin-bottom:1.3rem}.mast>div{max-width:60ch}.back{font-size:.88rem}h1{font-size:clamp(2.1rem,5.2vw,3.5rem);letter-spacing:-.05em;line-height:1;margin:.7rem 0 .6rem}.lede{margin:0;color:var(--muted);font-size:1.04rem}
.filters{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) auto;gap:.5rem;margin:0 0 .4rem}label span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}input,select,button{font:inherit;font-size:1rem;width:100%;min-width:0;min-height:44px;border:1px solid #aab6ac;border-radius:8px;background:var(--card);color:var(--ink);padding:.5rem .7rem}button{cursor:pointer;color:var(--accent);font-weight:600}#result{margin:.2rem 0 1rem;font-size:.86rem;color:var(--muted);min-height:1.3em}
.group{scroll-margin-top:1rem;margin-top:2.8rem}.group:first-of-type{margin-top:0}h2{font-size:clamp(1.45rem,2.6vw,1.95rem);line-height:1.15;letter-spacing:-.035em;margin:0 0 .25rem}.intro{margin:0 0 1rem;color:var(--muted)}
.flagships,.spotlights,.fours,.grid{display:grid;gap:1rem}.flagships,.fours{grid-template-columns:repeat(2,minmax(0,1fr))}.spotlights{grid-template-columns:repeat(3,minmax(0,1fr));margin-top:1rem}.grid{grid-template-columns:repeat(3,minmax(0,1fr))}.grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}.bundles{columns:2;column-gap:1rem;margin-top:1rem}.bundles:has(>:only-child){columns:1}.bundles .bundle{break-inside:avoid;margin-bottom:1rem}
.card{min-width:0;scroll-margin-top:1rem}.pic,.plain,.bundle{background:var(--card);border:1px solid var(--edge);border-radius:12px;min-width:0}.pic{overflow:hidden;display:flex;flex-direction:column}.cover{display:block;aspect-ratio:3/2;background:#0f1c24;overflow:hidden}.cover img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .4s}.pic:hover .cover img{transform:scale(1.025)}.body{padding:1rem 1.1rem 1.05rem;display:flex;flex-direction:column;flex:1}
h3{font-size:1.08rem;line-height:1.28;letter-spacing:-.015em;margin:0;overflow-wrap:anywhere}.flagship h3{font-size:1.5rem;letter-spacing:-.03em}.card h3 a,.card h4 a{text-decoration:none}.card h3 a:hover,.card h4 a:hover{text-decoration:underline}.card p{margin:.35rem 0 .6rem;font-size:.94rem}.flagship p{font-size:1.02rem}.plain{padding:.95rem 1.05rem;display:flex;flex-direction:column}
.links{margin-top:auto;display:flex;flex-wrap:wrap;gap:.2rem .95rem;font-size:.84rem;align-items:baseline}.links>a,.more summary{padding:.2rem 0}.more summary{cursor:pointer;color:var(--muted)}.more[open]{flex-basis:100%;order:9}.card .more p{font-size:.86rem;color:var(--muted);margin:.2rem 0 0}
.bundle{padding:1.05rem 1.15rem .4rem}.bundle>p{margin:.25rem 0 .5rem;color:var(--muted);font-size:.94rem}.bundle ul,.shelf ul{list-style:none;margin:0;padding:0}.row{border-top:1px solid var(--edge);padding:.65rem 0}h4{font-size:.98rem;line-height:1.35;margin:0}.row p{margin:.1rem 0 .15rem;font-size:.9rem}
.built{color:var(--accent);font-size:.86rem!important;margin:0 0 .5rem!important}.shelf{margin-top:.9rem}.shelf>summary{cursor:pointer;font-weight:600;color:var(--muted);padding:.5rem 0}.shelf ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 2rem}
.card:target{outline:3px solid #be8936;outline-offset:3px;border-radius:12px}.foot{margin-top:2rem;padding-top:1rem;border-top:1px solid var(--edge);font-size:.84rem;color:var(--muted)}.foot p{max-width:75ch;margin:.3rem 0}
@media(max-width:900px){.spotlights,.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.bundles{columns:1}}
@media(max-width:640px){.flagships,.fours,.spotlights,.grid,.grid.two,.shelf ul{grid-template-columns:minmax(0,1fr)}.filters{grid-template-columns:repeat(2,minmax(0,1fr))}.filters label:first-child{grid-column:1/-1}.filters button{grid-column:1/-1}.filters.quiet button{display:none}.flagship h3{font-size:1.3rem}.links>a,.more summary{padding:.45rem 0}}
 .section-jumps{display:flex;flex-wrap:wrap;gap:.4rem;margin:.6rem 0 1rem}.section-jumps a{font-size:.85rem;border:1px solid var(--edge);border-radius:9999px;padding:.4rem .7rem;text-decoration:none;background:var(--card)}.section-jumps a:hover{border-color:var(--accent)}.statusline{display:flex;gap:.4rem;flex-wrap:wrap;margin:.25rem 0 .65rem}.statusline span,.page-kind{font-size:.72rem;line-height:1.25;background:#edf2e9;color:#365f51;border:1px solid #d5dfd0;border-radius:4px;padding:.15rem .36rem}.statusline span:last-child{background:#f0eeea;color:#5a625b}.page-kind{display:inline-block;margin-bottom:.35rem}.filters .filter-note{display:none}@media(max-width:800px){.filters{grid-template-columns:repeat(2,minmax(0,1fr))}.filters label:first-child{grid-column:1/-1}.filters button{grid-column:1/-1}}
 .map-cta{display:inline-block;background:#e1ebdf;border:1px solid #c6d8c3;padding:.62rem .85rem;border-radius:9px;font-weight:750;text-decoration:none;color:#245b52;margin:.3rem 0}@media(prefers-reduced-motion:reduce){.cover img{transition:none}}`

const js = `(()=>{const form=document.querySelector('#filters'),q=document.querySelector('#search'),f=document.querySelector('#family'),a=document.querySelector('#availability'),k=document.querySelector('#kind'),status=document.querySelector('#result'),shelves=[...document.querySelectorAll('.shelf,.antigravity-fold')],cards=[...document.querySelectorAll('.card')],boxes=[...document.querySelectorAll('.bundle,.flagships,.spotlights,.fours,.group')];
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^\\p{L}\\p{N}]+/gu,' ').trim();
const text=new Map(cards.map(c=>[c,norm(c.dataset.search+' '+c.textContent+' '+(c.closest('.bundle')?.querySelector('h3').textContent||''))]));
function read(){const p=new URLSearchParams(location.search);q.value=p.get('q')||'';for(const [el,key] of [[f,'family'],[a,'availability'],[k,'kind']]){const v=p.get(key)||'';el.value=[...el.options].some(o=>o.value===v)?v:''}}
function save(){const p=new URLSearchParams();for(const [el,key] of [[q,'q'],[f,'family'],[a,'availability'],[k,'kind']])if(el.value.trim())p.set(key,el.value.trim());try{history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash)}catch{}}
function apply(sync=true){const terms=norm(q.value).split(' ').filter(Boolean),on=!!(terms.length||f.value||a.value||k.value);let n=0;for(const c of cards){const ok=terms.every(t=>text.get(c).includes(t))&&(!f.value||c.dataset.family===f.value)&&(!a.value||c.dataset.status===a.value)&&(!k.value||c.dataset.kind===k.value);c.hidden=!ok;if(ok)n++}for(const b of boxes)b.hidden=!b.querySelector('.card:not([hidden])');for(const d of shelves){const visible=!!d.querySelector('.card:not([hidden])');d.hidden=!visible;if(on&&visible)d.open=true}form.classList.toggle('quiet',!on);status.textContent=n?n+' of '+cards.length+' entries'+(on?' match.':' available to browse.'):'Nothing matches. Try a shorter word or clear a filter.';if(sync)save()}
function reveal(){let t;try{t=document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch{}if(!t)return;if(t.hidden||t.closest('[hidden]')){form.reset();apply()}const d=t.closest('details');if(d)d.open=true;t.scrollIntoView()}
form.addEventListener('input',()=>apply());form.addEventListener('submit',e=>{e.preventDefault();apply()});form.addEventListener('reset',()=>setTimeout(()=>apply(),0));addEventListener('hashchange',reveal);addEventListener('popstate',()=>{read();apply(false);reveal()});read();apply(false);reveal()})()`


const html = `<!doctype html>
<!-- Written by tools/project-index.mjs from project-index.json. Change the JSON and run it again; edits made here are lost. -->
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(TITLE)}</title><meta name="description" content="${esc(DESC)}"><link rel="icon" href="favicon.svg">
<style>
${css}
</style>
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(TITLE)}">
<meta property="og:description" content="${esc(DESC)}">
<meta property="og:url" content="${SITE}project-index.html">
<meta property="og:image" content="${SITE}img/project-index-preview.jpg">
<meta property="og:image:alt" content="Glowing protists drifting in ProtistAquarium">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(TITLE)}">
<meta name="twitter:description" content="${esc(DESC)}">
<meta name="twitter:image" content="${SITE}img/project-index-preview.jpg">
<link rel="canonical" href="${SITE}project-index.html">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body><main>
<header class="mast"><div><a class="back" href="./#machine">← Alex K. Chen / Machine room</a><h1>Scientific project index</h1><p class="lede">Ponds, cells, molecules and stars you can open, poke and turn over in your browser.</p></div><nav aria-label="Ways to explore"><a class="map-cta" href="guided-experiments.html">Try a guided experiment →</a><br><a href="research-workflows.html">Follow a question from start to finish →</a><br><a href="research-navigator.html">Search everything →</a><br><a href="./#library">Personal Library →</a></nav></header>
<form class="filters quiet" id="filters" role="search" autocomplete="off"><label><span>Find a project</span><input id="search" type="search" placeholder="Search ${N + pages} projects and pages, e.g. dopamine"></label><label><span>Subject</span><select id="family"><option value="">All subjects</option>${data.families.map(f => `<option value="${f.id}">${esc(f.name)}</option>`).join('')}</select></label><label><span>Where it opens</span><select id="availability"><option value="">Anywhere</option><option value="Page reachable">Opens in the browser</option><option value="Repository only">Code only</option><option value="External / not checked">On another site</option></select></label><label><span>Resource type</span><select id="kind"><option value="">All resource types</option>${kinds.map(k=>`<option value="${esc(k)}">${esc(k)}</option>`).join('')}</select></label><button type="reset">Clear</button></form>
<p id="result" role="status" aria-live="polite"></p><nav class="section-jumps" aria-label="Browse sections"><a href="#featured">Featured work</a><a href="#group-microplastics-evidence">Microplastics evidence</a><a href="#molecular">Molecules &amp; chemistry</a><a href="#neural">Brain &amp; cells</a><a href="#systems">Mathematics &amp; systems</a><a href="#atlases">Local atlases</a><a href="#antigravity">Antigravity experiments</a><a href="#hackathons">Hackathons</a><a href="#more">Games</a></nav><noscript><p>Search needs JavaScript. Every project is still listed below.</p></noscript>
<section class="group" id="featured"><h2>Selected flagship projects</h2><p class="intro">Flagships are selected using project history and editorial placement. The labels below describe what each project does and where it opens, not scientific validation.</p><div class="flagships">
${tier('flagship').map((p, i) => picture(p, 'flagship', i < 2)).join('\n')}
</div><div class="spotlights">
${tier('spotlight').map(p => picture(p, 'spotlight')).join('\n')}
</div></section>
${data.families.map(family).join('\n')}
<section class="group" id="atlases"><h2>Atlases and notebooks on this site</h2><p class="intro">${pages} illustrated pages to read and explore, grouped by what they look at.</p><div class="bundles">${atlases.map(atlasGroup).join('\n')}</div></section>
<section class="group" id="antigravity"><details class="antigravity-fold"><summary><strong>Antigravity experiments</strong> · four exploratory builds</summary><p class="intro">Aging, rejuvenation, noise and evolving patterns.</p><div class="fours">${tier('antigravity').map(antigravity).join('\n')}</div></details></section>
<section class="group" id="hackathons"><h2>Hackathon builds</h2><p class="intro">Prototypes made in a weekend, for brains and bodies.</p><div class="grid">${tier('hackathon').map(plain).join('')}</div></section>
<section class="group" id="more"><h2>Games and flights</h2><p class="intro">Playful experiments, still rough in places.</p>${fold(`Show ${tier('game').length} games`, tier('game'))}</section>
<footer class="foot"><p>Models are not measurements, and prototypes are not validated interventions. Each project’s Evidence line says what it rests on. No personal genome data appears here.</p><p><a href="guided-experiments.html">Research Fieldbook</a> · <a href="research-connections.html">See how the projects connect</a> · <a href="research-connections.html#research-notebooks">Notebooks</a> · <a href="research-evidence.html">Compare the evidence</a> · <a href="visualizations.html">Visualizations by other people</a> · <a href="project-index.json">This list as data</a> · <a href="./#machine">Machine room</a></p><details><summary>Exploratory AI-generated archive (not vetted)</summary><p><a href="scientific-reasoning-atlas.html">Scientific Reasoning Atlas</a> · entirely AI-generated; not reviewed by Alex K. Chen.</p></details></footer>
</main>
<script>
${js}
</script></body></html>
`
writeFileSync(at('project-index.html'), html)
console.log(`${N} projects: ${['flagship', 'spotlight', 'selected', 'antigravity', 'hackathon', 'game'].map(t => tier(t).length + ' ' + t).join(', ')}`)
