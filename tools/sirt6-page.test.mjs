// Checks sirt6-repair-line1.html against its source workbook (S1 Data, doi 10.1371/journal.pbio.3003812.s006). Needs only Node.
// Run: node --test tools/sirt6-page.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const html = fs.readFileSync(new URL('../sirt6-repair-line1.html', import.meta.url), 'utf8')
const obs = JSON.parse(html.match(/<script type="application\/json" id="obs">([\s\S]*?)<\/script>/)[1])
const G = ['WT', 'S10A', 'S10E'], sum = a => a.reduce((x, y) => x + y, 0), mean = a => sum(a) / a.length
const values = (panel, g) => obs.filter(r => r[0] === panel && r[2] === g).map(r => r[4])

// Copied from the workbook, in mouse order. Worksheets: Fig3_Rotarod (seconds), Fig3C_Frailty, and the "Hearing Loss" row of Fig3D_Frailty (group means only).
const ROTAROD = {
  WT: [30.5, 23.16667, 21.5, 21.16667, 22.33333, 26.33333, 29, 22.16667, 16.66667, 23.16667, 34.83333, 31.5, 30.33333, 16.5, 20.5, 29.66667, 24.66667, 25.16667, 26.5, 21.16667, 16.66667, 22, 17.83333],
  S10A: [19.83333, 25.16667, 19.66667, 14.16667, 12.5, 23.5, 18.83333, 20.16667, 25.33333],
  S10E: [20.16667, 21, 26.5, 17.33333, 10.16667, 19.33333, 19.83333, 15.16667, 25, 19, 20, 17, 17.5] }
const FRAILTY = {
  WT: [0.0967742, 0.161, 0.081, 0.097, 0.129, 0.21, 0.21, 0.177, 0.129, 0.145, 0.081, 0.194, 0.194, 0.194, 0.194, 0.177, 0.242, 0.177, 0.161, 0.29, 0.177, 0.193548, 0.274194],
  S10A: [0.145161, 0.225806, 0.241935, 0.177419, 0.096774, 0.145161, 0.177419, 0.177419, 0.096774],
  S10E: [0.193548, 0.209677, 0.354839, 0.129032, 0.177419, 0.258065, 0.241935, 0.274194, 0.145161, 0.112903, 0.16129, 0.16129, 0.080645] }
const HEARING = { WT: 0.152173913, S10A: 0.777777778, S10E: 0.730769231 }

// Tukey's test after a one-way ANOVA with three groups, by plain numerical integration.
const phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI), STEP = 0.004, CDF = [0]
for (let i = 1; i <= 4000; i++) CDF.push(CDF[i - 1] + STEP * phi(-8 + (i - 0.5) * STEP))
const Phi = z => { if (z <= -8) return 0; if (z >= 8) return 1; const t = (z + 8) / STEP, i = Math.floor(t); return CDF[i] + (t - i) * ((CDF[i + 1] ?? 1) - CDF[i]) }
const lnGamma = x => { let r = 0; while (x < 20) r -= Math.log(x++); return r + (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * x) }
const range3 = w => { let s = 0; for (let z = -8; z < 8; z += 0.02) s += phi(z) * (Phi(z) - Phi(z - w)) ** 2; return 3 * s * 0.02 }
function tukey(d, a, b) {
  const df = sum(G.map(g => d[g].length)) - 3, ms = sum(G.map(g => sum(d[g].map(x => (x - mean(d[g])) ** 2)))) / df
  const q = Math.abs(mean(d[a]) - mean(d[b])) / Math.sqrt(ms / 2 * (1 / d[a].length + 1 / d[b].length)); let c = 0
  for (let s = 0.005; s < 3; s += 0.01) c += 0.01 * range3(q * s) * Math.exp(Math.log(2) + df / 2 * Math.log(df / 2) - lnGamma(df / 2) + (df - 1) * Math.log(s) - df * s * s / 2)
  return 1 - c
}

test('the 24-month values on the page are the workbook values', () => {
  for (const g of G) {
    assert.deepEqual(values('Fig3E', g), ROTAROD[g]); assert.deepEqual(values('Fig3C', g), FRAILTY[g]); assert.deepEqual(values('Fig3D', g), [HEARING[g]])
  }
})

