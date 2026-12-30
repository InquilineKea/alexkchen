/* Figures for the microplastics pages, drawn from the same JSON files and tables the pages already carry.
   Add <section class="mv" data-viz="name"> to a page; each figure leaves the text inside it alone if data cannot load. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sig = (n, d = 3) => n === 0 ? '0' : Math.abs(n) >= 1e7 || Math.abs(n) < 1e-3 ? n.toExponential(1) : new Intl.NumberFormat('en', { maximumSignificantDigits: d }).format(n);
const num = x => typeof x === 'number' && Number.isFinite(x);
const load = f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.json(); });
const FILES = [['Human tissue', 'human', '#92c5f5'], ['Animals and experiments', 'animal', '#e3b579'], ['Soil and mulch', 'soil', '#a5d097'], ['Methods', 'method', '#c3b3f5'], ['Food and water', 'exposure', '#ff9d7a'], ['Food, sea and place', 'composite', '#66d5ea']];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const short = n => n !== 0 && Math.abs(n) < 1e-3 ? n.toExponential(0) : new Intl.NumberFormat('en', { notation: Math.abs(n) >= 1e4 ? 'compact' : 'standard', maximumSignificantDigits: 3 }).format(n);
const first = s => String(s).split(/ — | · |: /)[0];

/* ---------- 1. two brain numbers ---------- */
const BRAINS = [
  { id: 'nihart-brain-earlier', short: 'Nihart, 1997–2013', region: null, handling: 'Formalin-preserved' },
  { id: 'nihart-brain-2016', short: 'Nihart, 2016', region: 'Frontal cortex', handling: 'Formalin-preserved' },
  { id: 'nihart-brain-2024', short: 'Nihart, 2024', region: 'Frontal cortex', handling: 'Formalin-preserved' },
  { id: 'nihart-brain-dementia', short: 'Nihart, dementia', region: null, handling: 'Formalin-preserved' },
  { id: 'xu-brain-2026', short: 'Xu, 2026', region: 'Superior temporal gyrus', handling: 'Fresh' },
  { id: 'li-2026-peri-glioma-brain-mass', short: 'Li, 2026, beside a tumour', region: 'Tissue around a glioma', handling: null }
];
const PAIRS = [['Two labs', 2, 4], ['Same lab, eight years', 1, 2], ['With and without dementia', 2, 3], ['Two low results', 4, 5]];
async function brains(root) {
  const all = await load('mnp-human-data.json'), R = BRAINS.map(b => ({ ...b, r: all.find(x => x.id === b.id) })).filter(b => b.r && num(b.r.value));
  if (R.length < 6) return;
  const box = root.querySelector('[data-slot]'); let A = 2, B = 4, next = 'a';
  box.innerHTML = '<div class="mv-chips" role="group" aria-label="Pairs to try"></div><div class="mv-plot"></div><div class="mv-big" role="status"></div><div class="mv-bridge"></div><p class="mv-say"></p>';
  const chips = box.querySelector('.mv-chips'), plot = box.querySelector('.mv-plot'), big = box.querySelector('.mv-big'), bridge = box.querySelector('.mv-bridge'), say = box.querySelector('.mv-say');
  PAIRS.forEach(([t, a, b]) => { const c = el('button', 'mv-chip', esc(t)); c.type = 'button'; c.onclick = () => { A = a; B = b; next = 'a'; draw(); }; chips.append(c); });
  const lo = Math.log10(15), hi = Math.log10(50000);
  function draw() {
    const narrow = box.clientWidth < 560, W = narrow ? 380 : 900, rowH = narrow ? 42 : 34, L = narrow ? 14 : 210, Rr = 16, top = 26, H = top + R.length * rowH + 8;
    const X = v => L + (Math.log10(v) - lo) / (hi - lo) * (W - L - Rr);
    let s = '';
    for (const t of [100, 1000, 10000]) s += `<line x1="${X(t)}" y1="${top - 6}" x2="${X(t)}" y2="${H - 4}" stroke="#33535c"/><text x="${X(t)}" y="13" fill="#b6cacb" font-size="12" text-anchor="middle">${sig(t)}${t === 100 ? ' µg/g' : ''}</text>`;
    R.forEach((b, i) => {
      const y = top + i * rowH + rowH / 2 + (narrow ? 8 : 0), r = b.r, on = i === A || i === B, col = i === A ? '#92c5f5' : i === B ? '#ffd08e' : '#6f9a9b';
      s += `<g class="mv-dot" data-i="${i}" tabindex="0" role="button" aria-pressed="${on}" aria-label="${esc(b.short)}: ${sig(r.value, 5)} micrograms per gram, ${esc(r.stat)}">`;
      s += `<rect x="0" y="${y - rowH / 2 - (narrow ? 8 : 0)}" width="${W}" height="${rowH}" rx="6" fill="${on ? '#ffffff0f' : 'transparent'}"/>`;
      s += narrow ? `<text x="${L}" y="${y - 12}" fill="${on ? '#fff' : '#b6cacb'}" font-size="12.5" font-weight="${on ? 700 : 400}">${esc(b.short)}</text>` : `<text x="${L - 14}" y="${y + 5}" fill="${on ? '#fff' : '#b6cacb'}" font-size="14" text-anchor="end" font-weight="${on ? 700 : 400}">${esc(b.short)}</text>`;
      if (num(r.low) && num(r.high)) s += `<line x1="${X(r.low)}" x2="${X(r.high)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="5" stroke-linecap="round" opacity=".45"/>`;
      s += `<circle cx="${X(r.value)}" cy="${y}" r="${on ? 9 : 6}" fill="${col}"/>`;
      const right = X(r.high ?? r.value) > W - 110; s += `<text x="${right ? X(r.low ?? r.value) - 14 : X(r.high ?? r.value) + 14}" y="${y + 5}" text-anchor="${right ? 'end' : 'start'}" fill="${on ? '#fff' : '#b6cacb'}" font-size="13">${sig(r.value, 5)}</text></g>`;
    });
    plot.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Six reported polymer masses in human brain tissue on a logarithmic scale">${s}</svg>`;
    plot.querySelectorAll('.mv-dot').forEach(g => { const pick = () => { const i = +g.dataset.i; if (i === A || i === B) return; if (next === 'a') { A = i; next = 'b'; } else { B = i; next = 'a'; } draw(); plot.querySelector(`[data-i="${i}"]`).focus(); }; g.onclick = pick; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }; });
    const a = R[A], b = R[B], ra = a.r, rb = b.r, x = Math.max(ra.value, rb.value) / Math.min(ra.value, rb.value);
    const fields = [['Same paper', first(ra.study), first(rb.study), ra.url, rb.url], ['Mass assay', 'Py-GC/MS', 'Py-GC/MS'], ['Brain region', a.region, b.region], ['Tissue', a.handling, b.handling], ['Statistic', ra.stat, rb.stat], ['Polymers added up', ra.polymers.length + ' types', rb.polymers.length + ' types', [...ra.polymers].sort().join(), [...rb.polymers].sort().join()], ['Place', ra.geography, rb.geography], ['Samples', String(ra.n), String(rb.n), 1, 1]];
    let same = 0, miss = 0; const judged = fields.length - 1;
    let h = `<div class="a hd">${esc(a.short)}</div><div class="p"></div><div class="b hd">${esc(b.short)}</div>`;
    fields.forEach(([k, u, v, ku = u, kv = v]) => { const m = !u || !v, eq = !m && ku === kv; let c = m ? 'miss' : eq ? 'same' : 'diff'; if (k === 'Samples') { h += `<div class="a">${esc(u)}</div><div class="p" style="color:#b6cacb">${k}</div><div class="b">${esc(v)}</div>`; return; } if (eq) same++; if (m) miss++; h += `<div class="a">${esc(u || 'not extracted')}</div><div class="p ${c}" title="${eq ? 'Matches' : m ? 'Unknown' : 'Differs'}">${k}</div><div class="b">${esc(v || 'not extracted')}</div>`; });
    bridge.innerHTML = h;
    const lab = ra.url === rb.url; big.className = 'mv-big' + (same === judged ? ' ok' : '');
    big.innerHTML = `<b>${sig(x, x < 10 ? 2 : 2)}×</b><span>apart as printed, with ${same} of ${judged} conditions matching${miss ? ` and ${miss} unknown` : ''}.</span>`;
    say.innerHTML = lab ? (A === 3 || B === 3 ? 'One lab, one method, different people. The dementia samples may differ in shrinkage, barrier leakage or clearance, so this gap says nothing yet about cause.' : 'One lab and one method, but different people whose tissue was stored for different lengths of time. It is a contrast between groups, not a rise measured in anyone.') : same < judged ? 'The coral planks are missing, so the ratio cannot be carried across. A different region, tissue treatment, statistic or polymer list could each move the number, and how much brain lipid reads as polyethylene in this assay is still argued over.' : '';
    say.innerHTML += ` <a href="microplastics-workbench.html?a=${encodeURIComponent(ra.id)}&amp;b=${encodeURIComponent(rb.id)}#compare">Open this pair in the workbench</a>`;
    chips.querySelectorAll('button').forEach((c, i) => c.setAttribute('aria-pressed', String((PAIRS[i][1] === A && PAIRS[i][2] === B) || (PAIRS[i][1] === B && PAIRS[i][2] === A))));
  }
  draw(); let w = box.clientWidth; addEventListener('resize', () => { if (box.clientWidth !== w) { w = box.clientWidth; draw(); } });
}

