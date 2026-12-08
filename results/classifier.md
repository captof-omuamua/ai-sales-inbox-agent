# Classifier evaluation

- Model: `gemini-3.5-flash-lite` (pinned id), prompt `cls-v1`, thinking level minimal, temperature 0
- Set: 210 hand-written replies (`eval/replies.jsonl`), 25 flagged ambiguous (see `eval/LABELING.md`)
- Run: 2026-12-08T05:05:27.525Z, command: `node eval/run_classifier.js --rpm 10`

## Headline

| Subset | n | Accuracy | Macro-F1 |
|---|---|---|---|
| All rows | 210 | 97.6% | 97.5% |
| Without ambiguous rows | 185 | 99.5% | 99.4% |
| Ambiguous rows only | 25 | 84.0% | 84.4% |
| English only | 176 | 97.2% | 97.2% |
| Non-English only | 34 | 100.0% | 100.0% |

Ambiguous rows scored leniently (prediction equal to gold or to the listed alternative category): 99.0% on all rows.

## Per-class (all rows)

| Class | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| interested | 97.3% | 97.3% | 97.3% | 37 |
| question | 97.0% | 100.0% | 98.5% | 32 |
| objection | 100.0% | 100.0% | 100.0% | 25 |
| not_now | 100.0% | 100.0% | 100.0% | 25 |
| referral | 100.0% | 100.0% | 100.0% | 18 |
| unsubscribe | 90.0% | 100.0% | 94.7% | 18 |
| out_of_office | 100.0% | 100.0% | 100.0% | 18 |
| bounce | 92.3% | 100.0% | 96.0% | 12 |
| other | 100.0% | 84.0% | 91.3% | 25 |

## Per-class (without ambiguous rows)

| Class | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| interested | 100.0% | 100.0% | 100.0% | 34 |
| question | 100.0% | 100.0% | 100.0% | 30 |
| objection | 100.0% | 100.0% | 100.0% | 22 |
| not_now | 100.0% | 100.0% | 100.0% | 20 |
| referral | 100.0% | 100.0% | 100.0% | 16 |
| unsubscribe | 94.4% | 100.0% | 97.1% | 17 |
| out_of_office | 100.0% | 100.0% | 100.0% | 17 |
| bounce | 100.0% | 100.0% | 100.0% | 10 |
| other | 100.0% | 94.7% | 97.3% | 19 |

## Confusion matrix (all rows; rows = gold, columns = predicted)

| gold \ pred | interested | question | objection | not_now | referral | unsubscribe | out_of_office | bounce | other |
|---|---|---|---|---|---|---|---|---|---|
| interested | 36 | 1 | . | . | . | . | . | . | . |
| question | . | 32 | . | . | . | . | . | . | . |
| objection | . | . | 25 | . | . | . | . | . | . |
| not_now | . | . | . | 25 | . | . | . | . | . |
| referral | . | . | . | . | 18 | . | . | . | . |
| unsubscribe | . | . | . | . | . | 18 | . | . | . |
| out_of_office | . | . | . | . | . | . | 18 | . | . |
| bounce | . | . | . | . | . | . | . | 12 | . |
| other | 1 | . | . | . | . | 2 | . | 1 | 21 |

## Extracted fields

- return_date exact match: 33/34 rows with a gold date; correctly null: 8/9
- referral email exact match: 18/18
- proposed dates all found: 21/22
- question text present on question rows: 32/32
- bounce failed-recipient parser (rules, no LLM): 12/12

## Reliability, latency, tokens, cost

- Output source: llm 210 (rules = both LLM attempts failed validation or the API failed)
- Latency per API call (live calls only, n=210): p50 2125 ms, p95 9582 ms
- Tokens: 189898 input, 15461 output (210 calls)
- Cost of this run on the free tier: $0. At paid-tier prices (0.3 in / 2.5 out per 1M tokens): $0.0956 (0.455 per 1,000 replies). Source: https://aistudio.google.com/docs/pricing (gemini-3.5-flash-lite, paid tier, per 1M tokens, standard), read 2026-12-08.

## Every error (5)

| id | gold | predicted | conf | ambiguous | source | summary |
|---|---|---|---|---|---|---|
| r088 | other | unsubscribe | 0.95 | no | llm | The sender alleges trademark infringement regarding outreach materials and threatens legal action. |
| r145 | other | bounce | 1 | yes (alt: out_of_office) | llm | The email was a delivery failure notification stating the message could not be processed and directing us to a |
| r149 | other | interested | 0.9 | yes (alt: interested) | llm | The sender is interested and asks if we are hiring a freelancer or want to partner on a project through their  |
| r159 | interested | question | 0.95 | yes (alt: question) | llm | The sender is intrigued but wants to see a rough pricing range before committing to a call. |
| r204 | other | unsubscribe | 0.9 | yes (alt: unsubscribe) | llm | The sender asks who we are and states they did not sign up for anything, expressing annoyance typical of an un |