test('the workbook values reproduce the P values printed in Fig. 3E, and the page states them', () => {
  for (const [a, b, printed] of [['WT', 'S10E', 0.0110], ['WT', 'S10A', 0.0764], ['S10A', 'S10E', 0.9133]]) {
    const p = tukey(ROTAROD, a, b); assert.ok(Math.abs(p - printed) < 0.0002, `${a} against ${b}: ${p}, printed ${printed}`)
    assert.ok(html.includes('P = ' + printed.toFixed(4)), 'missing P = ' + printed.toFixed(4))
  }
  for (const [a, b] of [['WT', 'S10E'], ['WT', 'S10A'], ['S10A', 'S10E']]) assert.ok(tukey(FRAILTY, a, b) > 0.05)
})

test('the numbers in the table and the text follow from the values', () => {
  const cells = name => [...html.match(new RegExp(`<tr><td>${name}[\\s\\S]*?</tr>`))[0].matchAll(/<td>([^<]*)<\/td>/g)].slice(1, 4).map(m => m[1])
  const less = g => ` (${Math.round(100 * (1 - mean(ROTAROD[g]) / mean(ROTAROD.WT)))}% less)`
  assert.deepEqual(cells('Rotarod, mean seconds'), G.map(g => mean(ROTAROD[g]).toFixed(1) + (g === 'WT' ? '' : less(g))))
  assert.deepEqual(cells('Hearing loss, mean score'), G.map(g => HEARING[g].toFixed(2)))
  assert.deepEqual(cells('Whole frailty index, mean'), G.map(g => mean(FRAILTY[g]).toFixed(3)))
  // Every mouse scores 0, 0.5 or 1, so a group's total bounds how many of its mice had any hearing loss.
  const total = g => { const t = HEARING[g] * ROTAROD[g].length; assert.ok(Math.abs(2 * t - Math.round(2 * t)) < 1e-6); return Math.round(2 * t) / 2 }
  assert.ok(html.includes(`at least ${Math.ceil(total('S10A'))} of 9 S10A and ${Math.ceil(total('S10E'))} of 13 S10E mice`)); assert.ok(html.includes(`at most ${2 * total('WT')} of 23 WT`))
  assert.ok(mean(values('Fig1F', 'S10A')) > mean(values('Fig1F', 'WT')))
})

test('every dot plot, old and new, draws its own values at the right height', () => {
  const cards = [...html.matchAll(/<article class="panel dotcard">[\s\S]*?<\/article>/g)].map(m => m[0]); assert.equal(cards.length, 6)
  const want = { 'γH2AX foci': 'Fig1E', 'LINE1 RNA': 'Fig1F', 'Comet Olive tail moment': 'S2D', 'Rotarod time': 'Fig3E', 'Whole frailty index': 'Fig3C', 'Hearing loss score': 'Fig3D' }
  for (const card of cards) {
    const name = card.match(/<h3>(.*?)<\/h3>/)[1], panel = want[name]; assert.ok(panel, name); delete want[name]
    const all = obs.filter(r => r[0] === panel), top = panel === 'Fig3D' ? 1 : 1.14 * Math.max(...all.map(r => r[4])), y = v => 217 - 196 * v / top, near = (a, b) => assert.ok(Math.abs(a - b) < 0.6, `${name}: drawn at ${a}, should be ${b}`)
    const dots = [...card.matchAll(/<circle[^>]*cy="([\d.]+)"[^>]*><title>(\w+): ([\d.]+)<\/title>/g)]
    if (panel === 'Fig3D') { assert.equal(dots.length, 0); assert.match(card, /no individual hearing scores/) }
    else { assert.equal(dots.length, all.length); for (const [, cy, g, v] of dots) { near(+cy, y(+v)); assert.ok(values(panel, g).some(x => Math.abs(x - v) < 0.001), `${name}: ${g} ${v}`) } }
    const lines = [...card.matchAll(/<path d="M\d+ ([\d.]+)H\d+" stroke="#fff4d5"/g)].map(m => +m[1]); assert.equal(lines.length, 3)
    G.forEach((g, i) => near(lines[i], y(mean(values(panel, g)))))
  }
  assert.deepEqual(want, {})
})

test('the download button still gives one CSV line per value', async () => {
  let click, blob; const link = { click() {} }
  const document = { getElementById: id => id === 'obs' ? { textContent: JSON.stringify(obs) } : { addEventListener: (_, f) => { click = f } }, createElement: () => link }
  vm.runInNewContext([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n'), { document, JSON, String, Blob, URL: { createObjectURL: b => { blob = b; return 'x' }, revokeObjectURL() {} }, setTimeout: f => f() })
  click(); const lines = (await blob.text()).split('\n')
  assert.equal(link.download, 'sirt6-source-observations.csv'); assert.equal(lines.length, obs.length + 1); assert.ok(lines.includes('"Fig3E","Unknown","WT","WT_01","30.5","rotarod latency (s) at 24 months",""'))
})
