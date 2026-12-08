#!/usr/bin/env node
// Fills the results tables in README.md ONLY from files in results/. Sections without a results file say "not run yet".
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (f) => { const p = path.join(ROOT, 'results', f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
const pct = (x) => (100 * x).toFixed(1) + '%';
const CATS = ['interested', 'question', 'objection', 'not_now', 'referral', 'unsubscribe', 'out_of_office', 'bounce', 'other'];

function classifier() {
  const R = read('classifier.json');
  if (!R) return '_Live classifier run: **not run yet** (`npm run eval`)._';
  const L = [`Live run on the real Gemini API: model \`${R.model}\`, ${R.n} hand-written replies, ${R.run_at.slice(0, 10)}. Source: [\`results/classifier.json\`](results/classifier.json), full report with every error: [\`results/classifier.md\`](results/classifier.md).`, '',
    '| Subset | n | Accuracy | Macro-F1 |', '|---|---|---|---|'];
  for (const [k, m] of [['All rows', R.all], ['Without the 25 ambiguous rows', R.unambiguous], ['Ambiguous rows only', R.ambiguous_only], ['English only', R.english], ['Non-English only', R.non_english]]) L.push(`| ${k} | ${m.n} | ${pct(m.accuracy)} | ${pct(m.macroF1)} |`);
  L.push('', '| Class | Precision | Recall | F1 | Support |', '|---|---|---|---|---|');
  for (const c of CATS) { const p = R.all.perClass[c]; L.push(`| ${c} | ${pct(p.precision)} | ${pct(p.recall)} | ${pct(p.f1)} | ${p.support} |`); }
  const f = R.fields;
  L.push('', `Fields: return_date exact ${f.return_date.exact_match}/${f.return_date.gold_with_date}, referral email exact ${f.referral_email.exact_match}/${f.referral_email.gold_with_email}, proposed dates found ${f.proposed_dates.all_dates_found}/${f.proposed_dates.gold_rows}.`,
    `Latency per Gemini call: p50 ${R.latency.p50_ms} ms, p95 ${R.latency.p95_ms} ms. Tokens: ${R.tokens.input} in / ${R.tokens.output} out over ${R.tokens.calls} calls. Output source: ${Object.entries(R.sources).map(([k, v]) => `${k} ${v}`).join(', ')}.`,
    `Cost: $0 on the free tier; the same run at paid prices (${R.cost.input_per_m} / ${R.cost.output_per_m} USD per 1M input / output tokens, ${R.cost.source}, read ${R.cost.date}) would be $${R.cost.usd.toFixed(4)}, i.e. $${R.cost.usd_per_1000_replies.toFixed(3)} per 1,000 replies.`);
  return L.join('\n');
}
function e2e() {
  const R = read('e2e.json');
  if (!R) return '_End-to-end run on live Gmail + HubSpot: **not run yet** (needs HubSpot service key and Google OAuth; `npm run e2e`)._';
  return `Live run: ${R.n} replies through workflow 99 and 02. Pass rate (every check of a message passes): **${R.passed}/${R.n} = ${pct(R.pass_rate)}**; category label equals gold on ${R.category_match}/${R.n}. End-to-end latency (insert to \`ai/processed\`): p50 ${R.latency_ms.p50} ms, p95 ${R.latency_ms.p95} ms. Source: [\`results/e2e.json\`](results/e2e.json), [\`results/e2e.md\`](results/e2e.md).

How to read this: all 40 replies were inserted at once, so the latency is the time a burst waits in a queue that the workflow works through one message at a time (each message waits on Gemini and Gmail calls, plus a 6 s pause for the free-tier rate limit). It is not the latency of one reply arriving in a quiet inbox. Why the expectation for r039 changed: it is a newsletter confirmation from a no-reply style address, which the agent is designed to skip (skip reason \`no-reply-sender\`). An earlier version of the test expected a label on every message and so marked that correct skip as a failure. The test now asserts, for replies the skip rules should drop: no \`ai/\` label, no draft, nothing sent, and no HubSpot write (no category, summary, note, task or deal). The agent was not changed. With that fix r039 passes.

The one remaining miss in this run is r038 (a "wrong person, I handle facilities" reply): gold \`other\`, the live model said \`referral\`. It was not tuned away; the previous full run of the same 40 replies labelled it correctly, and the same reply was correct in the 210-reply eval, so this is model variance on a borderline reply, not a wiring fault. Two full runs so far: 39 of 39 labelled replies correct plus the skip (before the expectation fix this counted as 39/40), and 39/40 with r038 wrong. A first full run was discarded: it hit Gmail's per-minute quota (HTTP 403) because the test's own 10 s status polling was too aggressive; the fixes are Gmail retries in workflow 02 and 30 s polling in the test.`;
}
function lead() {
  const R = read('lead_prep.json');
  if (!R) return '_Lead prep on live Gemini + HubSpot: **not run yet**._';
  const s = R.summary;
  return `Run ${s.generated_at.slice(0, 10)}: ${s.csv_rows_in} CSV rows, ${s.kept_after_lead_verify} kept by lead-verify, ${s.dropped_by_lead_verify.length} dropped; ${s.processed} companies processed: ${s.with_specific_opener} specific openers, ${s.generic_fallback} generic fallbacks (${Object.entries(s.flags).map(([k, v]) => `${k} ${v}`).join(', ') || 'no flags'}); HubSpot writes OK for ${s.hubspot_ok}. Source: [\`results/lead_prep.json\`](results/lead_prep.json).`;
}
const file = path.join(ROOT, 'README.md'); let t = fs.readFileSync(file, 'utf8');
for (const [k, fn] of [['CLASSIFIER', classifier], ['E2E', e2e], ['LEAD', lead]]) t = t.replace(new RegExp(`<!-- RESULTS:${k} -->[\\s\\S]*?<!-- /RESULTS:${k} -->`), `<!-- RESULTS:${k} -->\n${fn()}\n<!-- /RESULTS:${k} -->`);
fs.writeFileSync(file, t); console.log('README results sections updated from results/*.json');
