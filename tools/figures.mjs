// Puts the shared figures and the "where this page sits" map on the microplastics and mitochondria pages.
// Run: node tools/figures.mjs   Safe to run again: each block sits between markers and is replaced, never doubled.
import fs from 'node:fs';
const root = new URL('../', import.meta.url).pathname, P = f => root + f;
const read = f => fs.readFileSync(P(f), 'utf8');
const strip = (s, n) => s.replace(new RegExp(`\\n?<!--fig:${n}-->[\\s\\S]*?<!--/fig:${n}-->\\n?`, 'g'), '');
const block = (n, html) => `\n<!--fig:${n}-->${html}<!--/fig:${n}-->\n`;
// where: ['before'|'after', exact text that occurs in the page]
function put(s, n, [where, anchor], html, file) {
  s = strip(s, n); const i = s.indexOf(anchor); if (i < 0) { console.warn(`${file}: no place for ${n}`); return s; }
  const at = where === 'before' ? i : i + anchor.length; return s.slice(0, at) + block(n, html) + s.slice(at);
}

/* ---- microplastics ---- */
const ICON = {
  is: '<svg viewBox="0 0 190 70" aria-hidden="true"><path d="M22 44l9-18 17-6 14 9 4 17-12 13-20 1z" fill="#92c5f5" opacity=".85"/><path d="M76 40h12" stroke="#b6cacb" stroke-width="2"/><path d="M96 58h84M100 57l7-3 5-34 6 34 9 1 5-18 6 18 10-1 6-44 7 45 14 2" fill="none" stroke="#92c5f5" stroke-width="2.4" stroke-linejoin="round"/></svg>',
  where: '<svg viewBox="0 0 190 70" aria-hidden="true"><g fill="none" stroke="#a5d097" stroke-width="2.4"><circle cx="34" cy="16" r="9"/><path d="M34 25v24M18 36l16-7 16 7M24 66l10-17 10 17"/><path d="M82 58h28V34H82zM86 34v-9h20v9"/><path d="M130 58c16 0 34-2 50-9M138 57v-15M152 56V38M166 53V41"/></g><g fill="#a5d097"><circle cx="33" cy="14" r="2.4"/><circle cx="38" cy="40" r="2.4"/><circle cx="92" cy="46" r="2.4"/><circle cx="101" cy="51" r="2.4"/><circle cx="147" cy="63" r="2.4"/><circle cx="170" cy="60" r="2.4"/></g></svg>',
  does: '<svg viewBox="0 0 190 70" aria-hidden="true"><g fill="none" stroke="#ff9d7a" stroke-width="2"><path d="M14 40c20 0 40 0 58 0 12 0 12 16 24 16s12-16 24-16c20 0 40 0 58 0"/><path d="M14 52c18 0 36 0 52 0 14 0 14 14 30 14s16-14 30-14c18 0 36 0 52 0"/></g><circle cx="96" cy="34" r="15" fill="#ff9d7a"/></svg>',
  trust: '<svg viewBox="0 0 190 70" aria-hidden="true"><path d="M8 56h40V34H8zM142 56h40V34h-40z" fill="#ffd08e"/><path d="M52 34h14v5H52zM70 34h14v5H70zM124 34h14v5h-14z" fill="#8fe6c9"/><path d="M88 34h14v5H88zM106 34h14v5h-14z" fill="none" stroke="#ff9d7a" stroke-dasharray="3 3"/></svg>'
};
const MNP = [
  { k: 'is', c: '#92c5f5', q: 'Is it really plastic?', pages: [['mnp-research-gallery', 'Five studies worth understanding', 'Published images, controls and numbers'], ['mnp-nanoscale', 'Nanoscale microscopy', 'What AFM, SEM and cryo-EM can resolve'], ['mnp-validation-lab', 'Validation laboratory', 'Move a threshold and watch the answer change'], ['mnp-incidental-microscopy', 'Unexpected finds', 'What microscopes saw before anyone was looking'], ['mnp-evidence-method', 'Methods', '39 records']] },
  { k: 'where', c: '#a5d097', q: 'How much, and where?', pages: [['mnp-food-packaging', 'Food by food', '58 foods, 11 kinds of packaging'], ['mnp-composite', 'Food, sea and place', 'Matched products and Mediterranean sites'], ['mnp-exposure-lab', 'Exposure lab', 'Produce, mulch and wastewater'], ['mnp-seafood', 'Seafood and filter feeders', 'Does it build up the food web?'], ['mnp-geography', 'Coasts, rivers and inland', '21 Charles River stations and more'], ['mnp-evidence-human', 'Human tissue', '66 records'], ['mnp-evidence-animal', 'Animals', '54 records'], ['mnp-evidence-soil', 'Soil and mulch', '82 records'], ['mnp-evidence-exposure', 'Food and water', '24 records'], ['mnp-evidence-composite', 'Food, sea, place', '69 records']] },
  { k: 'does', c: '#ff9d7a', q: 'What could it do?', pages: [['mnp-first-principles', 'From first principles', 'Four models of stock, dose and clearance'], ['mnp-weathering-charge', 'Weathering and water filters', 'How old plastic changes its surface'], ['mnp-particle-comparators', 'Natural particles', 'Cotton, wood and soot as the fair comparison'], ['mnp-air-cognition', 'Air pollution and thinking', 'The better-studied neighbour']] },
  { k: 'trust', c: '#ffd08e', q: 'Can I trust the number?', pages: [['mnp-workbench', 'Compare any two records', 'Units, method, size and polymers side by side'], ['mnp-quality', 'Evidence quality', 'Seven questions to ask of a measurement'], ['mnp-lane-audit', '133 scorecards', 'An independent audit, cell by cell']] }
];
const rec = p => /^mnp-evidence-/.test(p[0]);
const map = (here, icons) => `<div class="mv-map">${MNP.map(g => `<div class="mv-q" style="--q:${g.c}">${icons ? ICON[g.k] : ''}<h3>${g.q}</h3><ul>${g.pages.filter(p => !rec(p)).map(([f, t, d]) => `<li><a href="${f}.html"${f === here ? ' aria-current="page"' : ''}>${t}<span>${d}</span></a></li>`).join('')}</ul>${g.pages.some(rec) ? `<p class="mv-recs">Records ${g.pages.filter(rec).map(([f, t, d]) => `<a href="${f}.html"${f === here ? ' aria-current="page"' : ''}>${t} <b>${parseInt(d)}</b></a>`).join('')}</p>` : ''}</div>`).join('')}</div><p class="mv-aside"><b>Across all four:</b> <a href="mnp-atlas.html">the atlas</a> and <a href="mnp-evidence-index.html">every record by year</a>. <b>Conversations, kept apart from the evidence:</b> <a href="mnp-gemini-brain-dialogue.html">a checked Gemini dialogue on brain plastics</a> and <a href="mnp-forum-archive.html">the forum reading trail</a>.</p>`;
const fig = (viz, eye, h, p, fallback = '', attrs = '') => `<section class="mv" data-viz="${viz}"${attrs}><p class="mv-eye">${eye}</p><h2>${h}</h2><p>${p}</p><div data-slot>${fallback}</div></section>`;
const recs = (k, what) => fig('records', 'The numbers in this list', 'Every measurement, on its own unit’s ruler', `Pick a unit. A row never shares a ruler with a row measured in something else. Press one to jump to its record.<span class="mv-key" style="display:flex"><span><i style="--c:#8fe6c9"></i>Measured</span><span><i class="hollow" style="--c:#c3b3f5"></i>Experiment with a set dose</span><span><i class="dash" style="--c:#ffd08e"></i>Reported as suspected plastic, or by dye</span><span>Bar: the interval the paper printed</span></span>`, `<p>${what}</p>`, ` data-src="mnp-${k}-data.json"`).replace('</section>', '<p>Sorted by size so it can be read, not to rank places or tissues. Different labs, size limits and recoveries still sit side by side here.</p></section>');
const FIG = {
  'mnp-evidence-index': [['years', ['before', '<section><h2>Browse all original evidence records'], fig('years', 'All 334 records', 'When the evidence arrived', 'One square is one record. Filled squares carry a number; hollow ones are a detection, a method or a result with no number extracted. Several squares can come from one paper.', '<p>The six lists below hold every record.</p>')]],
  'mnp-lane-audit': [['lane', ['before', '<section id="flagships">'], fig('lane', 'All 133 datasets × 14 criteria', 'The whole field in one picture', 'Each column is one dataset and each row one criterion. Green scored 2, yellow 1 and red 0. The number beside each row counts its zeros, so the rows at the bottom are what the field most often leaves out.')]],
  'mnp-food-packaging': [['foods', ['before', '<section id="foods">'], fig('foods', '58 foods', 'What has been measured, and what hasn’t', 'Color shows whether anyone has looked, not how much plastic they found. Press a food to open its entry.')]],
  'mnp-forum-archive': [['trail', ['after', '</header><main>'], fig('trail', 'Four years of reading', 'When each post was written', 'A picture of attention, not of evidence. Colors follow the archive’s own topic labels.')]],
  'mnp-incidental-microscopy': [['found', ['after', '</header>'], fig('found', '17 finds, 1972 to now', 'What each one turned out to be', 'Someone saw a shape. The color says what later chemistry, or a control, made of it. Press a row to read the case.')]]
};
for (const [k, w] of [['human', 'Human tissue'], ['animal', 'Animal and experimental'], ['soil', 'Soil and mulch'], ['method', 'Method'], ['exposure', 'Food and water'], ['composite', 'Food, sea and place']]) FIG[`mnp-evidence-${k}`] = [['records', ['after', '</header><main>'], recs(k, `${w} records are listed below with their units.`)]];
const BRAINS = `<section class="mv mv-brains" id="two-brains" data-viz="brains"><p class="mv-eye">Try this first</p><h2>Two labs weighed the plastic in human brains</h2><p>Six published results, all in micrograms of polymer per gram of tissue. Pick two dots, then see how many conditions match before you divide one by the other.</p><div data-slot><p>Nihart and colleagues report a median of 4,917 µg/g in frontal cortex (2024 samples). Xu and colleagues report a mean of 105.7 µg/g in superior temporal gyrus. The region, the tissue treatment, the statistic and the number of polymers all differ.</p></div></section>`;
// The older link rows leave the atlas header and fold under the question map; no link is dropped.
function foldGuide(s) {
  const a = s.indexOf('<div class="mnp-guide-actions">'), end = s.indexOf('</header>'); if (a < 0 || a > end) return s;
  const b = s.indexOf('<p class="note">Selected, growing literature inventory'); if (b < a || b > end) return s;
  const guide = s.slice(a, b); s = s.slice(0, a) + s.slice(b);
  const old = s.match(/<section class="panel" id="guided">[\s\S]*?<\/details><\/section>(?=<section id="food-packaging")/); if (old) s = s.replace(old[0], '');
  const at = s.indexOf('<section id="food-packaging"'); if (at < 0) return s;
  return s.slice(0, at) + '<section class="panel" id="guided"><details><summary style="cursor:pointer;color:#a3eadc;font-weight:650">Guided path and the full list of tools</summary>' + guide + '</details></section>' + s.slice(at);
}
for (const f of fs.readdirSync(root).filter(f => /^mnp-.*\.html$/.test(f)).sort()) {
  const k = f.replace('.html', ''); let s = read(f); const was = s;
  s = put(s, 'mv-head', ['before', '</head>'], '<link rel="stylesheet" href="mnp-visuals.css"><script defer src="mnp-visuals.js"></script>', f);
  for (const [n, at, html] of FIG[k] || []) s = put(s, n, at, html, f);
  if (k === 'mnp-atlas') { s = put(s, 'brains', ['before', '<div class="hero-grid">'], BRAINS, f); s = foldGuide(s); s = put(s, 'tight', ['before', '</head>'], '<style>header h1{font-size:clamp(2.1rem,4.6vw,3.6rem);line-height:1.02;margin:6px 0 10px}header{padding-top:16px}.mv{margin:14px 0}</style>', f); }
  if (k === 'mnp-atlas') s = put(s, 'map', ['after', '<main id="main">'], `<section class="mv" id="questions"><p class="mv-eye">Start here</p><h2>Four questions, and the pages that answer them</h2>${map(k, true)}</section>`, f);
  else s = put(s, 'map', ['before', '</main>'], `<section class="mv" id="more-microplastics" style="margin-top:44px"><p class="mv-eye">The rest of the atlas</p><h2>Four questions, and where this page sits</h2>${map(k, false)}</section>`, f);
  if (s !== was) { fs.writeFileSync(P(f), s); console.log('wrote', f); }
}
const listed = new Set(MNP.flatMap(g => g.pages.map(p => p[0])).concat('mnp-atlas', 'mnp-evidence-index', 'mnp-gemini-brain-dialogue', 'mnp-forum-archive'));
for (const f of fs.readdirSync(root).filter(f => /^mnp-.*\.html$/.test(f))) if (!listed.has(f.replace('.html', ''))) console.warn('Not on the map yet:', f);
