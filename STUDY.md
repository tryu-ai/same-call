# What happened on the same call?

Independent descriptive analysis, 14 December 2026 in Beijing. We joined existing public outcomes. We did not run these models, listen to audio or rejudge any calls. An analyst who cares only about task success should keep that criterion. A team that also requires smooth interaction and faithful speech needs the intersection on **one call**.

[Try the explorer](https://tryu-ai.github.io/same-call/) · [Full cell results](outcomes.csv) · [All pair comparisons](comparisons.csv) · [Local test format](README.md)

## Results

The six standard submissions each contain 900 assigned attempts. T means task completion, I interaction and G generation quality. The three single columns are confirmed passes over known outcomes for that check. The low and high counts use **all 900**. The low count requires three known passes. The high count also includes every open call. A single known failure rules out a pass even if another judgement is missing.

| Public name | T | I | G | Possible all-pass count given only the three totals | After aligning calls | Known failures | Open |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ava Zero | 786/900 | 534/898 | 585/884 | 105–536 | 338–348 | 552 | 10 |
| gemini-3.8-live-extended-thinking | 616/898 | 141/894 | 330/874 | 0–147 | 40–45 | 855 | 5 |
| gpt-live-1 | 712/891 | 286/890 | 541/878 | 0–296 | 157–170 | 730 | 13 |
| grok-voice-think-fast-2.0 | 641/898 | 468/889 | 156/882 | 0–174 | 59–71 | 829 | 12 |
| phonic-1.1 | 786/900 | 218/898 | 263/884 | 0–220 | 88–90 | 810 | 2 |
| phonic-1 | 749/900 | 325/899 | 281/899 | 0–282 | 120–120 | 780 | 0 |

The task tie is real in this snapshot. Ava Zero and phonic-1.1 both passed 786 tasks, with 719 in common, 67 unique to each and 47 failed by both. Their confirmed three-way counts differ by 250. The difference is at least 248 even if the unresolved calls all favor the lower count. This comparison does not identify a difference in model quality under controlled conditions.

### What happened on the 4,290 task passes?

| Entry | All passed | I failed, G did not record a fail | G failed, I did not record a fail | Both failed | Open | Any recorded quality failure |
|---|---:|---:|---:|---:|---:|---:|
| Ava Zero | 338 | 186 | 142 | 110 | 10 | 438 / 786 |
| Gemini | 40 | 178 | 55 | 340 | 3 | 573 / 616 |
| GPT | 157 | 295 | 75 | 181 | 4 | 551 / 712 |
| Grok | 59 | 34 | 282 | 256 | 10 | 572 / 641 |
| phonic-1.1 | 88 | 171 | 113 | 412 | 2 | 696 / 786 |
| phonic-1 | 120 | 114 | 160 | 355 | 0 | 629 / 749 |

In every entry at least **55.7%** of observed task passes had one or both quality checks fail. This number depends on the published criteria. An interaction flag or utterance-level issue can have different consequences in different products. Across all entries 802 calls passed all three, 3,459 task passes had a quality failure and 29 task passes remained open. Another 13 slots had infrastructure errors, for a total of 42 open three-way outcomes. The remaining 1,097 failed the task.

### When would the ordering change?

A strict reversal requires a pair of disjoint ranges for task alone and disjoint ranges in the opposite direction for another rule. A tie or overlapping bounds cannot reverse under this definition. For a highlighted reversal the minimum possible gap in each direction must reach two percentage points. Every unordered pair is included. Each cell contributes equally to the overall assigned total.

| Scope | Pairs | Task → TI | Task → TG | Task → TIG |
|---|---:|---:|---:|---:|
| Overall, 900 slots each | 15 | 5 / 5 | 3 / 3 | 3 / 3 |
| By language, 150 each | 90 | 38 / 32 | 26 / 19 | 26 / 18 |
| By domain, 300 each | 45 | 16 / 11 | 12 / 10 | 12 / 7 |
| Individual cells, 50 each | 270 | 101 / 101 | 81 / 81 | 80 / 80 |

Each entry gives strict reversals / those also clearing the two-point threshold. A single call is already two points in a 50-slot cell. These comparisons reuse the same attempts. They provide no significance tests, sampling intervals or protection against rerun variation.

Among the three overall TIG reversals, phonic-1.1 leads gpt-live-1 on task by at least 65 calls and trails it by at least 67 on TIG. For phonic-1 against gpt-live-1 the minimum gaps are 28 and 37. For phonic-1.1 against phonic-1 they are 37 and 30. Selecting only interaction or only generation alongside task changes the result.

| Entry | TI count | TG count | Positive tool flags among confirmed TIG passes | Negative | Unknown |
|---|---:|---:|---:|---:|---:|
| Ava Zero | 489–490 | 521–534 | 64 | 274 | 0 |
| Gemini | 96–100 | 203–223 | 3 | 37 | 0 |
| GPT | 236–245 | 445–465 | 5 | 152 | 0 |
| Grok | 348–353 | 90–105 | 31 | 28 | 0 |
| phonic-1.1 | 202–203 | 247–261 | 18 | 70 | 0 |
| phonic-1 | 280–280 | 234–234 | 38 | 82 | 0 |

We found 159 positive tool flags among the 802 confirmed TIG passes. One flagged component is compatible with an interaction pass. The flag uses a saved whole-call judge. A positive is a reason to inspect the relevant evidence. It cannot establish a bad booking, charge or tool side effect. A negative doesn't certify the final business state. Unknown flags can reflect missing opportunities.

## Sensitivity to language mix

This is a post-hoc example. Phonic 1 → 1.1 on the Mandarin assignments alone changes T from 136 to 133 passes, while TIG goes from 9 to 15. All four use 150 slots and have no unresolved outcomes. The other five languages pooled contribute 613 → 653 task passes, and 111 → 73–75 three-way passes, each out of 750. If Mandarin accounts for a hypothetical share p and the rest is split evenly, the weighted TIG rates are

- A = p × 9 / 150 + (1−p) × 111 / 750
- B lower = p × 15 / 150 + (1−p) × 73 / 750
- B upper = p × 15 / 150 + (1−p) × 75 / 750.

At 50% that gives 10.40% vs 9.87–10.00%. At 60% it gives 9.52% vs 9.89–10.00%. Below 36/66 the first range leads, above 38/68 the second leads. Values in between touch or overlap. These are small gaps on the same observations. Use repeated scenarios with an independently measured traffic mix before acting. The language control holds the three domains equal and is independent of the main filter.

## Methods

### Sources and conventions

The reference is the [Sierra Research repository at d9222900](https://github.com/sierra-research/tau2-bench/tree/d92229001ad574251e4696545abcae1e74c3edaf/web/leaderboard/public/submissions), the [voice-v2 public package guide](https://github.com/sierra-research/tau2-bench/blob/d92229001ad574251e4696545abcae1e74c3edaf/docs/leaderboard-submission.md#L267-L282), [published glossary](https://github.com/sierra-research/tau2-bench/blob/d92229001ad574251e4696545abcae1e74c3edaf/docs/glossary.md#interaction) and [call-quality rules](https://github.com/sierra-research/tau2-bench/blob/d92229001ad574251e4696545abcae1e74c3edaf/src/tau2/metrics/call_quality.py). The [τ-Multilingual paper](https://arxiv.org/abs/2609.35820) provides background. In particular, the paper discusses utterance-level generation results. This study uses public per-call verdicts with the frozen versions below. The [live leaderboard](https://taubench.com/leaderboard?benchmark=voice) and [trajectory visualizer](https://taubench.com/trajectory-visualizer) may change.

We selected all six standard multilingual core submissions with benchmark-quality.json at the snapshot, cross-checked against the [public visualizer index](https://taubench.com/visualizer-index.json). The [publisher's website configuration](https://github.com/sierra-research/tau2-bench/blob/d92229001ad574251e4696545abcae1e74c3edaf/web/leaderboard/.env.example) and [index loader](https://github.com/sierra-research/tau2-bench/blob/d92229001ad574251e4696545abcae1e74c3edaf/web/leaderboard/src/data/visualizerIndex.js) identify the public trajectory data. [sources.json](sources.json) freezes 18 GitHub files with Git blob and SHA-256 hashes and 108 public results.json files with SHA-256 hashes. Only metadata, task scores, quality verdicts and simulation indices are needed. No audio or transcripts are needed. The public results files also contain scenario descriptions. Keep caches private and separate from the source tree.

- **Frame.** voice-v2, regional-release-data-v16. Languages en, es, pt, hi, ko and zh. Domains airline, retail and telecom. We exclude legacy text and voice releases and the separate banking and intake packages.
- **Systems.** The [submission names and conditions](histogram.json) identify distinct systems. Gemini, GPT and Grok use historical October release material. Ava Zero and the two Phonic submissions are matrix packages. The entries report a common caller model, but voice setup, adapters, prompts, dates and inference conditions can differ. Both Phonic entries report their own caller voices. Their condition records differ in model and provider concurrency limit. A single setting cannot be isolated from these attempts.
- **Task.** Link each scheduled assignment to its entry in the public simulation index by language, domain, canonical task ID and trial. Remove the known localized identity suffix where present. Verify binding revisions, condition fingerprints, task sets, termination status, reward and totals for every cell. Reward 1 passes. Reward 0 fails. Of 5,400 scheduled slots 5,387 have task scores. The 13 infrastructure errors, 11 in Mandarin, one in Hindi and one in Korean, lack quality records and remain unknown across all three checks. This distribution cannot tell us the cause.
- **Two quality checks.** Join the saved judgement to the public simulation ID within each submission, language and domain. No row-order matching. Confirm all 5,400 simulation IDs are unique. Re-evaluate thresholds using the published flags and utterance counts for the 5,387 quality records. This verifies internal consistency only. The judges themselves can err.
- **Interaction.** Under voice-v2-interaction-call-v1, a call fails if at least two flags are positive. It passes if even setting all unknown flags to positive would leave fewer than two. Otherwise it is open. Flags cover missing, late or unyielded responses, more than three agent starts over caller speech, more than three selectivity errors, a monologue over 45 seconds, and the whole-call tool judgement. The late-response criterion uses a mean over three seconds.
- **Generation.** The stored name is experience, version voice-v2-experience-call-v2. An issue is flagged naturalness or speech fidelity on an eligible utterance. A complete verdict fails when strictly more than a quarter have issues. Zero eligible utterances and unusable totals are open. We follow upstream handling of recording gaps and truncated judgements. The published quality cells in this snapshot have no separately excluded verdicts.
- **Matching across submissions.** Verify the same canonical task sets and binding revisions in all six, then align assigned scenarios within language, domain and trial. Never match different systems by simulation ID. A different dialogue can develop each time. Each pair yields a 3 × 3 table with row and column order pass, fail, unresolved. All 1,890 cell tables are retained for seven check combinations and 15 pairs.
- **Weighting.** On the source page the task score averages the 18 cell success fractions on scored attempts. The source quality rates pool known calls for each dimension separately. We verify submitted task scores but use equally weighted scheduled slots for comparisons. For a rule with k required checks and N slots, marginal-only bounds are max(0, sum of known passes − (k−1)N) and min over checks of N minus known failures. The observed lower bound counts simultaneous passes. The upper adds calls without a known failure but with missing evidence. No independence assumption is needed. These are bounds on missing judgements in these data only.

[Main plan](plan.md) and [flag extension](extension.md) were written locally after inspecting some marginal scores and before computing the joined outcomes. [Paired transitions](pairs.md) and [language scenarios](mix.md) were added afterwards. The included hashes are integrity checks. There is no trusted external timestamp or prospective registration.

## Reproduction guide

All routine calculations use the included aggregate files with Python 3.10+ standard library or Node.js 20+. Use a modern browser for the standalone HTML. Source reconstruction needs an internet connection once, about 128 MB of uncached JSON, and Python with SQLite 3.38+ and JSON support for the independent verification.

```sh
python3 study.py
python3 build.py --check
python3 -m unittest discover -s tests
node tests/check.cjs

python3 sources.py ../voice-snapshot
python3 extract.py ../voice-snapshot
python3 verify.py ../voice-snapshot
python3 extract.py ../voice-snapshot --pair 5 4 ../matched.csv
node same-call.cjs ../matched.csv --queue > ../retest.csv
```

The acquisition script checks hashes and stops if a file has changed. It does not update the manifest. The public host may remove files in the future. Never commit a cache. The extraction and study commands compare stored outputs by default. Add `--write` only to intentionally regenerate them. Run `python3 build.py` to rebuild the HTML after changes. The second verifier independently joins the original files via SQLite, checks the histogram and reproduces the 1,890 transition tables when transitions.json is present.

For the optional pair export, use zero-based indices in the order of the first table. The destination must be a new CSV outside the project. Temporary case numbers follow the language and domain order above and lexicographic canonical task ID within a cell. No original identifiers are written. The 5 → 4 example yields 80 known lost passes, 2 open outcomes and 18 passes with a tool flag. The three groups are disjoint. The queue is for retest planning. Repeat failures and new failures with an unknown prior state still matter and should be tracked separately.

Optional visual tests use the Python Playwright package and installed Chrome. Run `python3 tests/browser.py`. The test opens the page in two languages at four widths, then takes the browser offline before interacting and downloading. Run `python3 cover.py` to regenerate the social preview. Font rendering may vary.

### File keys

- [histogram.json](histogram.json) contains submission metadata and rows of submission index, language, domain, eight outcome bits and frequency. T, I, G are followed by nonresponse, interruption, selectivity, monologue and tool-use flags. Checks use 1 for pass. Flags use 1 for a positive flag. A question mark means unknown. Counts cover 2,287 bins.
- [transitions.json](transitions.json) stores ordered pairs with A index below B, language, domain and seven flattened row-major tables in the listed rule order. Transpose to swap A and B.
- [outcomes.csv](outcomes.csv) contains 28 scopes × 6 systems. Each rule reports confirmed pass, failure, unknown, known count and percentage among known, and possible counts with matched or only marginal evidence. A known failure in one check settles the overall verdict. An unknown companion check still stays unknown in its own column.
- [comparisons.csv](comparisons.csv) contains 28 scopes × 15 pairs. Signed minimum gaps in calls are positive for a guaranteed numerical lead of the left entry within the missing-value bounds, negative for a right lead and zero for a tie or overlap. PF means left pass and right fail. U denotes unresolved.
- [sources.py](sources.py) defines the two permitted public URL prefixes. Concatenate each Git-backed path in [sources.json](sources.json) with GH and each results.json path with INDEX. The original three Git files per submission carry the system description, quality judgements and task scores.
