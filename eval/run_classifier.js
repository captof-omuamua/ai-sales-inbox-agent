#!/usr/bin/env node
/*
 * Runs the exact classifier prompt/schema/validate/retry/fallback logic of workflow 02 (src/*.js) against Gemini.
 *   node eval/run_classifier.js [--dry-run] [--model gemini-3.5-flash-lite] [--rpm 10] [--limit N] [--ids r001,r002]
 * Responses are cached in eval/cache by input hash (reruns are free). The API key is read from the secrets file at run time,
 * sent in the x-goog-api-key header, and never printed. --dry-run uses clearly marked stub responses and writes
 * results/classifier.dryrun.* only (never results/classifier.json).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { loadSecrets } = require('../scripts/lib');
const { validateClassification, parseJsonLoose, CATEGORIES } = require('../src/schema');
const P = require('../src/prompts');
const { rulesClassify } = require('../src/rules');
const { parseDateText } = require('../src/dates');
const { bodyForModel, extractBounceRecipient, isBounceSender, addrOf } = require('../src/email');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const DRY = flag('--dry-run');
const MODEL = opt('--model', 'gemini-3.5-flash-lite'); // pinned, not a -latest alias
const RPM = Number(opt('--rpm', '10'));
const THINKING_LEVEL = 'minimal'; // same as Config.thinking_level in workflow 02
const PRICE = { input: 0.30, output: 2.50, source: 'https://aistudio.google.com/docs/pricing (gemini-3.5-flash-lite, paid tier, per 1M tokens, standard)', date: '2026-12-08' };
const CACHE = path.join(__dirname, 'cache'); fs.mkdirSync(CACHE, { recursive: true });
const OUT = path.join(ROOT, 'results'); fs.mkdirSync(OUT, { recursive: true });

let rows = fs.readFileSync(path.join(__dirname, 'replies.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
if (opt('--ids')) { const s = new Set(opt('--ids').split(',')); rows = rows.filter((r) => s.has(r.id)); }
if (opt('--limit')) rows = rows.slice(0, Number(opt('--limit')));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastCall = 0; let minGap = 60000 / RPM;
async function pace() { const w = lastCall + minGap - Date.now(); if (w > 0) await sleep(w); lastCall = Date.now(); }

function stub(row) { // DRY RUN ONLY: not a model output
  return { candidates: [{ content: { parts: [{ text: JSON.stringify({ category: 'other', confidence: 0.5, summary: '[DRY-RUN STUB] not a model output', referral: { name: null, email: null }, return_date: null, proposed_times: [], question: null }) }] } }], usageMetadata: { promptTokenCount: 0, candidatesTokenCount: 0, totalTokenCount: 0 } };
}

async function callGemini(body, key) {
  const h = crypto.createHash('sha256').update(JSON.stringify({ MODEL, body })).digest('hex');
  const f = path.join(CACHE, h + '.json');
  if (!DRY && fs.existsSync(f)) return { ...JSON.parse(fs.readFileSync(f, 'utf8')), cached: true };
  if (DRY) return { resp: stub(), latency: 0, cached: false, dry: true };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  for (let attempt = 0; attempt < 8; attempt++) {
    await pace();
    const t = Date.now();
    let r; let txt;
    try { r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: AbortSignal.timeout(90000) }); txt = await r.text(); } catch (e) { await sleep(3000 * (attempt + 1)); continue; }
    const latency = Date.now() - t;
    if (r.status === 429 || r.status >= 500) {
      let wait = 5000 * 2 ** attempt;
      const m = txt.match(/"retryDelay":\s*"(\d+(?:\.\d+)?)s"/); if (m) wait = Math.max(wait, Math.ceil(Number(m[1]) * 1000) + 500);
      if (/PerDay|per day|daily/i.test(txt) && /quota/i.test(txt)) throw new Error('daily quota exhausted (429): ' + txt.slice(0, 200));
      if (r.status === 429) minGap = Math.min(minGap * 1.5, 30000); // slow down for the rest of the run
      console.error(`  ${r.status} from Gemini, waiting ${Math.round(wait / 1000)}s (attempt ${attempt + 1})`);
      await sleep(wait); continue;
    }
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${txt.slice(0, 300)}`);
    const out = { resp: JSON.parse(txt), latency };
    fs.writeFileSync(f, JSON.stringify(out));
    return { ...out, cached: false };
  }
  throw new Error('giving up after repeated 429/5xx');
}

async function classify(row, key) {
  const rec = new Date(row.received_at); const receivedDate = rec.toISOString().slice(0, 10);
  const weekday = new Date(receivedDate + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const msg = { from: addrOf(`${row.from_name} <${row.from_email}>`), subject: row.subject, body: bodyForModel(row.body, 3500), headers: {} };
  const user = P.classifierUserPrompt({ receivedDate, receivedWeekday: weekday, fromName: row.from_name, fromEmail: row.from_email, subject: row.subject, body: msg.body });
  const body1 = P.geminiRequest(P.CLASSIFIER_SYSTEM, user, { thinkingLevel: THINKING_LEVEL });
  const rec1 = { latency: 0, usage: { input: 0, output: 0 }, calls: 0, cachedCalls: 0 };
  const track = (c) => { rec1.latency += c.latency || 0; const u = P.geminiUsage(c.resp); rec1.usage.input += u.input; rec1.usage.output += u.output; rec1.calls++; if (c.cached) rec1.cachedCalls++; };
  let raw = null; let errs = [];
  try {
    const c1 = await callGemini(body1, key); track(c1); raw = P.geminiText(c1.resp);
    const v = validateClassification(parseJsonLoose(raw));
    if (v.ok) return { ...rec1, cls: v.value, source: DRY ? 'dry-stub' : 'llm', retried: false };
    errs = v.errors;
  } catch (e) { if (/daily quota/.test(e.message)) throw e; errs = [String(e.message).slice(0, 200)]; console.error('  ' + row.id + ': ' + errs[0]); }
  // one retry with the repair prompt, exactly like workflow 02
  const body2 = JSON.parse(JSON.stringify(body1));
  body2.contents.push({ role: 'model', parts: [{ text: String(raw || '{}').slice(0, 1500) }] });
  body2.contents.push({ role: 'user', parts: [{ text: P.classifierRepairPrompt(raw || '(no output)', errs) }] });
  try {
    const c2 = await callGemini(body2, key); track(c2);
    const v2 = validateClassification(parseJsonLoose(P.geminiText(c2.resp)));
    if (v2.ok) return { ...rec1, cls: v2.value, source: DRY ? 'dry-stub' : 'llm-retry', retried: true, firstErrors: errs };
    errs = errs.concat(v2.errors);
  } catch (e) { if (/daily quota/.test(e.message)) throw e; errs.push(String(e.message).slice(0, 200)); }
  return { ...rec1, cls: rulesClassify(msg, receivedDate, parseDateText), source: 'rules', retried: true, firstErrors: errs };
}

// ------------------------------------------------------------------ metrics
function prf(tp, fp, fn) { const p = tp + fp ? tp / (tp + fp) : 0; const r = tp + fn ? tp / (tp + fn) : 0; return { precision: p, recall: r, f1: p + r ? (2 * p * r) / (p + r) : 0, support: tp + fn }; }
function metrics(items) {
  const conf = Object.fromEntries(CATEGORIES.map((g) => [g, Object.fromEntries(CATEGORIES.map((p) => [p, 0]))]));
  for (const it of items) conf[it.gold][it.pred]++;
  const per = {}; let correct = 0;
  for (const c of CATEGORIES) {
    const tp = conf[c][c]; const fn = CATEGORIES.reduce((a, p) => a + (p === c ? 0 : conf[c][p]), 0); const fp = CATEGORIES.reduce((a, g) => a + (g === c ? 0 : conf[g][c]), 0);
    per[c] = prf(tp, fp, fn); correct += tp;
  }
  const present = CATEGORIES.filter((c) => per[c].support > 0);
  return { n: items.length, accuracy: items.length ? correct / items.length : 0, macroF1: present.reduce((a, c) => a + per[c].f1, 0) / (present.length || 1), perClass: per, confusion: conf };
}
const pct = (x) => (100 * x).toFixed(1) + '%';
const q = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };

function fieldMetrics(res) {
  const f = {};
  const oo = res.filter((r) => r.row.gold.category === 'out_of_office' || r.row.gold.category === 'not_now');
  const wd = oo.filter((r) => r.row.gold.return_date);
  f.return_date = { gold_with_date: wd.length, exact_match: wd.filter((r) => r.cls.return_date === r.row.gold.return_date).length, gold_without_date: oo.length - wd.length, correctly_null: oo.filter((r) => !r.row.gold.return_date && !r.cls.return_date).length };
  const rf = res.filter((r) => r.row.gold.referral && r.row.gold.referral.email);
  f.referral_email = { gold_with_email: rf.length, exact_match: rf.filter((r) => (r.cls.referral.email || '') === r.row.gold.referral.email.toLowerCase()).length };
  const pd = res.filter((r) => r.row.gold.proposed_dates.length);
  f.proposed_dates = { gold_rows: pd.length, all_dates_found: pd.filter((r) => r.row.gold.proposed_dates.every((d) => r.cls.proposed_times.some((t) => t.startsWith(d)))).length };
  const bn = res.filter((r) => r.row.gold.failed_recipient);
  f.bounce_recipient_rules = { gold_rows: bn.length, exact_match: bn.filter((r) => extractBounceRecipient(r.row.body) === r.row.gold.failed_recipient.toLowerCase()).length };
  const hq = res.filter((r) => r.row.gold.category === 'question');
  f.question_field = { question_rows: hq.length, with_question_text: hq.filter((r) => r.cls.question).length };
  return f;
}

function md(R) {
  const L = [];
  L.push(`# Classifier evaluation${R.dry_run ? ' (DRY RUN - STUB RESPONSES, NOT RESULTS)' : ''}`, '');
  if (R.dry_run) L.push('> Stub responses, never a model output. These numbers say nothing about quality.', '');
  L.push(`- Model: \`${R.model}\` (pinned id), prompt \`${R.prompt_version}\`, thinking level ${R.thinking_level}, temperature 0`, `- Set: ${R.n} hand-written replies (\`eval/replies.jsonl\`), ${R.n_ambiguous} flagged ambiguous (see \`eval/LABELING.md\`)`, `- Run: ${R.run_at}, command: \`${R.command}\``, '');
  L.push('## Headline', '', '| Subset | n | Accuracy | Macro-F1 |', '|---|---|---|---|');
  for (const [k, m] of [['All rows', R.all], ['Without ambiguous rows', R.unambiguous], ['Ambiguous rows only', R.ambiguous_only], ['English only', R.english], ['Non-English only', R.non_english]]) L.push(`| ${k} | ${m.n} | ${pct(m.accuracy)} | ${pct(m.macroF1)} |`);
  L.push('', `Ambiguous rows scored leniently (prediction equal to gold or to the listed alternative category): ${pct(R.lenient_accuracy_all)} on all rows.`, '');
  L.push('## Per-class (all rows)', '', '| Class | Precision | Recall | F1 | Support |', '|---|---|---|---|---|');
  for (const c of CATEGORIES) { const p = R.all.perClass[c]; L.push(`| ${c} | ${pct(p.precision)} | ${pct(p.recall)} | ${pct(p.f1)} | ${p.support} |`); }
  L.push('', '## Per-class (without ambiguous rows)', '', '| Class | Precision | Recall | F1 | Support |', '|---|---|---|---|---|');
  for (const c of CATEGORIES) { const p = R.unambiguous.perClass[c]; L.push(`| ${c} | ${pct(p.precision)} | ${pct(p.recall)} | ${pct(p.f1)} | ${p.support} |`); }
  L.push('', '## Confusion matrix (all rows; rows = gold, columns = predicted)', '', '| gold \\ pred | ' + CATEGORIES.join(' | ') + ' |', '|---|' + CATEGORIES.map(() => '---').join('|') + '|');
  for (const g of CATEGORIES) L.push(`| ${g} | ` + CATEGORIES.map((p) => R.all.confusion[g][p] || '.').join(' | ') + ' |');
  const f = R.fields;
  L.push('', '## Extracted fields', '', `- return_date exact match: ${f.return_date.exact_match}/${f.return_date.gold_with_date} rows with a gold date; correctly null: ${f.return_date.correctly_null}/${f.return_date.gold_without_date}`, `- referral email exact match: ${f.referral_email.exact_match}/${f.referral_email.gold_with_email}`, `- proposed dates all found: ${f.proposed_dates.all_dates_found}/${f.proposed_dates.gold_rows}`, `- question text present on question rows: ${f.question_field.with_question_text}/${f.question_field.question_rows}`, `- bounce failed-recipient parser (rules, no LLM): ${f.bounce_recipient_rules.exact_match}/${f.bounce_recipient_rules.gold_rows}`);
  L.push('', '## Reliability, latency, tokens, cost', '');
  L.push(`- Output source: ${Object.entries(R.sources).map(([k, v]) => `${k} ${v}`).join(', ')} (rules = both LLM attempts failed validation or the API failed)`);
  L.push(`- Latency per API call (live calls only, n=${R.latency.live_calls}): p50 ${R.latency.p50_ms} ms, p95 ${R.latency.p95_ms} ms`);
  L.push(`- Tokens: ${R.tokens.input} input, ${R.tokens.output} output (${R.tokens.calls} calls)`);
  L.push(`- Cost of this run on the free tier: $0. At paid-tier prices (${R.cost.input_per_m} in / ${R.cost.output_per_m} out per 1M tokens): $${R.cost.usd.toFixed(4)} (${R.cost.usd_per_1000_replies.toFixed(3)} per 1,000 replies). Source: ${R.cost.source}, read ${R.cost.date}.`);
  L.push('', `## Every error (${R.errors.length})`, '', '| id | gold | predicted | conf | ambiguous | source | summary |', '|---|---|---|---|---|---|---|');
  for (const e of R.errors) L.push(`| ${e.id} | ${e.gold} | ${e.pred} | ${e.confidence} | ${e.ambiguous ? 'yes (alt: ' + e.alt + ')' : 'no'} | ${e.source} | ${String(e.summary).replace(/\|/g, '/').slice(0, 110)} |`);
  return L.join('\n') + '\n';
}

(async () => {
  const key = loadSecrets().GEMINI_API_KEY;
  if (!DRY && !key) { console.error('GEMINI_API_KEY is empty in the secrets file; use --dry-run or fill it in.'); process.exit(1); }
  const res = [];
  let i = 0;
  for (const row of rows) {
    i++;
    const r = await classify(row, key);
    res.push({ row, ...r });
    if (i % 10 === 0 || i === rows.length) console.log(`  ${i}/${rows.length} done`);
  }
  const items = (arr) => arr.map((r) => ({ gold: r.row.gold.category, pred: r.cls.category }));
  const un = res.filter((r) => !r.row.ambiguous); const am = res.filter((r) => r.row.ambiguous);
  const live = res.filter((r) => r.cachedCalls < r.calls);
  const lat = []; // per-call latency is stored in cache; per-row sum / calls approximates the call latency for single-call rows
  for (const r of res) if (r.calls && !r.cachedCalls) lat.push(r.latency / r.calls);
  const cachedLat = []; for (const r of res) if (r.calls && r.cachedCalls === r.calls) cachedLat.push(r.latency / r.calls);
  const latAll = lat.concat(cachedLat); // latency was recorded when the response was first fetched
  const tokens = res.reduce((a, r) => ({ input: a.input + r.usage.input, output: a.output + r.usage.output, calls: a.calls + r.calls }), { input: 0, output: 0, calls: 0 });
  const usd = (tokens.input * PRICE.input + tokens.output * PRICE.output) / 1e6;
  const R = {
    dry_run: DRY, model: MODEL, prompt_version: P.PROMPT_VERSION, thinking_level: THINKING_LEVEL, run_at: new Date().toISOString(), command: 'node eval/run_classifier.js ' + args.join(' '),
    n: res.length, n_ambiguous: am.length,
    all: metrics(items(res)), unambiguous: metrics(items(un)), ambiguous_only: metrics(items(am)),
    english: metrics(items(res.filter((r) => r.row.lang === 'en'))), non_english: metrics(items(res.filter((r) => r.row.lang !== 'en'))),
    lenient_accuracy_all: res.filter((r) => r.cls.category === r.row.gold.category || (r.row.ambiguous && r.cls.category === r.row.alt_category)).length / res.length,
    fields: fieldMetrics(res),
    sources: res.reduce((a, r) => ((a[r.source] = (a[r.source] || 0) + 1), a), {}),
    latency: { live_calls: latAll.length, p50_ms: q(latAll, 0.5) && Math.round(q(latAll, 0.5)), p95_ms: q(latAll, 0.95) && Math.round(q(latAll, 0.95)), note: 'per-call latency recorded at first fetch (cache stores it)' },
    tokens, cost: { input_per_m: PRICE.input, output_per_m: PRICE.output, usd, usd_per_1000_replies: usd / res.length * 1000, source: PRICE.source, date: PRICE.date, free_tier_cost_usd: 0 },
    errors: res.filter((r) => r.cls.category !== r.row.gold.category).map((r) => ({ id: r.row.id, gold: r.row.gold.category, pred: r.cls.category, confidence: r.cls.confidence, ambiguous: r.row.ambiguous, alt: r.row.alt_category, source: r.source, summary: r.cls.summary })),
    rows: res.map((r) => ({ id: r.row.id, gold: r.row.gold.category, pred: r.cls.category, confidence: r.cls.confidence, source: r.source, retried: r.retried, return_date: r.cls.return_date, referral: r.cls.referral, proposed_times: r.cls.proposed_times })),
  };
  const base = DRY ? 'classifier.dryrun' : 'classifier';
  fs.writeFileSync(path.join(OUT, base + '.json'), JSON.stringify(R, null, 2));
  fs.writeFileSync(path.join(OUT, base + '.md'), md(R));
  console.log(`wrote results/${base}.json and .md  accuracy ${pct(R.all.accuracy)} macro-F1 ${pct(R.all.macroF1)} (${DRY ? 'DRY RUN, stub' : 'live'})`);
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