/* ---------- 2. records on their own unit's axis ---------- */
async function records(root) {
  const rows = (await load(root.dataset.src)).filter(r => num(r.value) || num(r.low) || num(r.high)), box = root.querySelector('[data-slot]');
  const g = new Map(); rows.forEach(r => { if (!g.has(r.unit)) g.set(r.unit, []); g.get(r.unit).push(r); });
  const units = [...g].sort((a, b) => b[1].length - a[1].length); let cur = 0, open = false; if (!units.length) return;
  box.innerHTML = '<div class="mv-chips" role="group" aria-label="Unit"></div><div class="mv-body"></div>'; const chips = box.firstChild, body = box.lastChild;
  const SHOW = 7; units.forEach(([u, rs], i) => { const c = el('button', 'mv-chip', `${esc(u)} <b>${rs.length}</b>`); c.type = 'button'; if (i >= SHOW) c.hidden = true; c.onclick = () => { cur = i; open = false; draw(); }; chips.append(c); });
  if (units.length > SHOW) { const m = el('button', 'mv-chip', `${units.length - SHOW} more units`); m.type = 'button'; m.onclick = () => { [...chips.children].forEach(c => c.hidden = false); m.remove(); }; chips.append(m); }
  function draw() {
    const [u, rs] = units[cur], vals = rs.flatMap(r => [r.value, r.low, r.high]).filter(num), pos = vals.filter(v => v > 0), mx = Math.max(...vals), mn = pos.length ? Math.min(...pos) : 1, log = pos.length && mx / mn > 30;
    const lo = log ? Math.floor(Math.log10(mn)) : Math.min(0, ...vals), hi = log ? Math.max(lo + 1, Math.ceil(Math.log10(mx))) : (() => { const p = 10 ** Math.floor(Math.log10(mx || 1)); return Math.ceil(mx / p) * p; })();
    const X = v => log ? v <= 0 ? 0 : 100 * (Math.log10(v) - lo) / (hi - lo) : 100 * (v - lo) / ((hi - lo) || 1), step = log ? Math.max(1, Math.ceil((hi - lo) / (box.clientWidth < 600 ? 2.5 : 5))) : 0;
    const ticks = log ? Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => 10 ** (lo + i * step)) : [0, .5, 1].map(f => lo + f * (hi - lo));
    const sorted = [...rs].sort((a, b) => (b.value ?? b.high ?? b.low) - (a.value ?? a.high ?? a.low)), LIM = 14, list = open ? sorted : sorted.slice(0, LIM);
    body.innerHTML = `<div class="mv-axis"><div>${log ? 'Each gridline is ' + (step > 1 ? '10<sup>' + step + '</sup>' : 'ten') + ' times the last' : 'Even scale'}</div><div class="t">${ticks.map(t => `<span style="left:${X(t)}%">${short(t)}</span>`).join('')}</div><div></div></div><div class="mv-rows">` + list.map(r => {
      const doubt = /suspect|fluoresc|visual|plastic-like/i.test(r.unit + ' ' + (r.measurement || '')), exp = r.kind === 'experimental', c = doubt ? '#ffd08e' : exp ? '#c3b3f5' : '#8fe6c9';
      const bar = num(r.low) && num(r.high) ? `<i style="left:${X(r.low)}%;width:${Math.max(.6, X(r.high) - X(r.low))}%"></i>` : '';
      return `<a class="mv-row" href="#${encodeURIComponent(r.id)}" title="${esc(r.measurement)}"><span class="l">${esc(r.matrix)}<small class="cut">${esc(first(r.study))}, ${esc(r.year)}${r.measurement ? ' · ' + esc(r.measurement) : ''}</small></span><span class="mv-track" style="--dec:${log ? 100 * step / (hi - lo) : 50}%">${bar}${num(r.value) ? `<b class="${doubt ? 'dash' : exp ? 'hollow' : ''}" style="--c:${c};left:${X(r.value)}%"></b>` : ''}</span><span class="v">${num(r.value) ? sig(r.value, 5) : (num(r.low) ? sig(r.low) : '…') + '–' + (num(r.high) ? sig(r.high) : '…')}</span></a>`; }).join('') + '</div>';
    if (sorted.length > LIM) { const m = el('button', 'mv-chip', open ? 'Show fewer' : `Show all ${sorted.length}`); m.type = 'button'; m.onclick = () => { open = !open; draw(); }; body.append(m); }
    chips.querySelectorAll('button').forEach((c, i) => { if (i < units.length) c.setAttribute('aria-pressed', String(i === cur)); });
  }
  draw(); const n = root.querySelector('[data-count]'); if (n) n.textContent = rows.length;
}

