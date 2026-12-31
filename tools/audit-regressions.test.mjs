// What broke, or could break again, in the 28 to 30 December 2026 changes. Needs only Node.
// Run: node --test tools/audit-regressions.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const ROOT = new URL('../', import.meta.url).pathname, read = f => fs.readFileSync(path.join(ROOT, f), 'utf8')
const pages = fs.readdirSync(ROOT, { recursive: true }).filter(f => f.endsWith('.html') && !/^(\.git|node_modules)\//.test(f))
const ids = html => new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]))

test('a retracted paper is never shown without saying so', () => {
  // PubMed marks these as retracted publications. Add to the list when another one turns up.
  const RETRACTED = [{ paper: /pubmed\.ncbi\.nlm\.nih\.gov\/35874835|10\.3389\/fcell\.2022\.864842|PMC9297104/, notice: '10.3389/fcell.2026.1964604' }]
  for (const f of pages) { const html = read(f); for (const { paper, notice } of RETRACTED) if (paper.test(html)) {
    assert.ok(html.includes(notice), `${f} cites a retracted paper without linking its notice`)
    for (const [card] of html.matchAll(/<article\b[\s\S]*?<\/article>/g)) if (paper.test(card)) assert.match(card, /retracted/i, f)
  } }
  assert.doesNotMatch(read('cognitive-decline.html'), /DHA-AAG study demonstrated/)
})

const rows = JSON.parse(read('redox-ladder.html').match(/<script id="d" type="application\/json">([\s\S]*?)<\/script>/)[1]), E = name => { const r = rows.find(r => r[0] === name); assert.ok(r, 'no row called ' + name); return r[1] }
test('oxygen steps on the redox ladder add up', () => {
  // A two-electron potential is the mean of its two one-electron steps, if all three share one standard state (here O2 gas at 1 bar, pH 7).
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 20, `${what}: ${a} against ${b} mV`)
  near((E('O₂ → O₂•⁻ (O₂ gas, 1 bar)') + E('O₂•⁻ → H₂O₂')) / 2, E('O₂ → H₂O₂'), 'O2 to H2O2')
  near((E('O₂ → H₂O₂') + E('H₂O₂ → 2 H₂O')) / 2, E('½ O₂ → H₂O'), 'O2 to H2O')
  // The two superoxide rows differ only by the solubility of O2 (about 1.3 mM at 1 bar): 59 mV x log10(0.0013) is about -170 mV.
  near(E('O₂ → O₂•⁻ (1 M dissolved O₂)') + 59.16 * Math.log10(1.3e-3), E('O₂ → O₂•⁻ (O₂ gas, 1 bar)'), 'standard states')
  assert.ok(E('O₂ → O₂•⁻ (O₂ gas, 1 bar)') < E('GSSG → 2 GSH'), 'glutathione must not look able to reduce 1 bar O2 to superoxide')
})
test('the redox table, its data and the calculator defaults agree', () => {
  const html = read('redox-ladder.html'), body = html.match(/<table id="couples">[\s\S]*?<\/table>/)[0]
  const table = [...body.matchAll(/<tr data-group="[^"]*"><td>([^<]*)<\/td><td class="num">([^<]*)<\/td>/g)].map(m => [m[1], Number(m[2])])
  assert.deepEqual(table, rows.map(r => [r[0], r[1]]))
  for (const [, name] of html.matchAll(/start\('([^']+)'\)/g)) assert.ok(rows.some(r => r[0] === name), name)
  assert.doesNotMatch(html, /q\('(donor|acceptor)'\)\.value=\d/)
})

test('every address the project index used to have still leads somewhere', () => {
  const html = read('project-index.html'), here = ids(html), moved = JSON.parse(html.match(/<script id="moved-links" type="application\/json">([\s\S]*?)<\/script>/)[1])
  for (const [old, to] of Object.entries(moved)) { assert.ok(!here.has(old), old + ' is still on the page'); const [f, h] = to.split('#'); assert.ok(ids(f ? read(f) : html).has(h), `${old} forwards to ${to}, which does not exist`) }
  const ok = h => here.has(h) || h in moved
  for (const h of ['project-ev-atlas', 'project-genes-encoding-brain-proteins', 'group-microplastics-evidence', 'group-molecular-architecture', 'group-chemistry-and-surroundings', 'page-mnp-atlas', 'page-mitochondrial-atlas', 'page-spiroligomers', 'page-open-endedness', 'page-dendrite-spine-atlas']) assert.ok(ok(h), h)
  for (const f of pages) for (const [, h] of read(f).matchAll(/href="(?:https:\/\/thealexkchen\.github\.io\/)?\/?project-index\.html#([^"]+)"/g)) assert.ok(ok(h), `${f} links to #${h}`)
  for (const [, h] of html.match(/<nav class="section-jumps"[\s\S]*?<\/nav>/)[0].matchAll(/href="#([^"]+)"/g)) assert.ok(here.has(h), 'sidebar: #' + h)
})
test('spiroligomer sections forward from the page they were split out of', () => {
  assert.match(read('exotic-chemistry.html'), /\^#spiro-/)
  assert.ok([...ids(read('spiroligomers.html'))].some(i => i.startsWith('spiro-')))
})

test('running the documented generators changes nothing and leaves the forwarding pages alone', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-')), skip = /(^|\/)(\.git|node_modules)(\/|$)/
  try {
    fs.cpSync(ROOT, dir, { recursive: true, filter: f => !skip.test(path.relative(ROOT, f)) })
    const text = d => Object.fromEntries(fs.readdirSync(d, { recursive: true }).filter(f => /\.(html|xml|json)$/.test(f) && !skip.test(f)).map(f => [f, fs.readFileSync(path.join(d, f), 'utf8')]))
    const before = text(dir)
    for (const g of ['project-index', 'guided-experiments', 'note-pages', 'figures']) {
      execFileSync('node', [`tools/${g}.mjs`], { cwd: dir, stdio: 'pipe' })
      const after = text(dir), changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(f => before[f] !== after[f])
      assert.deepEqual(changed, [], `tools/${g}.mjs would rewrite these pages`)
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

test('the three research pages keep the shared links in their top menu', () => {
  // On 30 December these moved into the Explore box only, so the top menu stopped matching the site's other main pages.
  const SHARED = ['./', 'project-index.html', 'research-navigator.html', 'guided-experiments.html', 'research-workflows.html', 'research-connections.html']
  for (const f of ['research-connections.html', 'research-navigator.html', 'research-workflows.html']) {
    const html = read(f), menu = html.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/)[0], links = [...menu.matchAll(/href="([^"]+)"/g)].map(m => m[1])
    assert.deepEqual(links.filter(l => SHARED.includes(l)), SHARED, f)
    assert.ok(menu.includes(`href="${f}" aria-current="page"`), f + ' does not mark itself as the current page')
    assert.ok(html.includes('class="shared-explore'), f + ' lost its Explore box')
  }
  assert.ok(read('research-navigator.html').match(/<nav\b[\s\S]*?<\/nav>/)[0].includes('data-network-search'), 'the later Search all sites link is gone')
})

test('the sitemap lists no page that asks not to be indexed', () => {
  for (const [, loc] of read('sitemap.xml').matchAll(/<loc>https:\/\/thealexkchen\.github\.io\/([^<]*)<\/loc>/g)) {
    const f = [loc, loc + '.html', loc + 'index.html', loc + '/index.html'].find(f => f && fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).isFile()); if (!f || !f.endsWith('.html')) continue
    assert.doesNotMatch(read(f), /<meta name="robots" content="[^"]*noindex/, loc)
  }
})
