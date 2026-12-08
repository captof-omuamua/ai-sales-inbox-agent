# Classifier evaluation (DRY RUN - STUB RESPONSES, NOT RESULTS)

> Stub responses, never a model output. These numbers say nothing about quality.

- Model: `gemini-3.5-flash-lite` (pinned id), prompt `cls-v1`, thinking budget 0, temperature 0
- Set: 210 hand-written replies (`eval/replies.jsonl`), 25 flagged ambiguous (see `eval/LABELING.md`)
- Run: 2026-12-08T04:33:43.832Z, command: `node eval/run_classifier.js --dry-run`

## Headline

| Subset | n | Accuracy | Macro-F1 |
|---|---|---|---|
| All rows | 210 | 11.9% | 2.4% |
| Without ambiguous rows | 185 | 10.3% | 2.1% |
| Ambiguous rows only | 25 | 24.0% | 4.3% |
| English only | 176 | 13.1% | 2.6% |
| Non-English only | 34 | 5.9% | 1.4% |

Ambiguous rows scored leniently (prediction equal to gold or to the listed alternative category): 16.2% on all rows.

## Per-class (all rows)

| Class | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| interested | 0.0% | 0.0% | 0.0% | 37 |
| question | 0.0% | 0.0% | 0.0% | 32 |
| objection | 0.0% | 0.0% | 0.0% | 25 |
| not_now | 0.0% | 0.0% | 0.0% | 25 |
| referral | 0.0% | 0.0% | 0.0% | 18 |
| unsubscribe | 0.0% | 0.0% | 0.0% | 18 |
| out_of_office | 0.0% | 0.0% | 0.0% | 18 |
| bounce | 0.0% | 0.0% | 0.0% | 12 |
| other | 11.9% | 100.0% | 21.3% | 25 |

## Per-class (without ambiguous rows)

| Class | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| interested | 0.0% | 0.0% | 0.0% | 34 |
| question | 0.0% | 0.0% | 0.0% | 30 |
| objection | 0.0% | 0.0% | 0.0% | 22 |
| not_now | 0.0% | 0.0% | 0.0% | 20 |
| referral | 0.0% | 0.0% | 0.0% | 16 |
| unsubscribe | 0.0% | 0.0% | 0.0% | 17 |
| out_of_office | 0.0% | 0.0% | 0.0% | 17 |
| bounce | 0.0% | 0.0% | 0.0% | 10 |
| other | 10.3% | 100.0% | 18.6% | 19 |

## Confusion matrix (all rows; rows = gold, columns = predicted)

| gold \ pred | interested | question | objection | not_now | referral | unsubscribe | out_of_office | bounce | other |
|---|---|---|---|---|---|---|---|---|---|
| interested | . | . | . | . | . | . | . | . | 37 |
| question | . | . | . | . | . | . | . | . | 32 |
| objection | . | . | . | . | . | . | . | . | 25 |
| not_now | . | . | . | . | . | . | . | . | 25 |
| referral | . | . | . | . | . | . | . | . | 18 |
| unsubscribe | . | . | . | . | . | . | . | . | 18 |
| out_of_office | . | . | . | . | . | . | . | . | 18 |
| bounce | . | . | . | . | . | . | . | . | 12 |
| other | . | . | . | . | . | . | . | . | 25 |

## Extracted fields

- return_date exact match: 0/34 rows with a gold date; correctly null: 9/9
- referral email exact match: 0/18
- proposed dates all found: 0/22
- question text present on question rows: 0/32
- bounce failed-recipient parser (rules, no LLM): 12/12

## Reliability, latency, tokens, cost

- Output source: dry-stub 210 (rules = both LLM attempts failed validation or the API failed)
- Latency per API call (live calls only, n=210): p50 0 ms, p95 0 ms
- Tokens: 0 input, 0 output (210 calls)
- Cost of this run on the free tier: $0. At paid-tier prices (0.3 in / 2.5 out per 1M tokens): $0.0000 (0.000 per 1,000 replies). Source: https://aistudio.google.com/docs/pricing (gemini-3.5-flash-lite, paid tier, per 1M tokens, standard), read 2026-12-08.

## Every error (185)

