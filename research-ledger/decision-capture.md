# Decision capture and conditional operating memory (proposal)

This protocol integrates an owner-controlled constitution with the public research context ledger. The ledger is read-only evidence and source context; private operating cases belong in **an authorized private journal**, not this public GitHub repository. The [event schema](decision-event.schema.json) is a portable interchange contract, not a running API, identity check, or permission system. The optional PostgreSQL migration supports a private journal after authenticated roles are configured.

## Trigger: one event at meaningful steering

When the owner actually chooses, redirects, adds a consequential constraint, explicitly rejects or parks a branch, corrects an earlier instruction, or evaluates an observed result, append a small event. Do not log every utterance. If the choice is not clear, mark it `needs-review` and store the agent's interpretation separately. Never fabricate an alternative that was not considered; silence and “not selected” are not rejection. Capture exact authorized source locator and version, not a sensitive transcript. If an observed direction is source-supported but its rationale is not stated, set `owner_reason: null`. Record a correction as a separate event that links `supersedes_event_id`. Group related events by `fork_key`; verify explicit owner authorization rather than trusting an actor or status string supplied by a bot.

## Operational capture

The [offline decision journal CLI](decision-journal-cli.md) and [event schema](decision-event.schema.json) support validated append, correction history, deduplication, bounded retrieval and a time/cluster cutoff, without network or paid API calls. Agents with authorized shared-journal access should use the same event fields there. Local files and a shared journal are not automatically synchronized.

## Retrieval: structural analogues, plus counterexamples

Before planning: load the current owner-approved constitution if authorized; resolve the exact project URL in the public ledger; retrieve a few privacy-permitted cases using task stage, constraint, risk, evidence class and decision-pattern tags, not just lexical matches. Candidate tags include breadth vs focus, denominator mismatch, measurement artifact, cross-domain transfer, keep mechanisms separate, authorship and voice, compute cost, publication threshold, reversibility, uncertainty and reversal. They are retrieval descriptors, not personality traits. Select a contrasting case too, if one exists. Explain relevant differences and record unknowns. Similarity can suggest the next question; it does not authorize an owner choice or scientific claim. The latest explicit scope-matched correction takes priority over an older example. Ask only if the distinction materially changes the action; keep routine reversible choices low-friction.

## Constitution addendum template (not owner-authored)

```text
WHEN: [situation, stage, constraint]
DEFAULT: [conditional action]
GOOD CASE: [actual recorded direction + authorized source]
NEAR MISS: [explicitly rejected or parked case]
EXCEPTION: [condition requiring different treatment]
DO NOT INFER: [scope or confidence boundary]
WHAT WOULD REVERSE IT: [test / owner clarification]
STATUS: proposed | owner-approved
VERSION: date + source locator
```

## Evaluation before trusting it

Use six held-out paired decisions to start. Hold out entire related clusters and post-decision artifacts, with a time cutoff; use the same model, prompts and context budget to compare constitution-only (only if authorized and frozen), keyword, raw authorized retrieval and structured case retrieval. Labels must be explicit owner directions/corrections. Score decision and constraint accuracy, false owner-intent claims, appropriate abstention, and counterexample awareness separately. A predicted choice is never authorization. See the [held-out evaluation harness and its limitations](benchmark/README.md). A test score is not proof that the owner behaves predictably.