/* ---------- 3. every record by year ---------- */
async function years(root) {
  const box = root.querySelector('[data-slot]'), sets = await Promise.all(FILES.map(f => load(`mnp-${f[1]}-data.json`)));
  const all = sets.flatMap((s, k) => s.map(r => ({ r, k }))), ys = [...new Set(all.map(a => +String(a.r.year).slice(0, 4)))].filter(Boolean).sort(), y0 = ys[0], y1 = ys.at(-1);
  box.innerHTML = '<div class="mv-chips" role="group" aria-label="Kind of record"></div><div class="mv-plot"></div><div class="mv-tip" role="status"><small>Point at or tap a square to see the record. Press it to open the record.</small></div>';
  const [chips, plot, tip] = box.children; let only = -1;
  FILES.forEach((f, k) => { const c = el('button', 'mv-chip', `<span style="color:${f[2]}">■</span> ${f[0]} <b>${sets[k].length}</b>`); c.type = 'button'; c.onclick = () => { only = only === k ? -1 : k; draw(); }; chips.append(c); });
  function draw() {
    const narrow = box.clientWidth < 600, n = y1 - y0 + 1, per = narrow ? 2 : 4, S = narrow ? 11 : 12, colW = per * S + (narrow ? 6 : 14), W = n * colW + 8, byY = {};
    all.forEach(a => { const y = +String(a.r.year).slice(0, 4); (byY[y] ||= []).push(a); }); const maxR = Math.max(...Object.values(byY).map(v => Math.ceil(v.length / per))), H = maxR * S + 40; let s = '';
    for (let y = y0; y <= y1; y++) { const c = byY[y] || [], x0 = 4 + (y - y0) * colW; c.sort((a, b) => a.k - b.k).forEach((a, i) => { const x = x0 + (i % per) * S, yy = H - 32 - (Math.floor(i / per) + 1) * S, f = FILES[a.k], on = only < 0 || only === a.k, v = num(a.r.value) || num(a.r.low); s += `<a href="mnp-evidence-${f[1]}.html#${encodeURIComponent(a.r.id)}" data-i="${all.indexOf(a)}" tabindex="-1"><rect x="${x + 1}" y="${yy + 1}" width="${S - 2.5}" height="${S - 2.5}" rx="2" fill="${v ? f[2] : '#0a222c'}" stroke="${f[2]}" stroke-width="1.3" opacity="${on ? 1 : .13}"/></a>`; }); s += `<text x="${x0 + per * S / 2}" y="${H - 16}" text-anchor="middle" font-size="${narrow ? 9 : 12}" fill="#b6cacb">${narrow ? "'" + String(y).slice(2) : y}</text><text x="${x0 + per * S / 2}" y="${H - 3}" text-anchor="middle" font-size="${narrow ? 8.5 : 11}" fill="#ffd08e">${c.length || ''}</text>`; }
    plot.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Number of evidence records by publication year, from ${y0} to ${y1}">${s}</svg>`;
    chips.querySelectorAll('button').forEach((c, k) => c.setAttribute('aria-pressed', String(only === k)));
  }
  const show = e => { const a = e.target.closest('a[data-i]'); if (!a) return; const { r, k } = all[+a.dataset.i]; tip.innerHTML = `<b>${esc(r.matrix)}</b> · ${esc(r.measurement || 'No number extracted')}<small>${esc(r.study)}, ${esc(r.year)} · ${FILES[k][0]} · <a href="${a.getAttribute('href')}">open the record</a></small>`; };
  plot.addEventListener('pointerover', show); let touched = null; plot.addEventListener('click', e => { const a = e.target.closest('a[data-i]'); if (a && matchMedia('(hover:none)').matches && touched !== a.dataset.i) { e.preventDefault(); touched = a.dataset.i; show(e); } });
  draw(); let w = box.clientWidth; addEventListener('resize', () => { if (box.clientWidth !== w) { w = box.clientWidth; draw(); } });
}

