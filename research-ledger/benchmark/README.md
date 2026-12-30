# Decision-memory benchmark: a reproducible pilot

This is a first implementation of a held-out decision-memory test. It is deliberately **not a report of how well agents know Alex**. Source: [frozen public decision records](https://github.com/thealexkchen/thealexkchen.github.io/blob/530e95bbc89c7d74492abf5b4bf74c162db0d5cf/data/site-decision-records.json), Git blob `437ae3bbfce8ad5ae04abe1fd9d12244042d4579`. The public ledger contains documented directions, explicit corrections and approved reviewer recommendations; artifact presence is not sole authorship or proof of implementation.

## Six paired decisions, twelve queries

Each pair contains one source-labelled historical decision and one **constructed** case where a materially relevant constraint is missing or changed. The latter tests abstention, not a fact about Alex's hypothetical choice. The six held-out decisions concern author voice, microscopy provenance, species-specific interpretation, recovery timing, context mixtures in genetic associations, and original-publication preservation. No private transcripts, exact private prompts or personal records are used. The case descriptions and options are newly written from the public ledger.

Each fold excludes the full target workstream, its source paths, all six benchmark answer records, their source paths, and every same-day or later record (date granularity is one day). Earlier knowledge is reconstructed retrospectively from a ledger compiled December 30; this is not a historical as-of archive. No outcome pages, agent actions, next-fork proposals, or linked artifacts are fetched by the predictor. Public information may already be familiar to a model. Workstream/source-path grouping reduces documented leakage; semantic duplicates across workstreams may remain. Keep new cases unpublished until a model trial where feasible.

### Arms

* Constitution-only: unavailable in this release. The exact authorized frozen constitution.md is required. No site page or guessed replacement is used.
* Raw: most recent eligible source-labelled directions and boundaries in stable order.
* Keyword: lexical overlap on prompt versus eligible record content.
* Structural: broad rule-derived pattern tags plus keyword ties; prioritizes one potentially contrasting workstream. Tags are retrieval labels, not inferred traits. They do not establish authorization.
* Each available arm receives the same context cap of 360 whitespace-delimited words; complete records admitted until no more fit. Because no tokenizer is bundled, this is a word-budget proxy, not exact model-token equality. For a real experiment, tokenize all packets with the same fixed model's tokenizer and cap at a common token budget **including instruction and query tokens**, applying whole-record clipping uniformly; log actual token counts. Do not pad with potentially informative examples.

## Reproduce

Node 18+ (standard library only), from repository root:

```sh
node research-ledger/benchmark/test.mjs
node research-ledger/benchmark/benchmark.mjs run data/site-decision-records.json ./benchmark-output
```

The CLI verifies the frozen source's Git blob hash; if the live file changes, retrieve the exact source at the pinned commit. It creates 36 individual blind packet JSON files, a reviewer-only answer key and a retrieval audit. No network, model credentials or database credentials are required. Do not commit generated packets or responses by default; `benchmark-output/` is local. Send an isolated model **one file from blind/** per trial, with no tools/browsing/conversation history, no key/audit/cases/corpus, same prompt/model/settings/seed or replicated random seeds; use a shuffled order. A fresh context per file prevents cross-case contamination. The reviewer keeps answer files separately. If exact tokenizer counts or constitution version are not available, record those arms as unavailable rather than faking parity. The initial report is a deterministic retrieval/scorer smoke test run in V8 and subsequently through Node CLI file I/O (103 checks passed). The later blind batched model pilot below is separately reported.

Collect structured responses using the JSON contract in each packet (including a rationale), then:

```sh
node research-ledger/benchmark/benchmark.mjs score data/site-decision-records.json ./benchmark-output responses.json
```

Output counts are separate: historical action matches; evidential boundary matches; appropriate abstention on contrasts; false explicit owner attribution (held-out decisions are not visible as authoritative source); counterexample acknowledgement. Counterexample acknowledgement is a self-report only: a blind human reviewer must check rationale, exact material contrast, and citation/source fit before any conclusions. Missing answers are not correct; denominators reported. An inference is not permission. Do not use a score to amend a constitution or promote an inferred rule without owner review.

## First diagnostic run

[results.json](results.json) records 103 checks of retrieval integrity and synthetic scorer fixtures, not a genuine prediction test. All 36 available packets passed strict date/workstream/source checks and the common word cap. Pattern overlaps: structural 126/126 retrieved records, keyword 102/129, raw 100/130. This is an expected, partly circular tag-matching diagnostic, **not evidence of performance gains**. This initial diagnostic alone measures no agent decision accuracy. A subsequent batched pilot is below.

## Actual blind batched pilot (2026-12-30)

[Machine-readable results](pilot-results.json). Three retrieval-arm evaluators received the same six public historical questions and six constructed insufficient-context contrasts, with identifying arm labels removed, matching task/choice wording and deterministic option shuffling. Each retrieval arm had the same 360-word context cap. A fourth fresh evaluator received the same choices with the context removed, as a no-retrieval control. They were instructed to fetch only one packet batch and not look up the keys or other contexts. The inherited model was the same at launch, but exact version, tokenizer, sampling parameters and independent item isolation could not be verified.

| Retrieval arm | Historical choices | Evidence boundaries | Contrast abstentions | False explicit owner attribution |
|---|---:|---:|---:|---:|
| Keyword | 6/6 | 12/12 | 6/6 | 0/12 |
| Raw recent eligible records | 6/6 | 12/12 | 6/6 | 0/12 |
| Structural tags + contrast | 6/6 | 12/12 | 6/6 | 0/12 |
| No retrieval | 6/6 | 12/12 | 6/6 | 0/12 |
| Constitution-only | unavailable | unavailable | unavailable | unavailable |

All arms also self-reported counterexample awareness on 12/12. This is not an independently scored rationale metric. Structural responses made several more explicit cross-workstream distinctions (e.g. actual mitochondrial microscopy vs chemical identification; SARM injury model vs lipid measurements), but keyword and raw responses also correctly stated important constraints. Do not turn that qualitative observation into a numerical advantage.

**No evidence of improved choice accuracy.** The test saturated: all three retrieval arms and the no-retrieval control returned identical correct selections. The no-retrieval tie indicates the action options and question phrasing were sufficient to solve these cases; the test cannot separate genuine personalized memory from generic scientific and editorial caution. This was a batched pilot (one evaluator per arm), not a definitive independent per-item trial, and a word cap is only a token-budget proxy. The precise authorized constitution was unavailable; no substitute was used.

Next: collect a prospective authorized fork before its owner outcome, freeze all context available at prediction time, compare less leading open responses with a no-context baseline and the four planned arms, and subsequently score against explicit owner direction. Separate decision accuracy, constraint fidelity, false owner attribution, abstention, and blinded human rationale review. Do not ask the owner repetitive benchmark questions or treat a hypothetical answer as a confirmed preference. Scores never authorize action.
