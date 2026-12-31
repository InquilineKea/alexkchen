# Audit of the site's changes, 28 to 30 December 2026

Compared `db8fcd4` with `d04d3af`: 731 commits, 1,199 files added, 31 changed, 1 deleted. This file covers what the branch `claude/audit-dec-28-30` fixes. Nothing on it changes the words in `content/` or the notes, what is featured, or any address.

Check it with `node --test tools/audit-regressions.test.mjs`. All seven tests fail on `d04d3af` and pass on the branch.

## Fixed

| | Before | After |
| --- | --- | --- |
| **A retracted trial was shown as live evidence** (`cognitive-decline.html`) | "The 2022 small open-label DHA-AAG study demonstrated a biomarker response…" | Marked as retracted on 13 August 2026, with the [notice](https://doi.org/10.3389/fcell.2026.1964604), in the summary and on its card. The entry stays, as history. |
| **Wrong oxygen value** (`redox-ladder.html`) | O₂ → superoxide listed as −180 mV at 1 bar. That is the value for 1 M dissolved O₂. The calculator therefore said glutathione (−240 mV) reduces O₂ at 1 bar with +60 mV to spare. | Two labelled rows: −350 mV at 1 bar, −180 mV at 1 M ([IUPAC](https://doi.org/10.1515/pac-2014-0502)). The same pair now gives −110 mV, uphill. |
| **24 links into the project index went nowhere** | `project-index.html#project-ev-atlas` opened the top of the page. The sidebar's "Microplastics evidence" had vanished. | Each old address forwards to the section that now holds the item. The sidebar link is back. |
| **38 spiroligomer links were left behind** when the page was split | `exotic-chemistry.html#spiro-helix` stayed on the wrong page | Forwards to `spiroligomers.html#spiro-helix` |
| **The documented page generators undid later work** | Running the four commands rewrote about 40 files: it filled 28 `mnp-*` forwarding pages with content, dropped two links from a note, renamed a project back, and put a removed link back in a menu. | Running all four changes nothing. |
| **Two of the older tests had stopped working** | One read a page that is now only a forward. The other had a fixed count of 55. | Both read the current pages. The second then showed that Neural Mechanisms Explorer had no review record, so one was added. |
| **An unreadable link** in the project index header | contrast 2.4 to 1 | 11.7 to 1 |
| **Two pages were in the sitemap and also marked noindex** | `forum-archive/`, `longevity-base-summary.html` | Taken out of the sitemap. The pages and their noindex are unchanged. |

### Why −350 mV

Three oxygen steps have to agree when they use one standard state: the two-electron value is the mean of its two one-electron steps.

- Before: (−180 + 910) / 2 = **365 mV**, but the same table lists O₂ → H₂O₂ as **280 mV**.
- After: (−350 + 910) / 2 = **280 mV**.

The [review the page cites](https://pmc.ncbi.nlm.nih.gov/articles/PMC4317059/#T1) prints −180 mV under a "unit pressure" footnote, so the slip was inherited, not introduced here.

## Left for the owner to decide

1. On 30 December three pages lost Search, Workflows and Connections from the shared top menu: `research-connections.html`, `research-navigator.html` and `research-workflows.html`. It looks deliberate, so it was left. `node tools/figures.mjs --menus` puts the shared menu back.
2. `research-navigator.html` says 49 projects and the project index says 48. The navigator still counts EV Atlas and the brain protein atlas, and does not list Galaxy Explorer.
3. `sirt6-repair-line1.html` is accurate about lifespan, frailty and methylation age. It leaves out that the S10E mice did worse on the rotarod, and that both mutant lines heard worse at 24 months, in the [same paper](https://doi.org/10.1371/journal.pbio.3003812).

## How far the check went

- Every internal link and anchor on 606 pages was checked.
- 168 pages had their scripts run and their controls moved in a simulated browser, not a real one. No real script errors turned up.
- 1,301 PubMed-numbered references were checked for retractions. About 1,100 references given only by DOI were not.
- Numbers were compared with their sources on a handful of pages, not on all of them. The SGLT2, ezetimibe and acarbose pages were spot-checked against ten PubMed abstracts and every number checked matched.
- Three live pages were looked at in a real browser. The branch itself has not been, because it is not published anywhere.
