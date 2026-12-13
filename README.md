# Same Call

**Two voice systems completed 786 of 900 simulated tasks each. How many calls also passed interaction and generation quality?**

[Open the comparison](https://tryu-ai.github.io/same-call/#en) · [Check your own CSV](https://tryu-ai.github.io/same-call/#own-en) · [中文使用指南](README.zh.md) · [Results and limitations](STUDY.md)

[![Ava Zero had 338 confirmed three-check passes and Phonic 1.1 had 88. Ten and two are unresolved.](preview.png)](https://tryu-ai.github.io/same-call/#en)

Ava Zero had **338** confirmed three-check passes and 10 unresolved outcomes. Phonic 1.1 had **88** and 2 unresolved. Looking only at the completed tasks, each submission also succeeded on **67 scenarios where the other did not**. A shared overall score can hide a different set of cases to investigate.

This is an independent reanalysis of [Sierra Research's public τ³-Voice multilingual submissions](https://github.com/sierra-research/tau2-bench/tree/d92229001ad574251e4696545abcae1e74c3edaf/web/leaderboard/public/submissions). The counts use one simulation per scenario. Speakers, systems and runtime settings vary. These results describe submitted attempts. They cannot establish how real customer calls will go.

## Which scenarios deserve a retest?

The [release comparison](https://tryu-ai.github.io/same-call/#moves-en) starts with a different pair. Take Phonic 1 as A and Phonic 1.1 as B. Here is what happened on their shared 900 assignments.

| Required on the same call | A passed | B passed | Pass → fail | Fail → pass | Both passed |
|---|---:|---:|---:|---:|---:|
| Task | 749 | 786 | 40 | 77 | 709 |
| Task and interaction | 280 | 202 | 156 | 79 | 123 |
| Task and generation quality | 234 | 247 | 99 | 113 | 134 |
| All three | 120 | 88 | 80 | 49 | 39 |

Two B outcomes are open on the last row. One was a pass in A, the other a failure. The net change of −32 hides 80 observed pass-to-fail cases worth trying again. Concurrency settings changed too. One trial leaves the cause uncertain.

## Use your own scores

1. Save [index.html](index.html) and open it offline, or use the [hosted page](https://tryu-ai.github.io/same-call/#own-en). No account or model API is needed.
2. Try [the fictional example](example.csv). Replace the rows with anonymous checks from your tests. Never enter phone numbers, transcripts, customer IDs, real call identifiers or private labels.
3. Select the checks you require. Download the cases to review. The input stays in this tab. The output is a normal file on your device.

The three check columns can represent any three criteria defined in advance. For example, test whether the order changed correctly, the agent yielded to an interruption and the readback was intelligible. Set a stable anonymous case number from 1 to N. One row represents one scheduled scenario with one attempt on each side. Give a missing attempt three question marks, one per field.

```csv
case,old_task,old_interaction,old_generation,new_task,new_interaction,new_generation,new_tool
1,1,1,1,1,0,1,0
2,1,1,1,1,1,1,1
3,0,1,1,1,1,1,0
4,1,1,1,1,1,?,0
```

A check is 1 for pass, 0 for failure and ? for unknown. The optional final tool flag is 1 for flagged, 0 for clear and ? for unknown. A flag alone does not overturn the score. The output above lists case 1 for a lost pass, 4 for an unresolved result and 2 for a flagged pass. Cases are listed once. This queue deliberately skips continuing failures and improvements. Use the full results as well. A flagged call needs confirmation before anyone infers a business error.

For a single run use `case,task,interaction,generation` with an optional final `,tool`. All known failures enter this queue. The page accepts a strict UTF-8 comma-delimited subset, up to 100,000 rows and 3 MB. Exact lowercase headers, no spaces, quotes, extra columns or blank lines. A missing or duplicate case number fails validation. A consistent mapping and comparable scenarios remain your responsibility.

## Run in a release check

Use Node.js 20 or newer. No packages or network connection. Review the example locally before setting a policy.

```sh
node same-call.cjs example.csv
node same-call.cjs example.csv --rule TIG --queue > review.csv
node same-call.cjs before.csv after.csv --rule TI
node same-call.cjs example.csv --max-lost 0 --max-unknown 0
```

Two single-run files join by temporary case number after checking the same sequence 1 through N in each. T, I and G stand for task, interaction and generation. Valid combinations are T, I, G, TI, TG, IG and TIG. The default requires all three. The last command intentionally returns 2 on the fictional example. Exit 1 indicates an invalid argument or file. Exit 0 means the calculation finished within any thresholds supplied. There are no limits by default. A threshold needs a repeatable test suite to support a release decision.

## Reproduce

[STUDY.md](STUDY.md) gives the exact rules, counts, sources, checksums and optional instructions for reconstructing all 5,400 slots and exporting a locally numbered pair. The included histograms and transition tables are sufficient for the following offline checks with Python 3.10+ and Node.js 20+.

```sh
python3 study.py
python3 build.py --check
python3 -m unittest discover -s tests
node tests/check.cjs
```

If reporting a discrepancy, a rule, language, domain and minimal invented rows are enough. Keep original customer records private. Code is [Apache-2.0](LICENSE). See [NOTICE](NOTICE) and [Sierra's MIT license](LICENSE-sierra) for upstream attribution. Built with AI assistance. No vendor endorsement.