/* ---------- 4. all scorecards at once ---------- */
function lane(root) {
  const box = root.querySelector('[data-slot]'), rows = [...document.querySelectorAll('#registrybody tr')].map(tr => ({ tr, name: tr.querySelector('td a')?.textContent || tr.dataset.id, tas: +tr.dataset.tas, z: +tr.dataset.z, s: [...tr.querySelectorAll('.score')].map(x => +x.textContent) })).filter(r => r.s.length === 14).sort((a, b) => b.tas - a.tas || a.z - b.z);
  if (!rows.length) return; const names = [...rows[0].tr.querySelectorAll('.score')].map(x => x.title.replace(/: \d$/, '')), COL = ['#c4593f', '#e8c36a', '#7fe0bd'];
  const order = names.map((n, i) => [n, i, rows.filter(r => r.s[i] === 0).length]).sort((a, b) => a[2] - b[2]);
  box.innerHTML = '<div class="mv-heat"></div><div class="mv-tip" role="status"><small>Move across a row to read one study. Studies run from the highest total on the left to the lowest on the right.</small></div>'; const [heat, tip] = box.children, cvs = [];
  order.forEach(([n, i, z]) => { heat.append(el('div', 'n', `${esc(n)} <b>${z}</b>`)); const c = document.createElement('canvas'); c.width = rows.length * 6; c.height = 22; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${n}: ${z} of ${rows.length} datasets score zero`); const x = c.getContext('2d'); rows.forEach((r, j) => { x.fillStyle = COL[r.s[i]]; x.fillRect(j * 6, 0, 5.2, 22); }); heat.append(c); cvs.push([c, i, n]); });
  const at = (e, c) => { const b = c.getBoundingClientRect(); return rows[Math.min(rows.length - 1, Math.max(0, Math.floor((e.clientX - b.left) / b.width * rows.length)))]; };
  cvs.forEach(([c, i, n]) => { c.addEventListener('pointermove', e => { const r = at(e, c); tip.innerHTML = `<b>${esc(r.name)}</b> · total ${r.tas} of 28 · ${r.z} zero${r.z === 1 ? '' : 's'}<small>${esc(n)}: ${r.s[i]} of 2. Press to open the scorecard.</small>`; }); c.addEventListener('click', e => { const r = at(e, c), q = document.getElementById('query'); r.tr.hidden = false; if (q) { q.value = r.tr.dataset.id; q.dispatchEvent(new Event('input')); } document.getElementById('registry').scrollIntoView(); }); });
}

/* ---------- 5. foods by what has been measured ---------- */
function foods(root) {
  const box = root.querySelector('[data-slot]'), C = { direct: '#8fe6c9', adjacent: '#ffd08e', gap: '#5b757a' }, g = new Map(); let n = { direct: 0, adjacent: 0, gap: 0 };
  document.querySelectorAll('#food-results article.food').forEach(a => { const k = a.dataset.group; if (!g.has(k)) g.set(k, []); g.get(k).push(a); n[a.dataset.status]++; });
  box.innerHTML = `<div class="mv-key"><span><i class="sq" style="--c:${C.direct}"></i>Measured in this food (${n.direct})</span><span><i class="sq" style="--c:${C.adjacent}"></i>Only a related experiment (${n.adjacent})</span><span><i class="sq dash" style="--c:${C.gap}"></i>No study of this food found yet (${n.gap})</span></div><div class="mv-tiles"></div>`;
  const t = box.lastChild; g.forEach((as, k) => { const d = el('div', '', `<div class="g">${esc(k)}</div><div class="s">${as.map(a => `<a href="#${a.id}" class="${a.dataset.status === 'gap' ? 'gap' : ''}" style="--c:${C[a.dataset.status]}">${esc(a.querySelector('h3').textContent.replace(/ \(.*/, '').split(':')[0])}</a>`).join('')}</div>`); t.append(d); });
  t.addEventListener('click', e => { if (e.target.closest('a')) document.getElementById('food-reset')?.click(); });
}

/* ---------- 6. when the posts were written ---------- */
async function trail(root) {
  const d = await load('mnp-forum-archive.json'), box = root.querySelector('[data-slot]'), cats = [...new Set(d.records.map(r => r.category))].sort((a, b) => (a === 'Peripheral mention') - (b === 'Peripheral mention')), P = ['#ff9d7a', '#92c5f5', '#c3b3f5', '#8fe6c9', '#ffd08e', '#66d5ea', '#a5d097', '#5b757a'], col = Object.fromEntries(cats.map((c, i) => [c, c === 'Peripheral mention' ? '#5b757a' : P[i % 7]]));
  const T = r => { const [y, m, dd] = r.date.split('-').map(Number); return y + (m - 1) / 12 + (dd - 1) / 365; }, t0 = 2022.7, t1 = 2027.05; box.innerHTML = '<div class="mv-key">' + cats.map(c => `<span><i style="--c:${col[c]}"></i>${esc(c)} ${d.records.filter(r => r.category === c).length}</span>`).join('') + '</div><div class="mv-plot"></div><div class="mv-tip" role="status"><small>Each dot is one post. Point at one to read its thread.</small></div>'; const plot = box.children[1], tip = box.children[2];
  function draw() { const nar = box.clientWidth < 600, W = nar ? 380 : 940, r = nar ? 4.6 : 6, stack = {}; let top = 0; const pts = [...d.records].sort((a, b) => (a.category === 'Peripheral mention') - (b.category === 'Peripheral mention')).map(q => { const b = Math.round((T(q) - t0) / (t1 - t0) * (W - 20) / (2 * r + 1.4)); stack[b] = (stack[b] || 0) + 1; top = Math.max(top, stack[b]); return { q, x: 10 + b * (2 * r + 1.4), k: stack[b] }; }), H = top * (2 * r + 1.4) + 34; let s = `<line x1="0" x2="${W}" y1="${H - 24}" y2="${H - 24}" stroke="#55777d"/>`; for (let y = 2023; y < 2027; y++) { const x = 10 + (y - t0) / (t1 - t0) * (W - 20); s += `<line x1="${x}" x2="${x}" y1="0" y2="${H - 18}" stroke="#33535c"/><text x="${x + 4}" y="${H - 6}" font-size="12" fill="#b6cacb">${y}</text>`; } pts.forEach(p => { s += `<a href="${esc(p.q.url)}" data-i="${d.records.indexOf(p.q)}"><circle cx="${p.x}" cy="${H - 26 - (p.k - .5) * (2 * r + 1.4)}" r="${r}" fill="${col[p.q.category]}"/></a>`; }); plot.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${d.records.length} forum posts by date">${s}</svg>`; }
  plot.addEventListener('pointerover', e => { const a = e.target.closest('a[data-i]'); if (!a) return; const r = d.records[+a.dataset.i]; tip.innerHTML = `<b>${esc(r.topic)}</b><small>${esc(r.date)} · ${esc(r.category)}</small>`; }); draw(); let w = box.clientWidth; addEventListener('resize', () => { if (box.clientWidth !== w) { w = box.clientWidth; draw(); } });
}

/* ---------- 7. discoveries on a time line ---------- */
async function found(root) {
  const d = await load('mnp-incidental-microscopy.json'), box = root.querySelector('[data-slot]'), K = [['Plastic confirmed by its chemistry', /^Polymer-specific/, '#8fe6c9'], ['Source known from the device or product', /^Clinical/, '#92c5f5'], ['Partly identified or mixed', /^Mixed|^Partially/, '#ffd08e'], ['Seen, not identified', /^Visual/, '#0a222c'], ['Turned out to be an artifact', /rtifact|ontamination/, '#ff9d7a']];
  const k = r => K.findIndex(x => x[1].test(r.identity)), L = [...d].map(r => ({ r, y: +String(r.year).slice(0, 4), k: k(r) })).sort((a, b) => a.y - b.y);
  box.innerHTML = '<div class="mv-key">' + K.map(x => `<span><i style="--c:${x[2] === '#0a222c' ? '#b6cacb' : x[2]}" class="${x[2] === '#0a222c' ? 'hollow' : ''}"></i>${x[0]}</span>`).join('') + '</div><div class="mv-rows"></div>'; const o = box.lastChild, y0 = 1970, y1 = 2027;
  o.innerHTML = L.map(a => `<a class="mv-row" href="${document.getElementById(a.r.id) ? '#' + a.r.id : esc(a.r.source)}" title="${esc(a.r.observation)}"><span class="l">${esc(a.r.title)}<small>${esc(a.r.matrix)}</small></span><span class="mv-track" style="--dec:${1000 / (y1 - y0)}%"><b class="${a.k === 3 ? 'hollow' : ''}" style="--c:${a.k === 3 ? '#b6cacb' : K[Math.max(0, a.k)][2]};left:${100 * (a.y - y0) / (y1 - y0)}%"></b></span><span class="v">${a.y}</span></a>`).join('');
}

const V = { brains, records, years, lane, foods, trail, found };
const run = () => document.querySelectorAll('[data-viz]').forEach(r => { const f = V[r.dataset.viz]; if (f) Promise.resolve().then(() => f(r)).catch(e => { console.warn('Figure not drawn:', r.dataset.viz, e); }); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
