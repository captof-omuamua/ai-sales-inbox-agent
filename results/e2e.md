# End-to-end test (live services)

- Run: 2026-12-08T09:52:47.488Z, 40 replies from the e2e subset of eval/replies.jsonl
- Pass rate (all checks of a message pass): 39/40 = 97.5%
- Category label equals gold: 39/40
- End-to-end latency (insert to ai/processed label): p50 294044 ms, p95 581536 ms (n=39; insert -> ai/processed label seen; resolution is the 30 s poll interval)

## Failures

| id | gold | predicted | failed checks |
|---|---|---|---|
| r038 | other | referral | category matches gold (predicted referral) |
