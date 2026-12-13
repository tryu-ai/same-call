# What passed on the same call?

14 December 2026 in Beijing. A local analysis plan with no trusted timestamp. Written after inspecting the public index, version notes, schema, example sizes and some published marginal results, before computing a joined outcome. The first inspected quality file had missing entries. This analysis is independent of the benchmark authors. No new models are run.

## User question

When picking a voice assistant for a limited rollout, how often do task completion, interaction quality and generation quality pass on the very same test call? Could a team make a different choice by requiring all three? Compare the three tests separately as well. A team may not care equally about these dimensions. The benchmark criteria do not imply a real customer guarantee.

## Population and evidence

Use the six standard multilingual voice submissions with core quality records in Sierra Research's public benchmark repository at d92229001ad574251e4696545abcae1e74c3edaf. Read the frozen voice-v2 frame for the three core domains (airline, retail, telecom). Six languages are English, Spanish, Portuguese, Hindi, Korean and Mandarin. Expect 50 slots per domain and language, 900 per submission, one attempt each. Also check non-core or other rows do not leak into this selection. Exclude intake, banking, earlier releases and the historical text trajectories. Preserve every expected slot.

Use published summary trials and quality records, plus the official public trajectory index per cell for the ID bridge. No audio or transcript data in the output. Connect within submission, language and domain by the publisher's simulation ID. Verify task scores, check counts and duplicate IDs. Never join on row order or assume that two products' calls are behaviorally identical. If any mapping or quality is missing, report unknowns, investigate and do not silently drop them. If the sources conflict, separate the discrepancy and stop any affected head-to-head claim until resolved.

## Quantities

Use task reward 1 as pass, 0 as fail. For the two quality dimensions use the publisher's per-call pass/fail fields, not the presence or absence of a flag. Count a joint failure when any required test fails. A joint pass requires affirmative passes on all selected dimensions. Anything else is unresolved. Treat unscored and excluded dimensions as unknown and keep their original totals. For each row report the number meeting all three, definite misses, unresolved and the identified interval [passes / all slots, (passes + unresolved) / all slots]. Do not interpret these as statistical error bars. Also report pass fractions on scored calls, keeping each denominator. No multiplying marginal percentages to estimate the joint total.

For each submission, report how many task successes also have a known interaction or generation failure, how many pass both and how many remain unresolved. Decompose misses without counting a call twice. For exploration, retain counts by interaction flag and all pass/fail/unknown combinations. For additional context show the possible all-pass bounds given only three marginal pass/fail/unknown counts on the same population. Use max(0, sum of known passes − 2N) and min(N − known failures for each dimension).

## Comparisons

Primary equal-weight question across all 18 cells at once. Enumerate every unordered pair of submissions, preserving ties. Only call it a strict reversal if one submission has a higher task-only lower bound than the other's upper bound and the other has a higher all-three lower bound than the first's upper bound. Require a gap of at least two percentage points in each direction to feature this as a substantial reversal. Otherwise report counts and the minimum missed share among task successes across the six without claiming a new winner. This is descriptive. No significance claims.

Show the same results by language pooled over three domains and by domain pooled over languages. Individual 50-call cells are exploratory. Report all groups so a striking example is not the denominator. Test sensitivity to including only task plus interaction or only task plus generation and to unresolved outcomes. Do not generalize from six submissions to every version or configuration, real callers, revenue, safety or final booking accuracy. No inference about the content of a specific conversation or real side effects from these labels.