| id | gold | predicted | conf | ambiguous | source | summary |
|---|---|---|---|---|---|---|
| r001 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r002 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r003 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r004 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r005 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r006 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r007 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r008 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r009 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r010 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r011 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r012 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r013 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r014 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r015 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r016 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r017 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r018 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r019 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r020 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r021 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r022 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r023 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r024 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r025 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r026 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r027 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r028 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r029 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r030 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r031 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r032 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r033 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r034 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r035 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r036 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r041 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r042 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r043 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r044 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r045 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r046 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r047 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r048 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r049 | interested | other | 0.5 | yes (alt: question) | dry-stub | [DRY-RUN STUB] not a model output |
| r050 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r051 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r052 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r053 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r054 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r055 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r056 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r057 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r058 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r059 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r060 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r061 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r062 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r063 | objection | other | 0.5 | yes (alt: question) | dry-stub | [DRY-RUN STUB] not a model output |
| r064 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r065 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r066 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r067 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r068 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r069 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r070 | not_now | other | 0.5 | yes (alt: other) | dry-stub | [DRY-RUN STUB] not a model output |
| r071 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r072 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r073 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r074 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r075 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r076 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r077 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r078 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r079 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r080 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r081 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r082 | out_of_office | other | 0.5 | yes (alt: other) | dry-stub | [DRY-RUN STUB] not a model output |
| r083 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r084 | bounce | other | 0.5 | yes (alt: other) | dry-stub | [DRY-RUN STUB] not a model output |
| r085 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r091 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r092 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r093 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r094 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r095 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r096 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r097 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r098 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r099 | interested | other | 0.5 | yes (alt: question) | dry-stub | [DRY-RUN STUB] not a model output |
| r100 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r101 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r102 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r103 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r104 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r105 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r106 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r107 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r108 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r109 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r110 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r111 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r112 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r113 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r114 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r115 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r116 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r117 | objection | other | 0.5 | yes (alt: question) | dry-stub | [DRY-RUN STUB] not a model output |
| r118 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r119 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r120 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r121 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r122 | not_now | other | 0.5 | yes (alt: other) | dry-stub | [DRY-RUN STUB] not a model output |
| r123 | not_now | other | 0.5 | yes (alt: other) | dry-stub | [DRY-RUN STUB] not a model output |
| r124 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r125 | not_now | other | 0.5 | yes (alt: other) | dry-stub | [DRY-RUN STUB] not a model output |
| r126 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r127 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r128 | referral | other | 0.5 | yes (alt: other) | dry-stub | [DRY-RUN STUB] not a model output |
| r129 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r130 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r131 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r132 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r133 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r134 | unsubscribe | other | 0.5 | yes (alt: objection) | dry-stub | [DRY-RUN STUB] not a model output |
| r135 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r136 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r137 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r138 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r139 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r140 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r141 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r142 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r143 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r151 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r152 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r153 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r154 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r155 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r156 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r157 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r158 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r159 | interested | other | 0.5 | yes (alt: question) | dry-stub | [DRY-RUN STUB] not a model output |
| r160 | interested | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r161 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r162 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r163 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r164 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r165 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r166 | question | other | 0.5 | yes (alt: interested) | dry-stub | [DRY-RUN STUB] not a model output |
| r167 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r168 | question | other | 0.5 | yes (alt: objection) | dry-stub | [DRY-RUN STUB] not a model output |
| r169 | question | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r170 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r171 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r172 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r173 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r174 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r175 | objection | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r176 | objection | other | 0.5 | yes (alt: not_now) | dry-stub | [DRY-RUN STUB] not a model output |
| r177 | not_now | other | 0.5 | yes (alt: interested) | dry-stub | [DRY-RUN STUB] not a model output |
| r178 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r179 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r180 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r181 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r182 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r183 | not_now | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r184 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r185 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r186 | referral | other | 0.5 | yes (alt: other) | dry-stub | [DRY-RUN STUB] not a model output |
| r187 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r188 | referral | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r189 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r190 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r191 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r192 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r193 | unsubscribe | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r194 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r195 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r196 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r197 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r198 | out_of_office | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r199 | bounce | other | 0.5 | yes (alt: other) | dry-stub | [DRY-RUN STUB] not a model output |
| r200 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
| r201 | bounce | other | 0.5 | no | dry-stub | [DRY-RUN STUB] not a model output |
