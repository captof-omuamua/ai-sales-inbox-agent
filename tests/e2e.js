#!/usr/bin/env node
/*
 * End-to-end test on the REAL services (needs: n8n running with workflows 02 and 99 active, HubSpot + Google credentials connected).
 *   1. pre-creates HubSpot contacts for the 40 "e2e" replies of eval/replies.jsonl
 *   2. inserts the replies into the demo INBOX through workflow 99 (users.messages.insert)
 *   3. waits for workflow 02 to label them ai/processed, then verifies Gmail labels + drafts and HubSpot properties, notes, tasks, deals
 *   4. writes results/e2e.json and results/e2e.md (pass rate, end-to-end latency p50/p95)
 *   node tests/e2e.js [--timeout-min 15] [--limit N]      cleanup afterwards: node scripts/cleanup.js
 */
const fs = require('fs');
const path = require('path');
const { loadSecrets, loadEnv, ROOT } = require('../scripts/lib');
const { decide } = require('../src/routing');
const { skipDecision } = require('../src/email');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const TIMEOUT = Number(opt('--timeout-min', '15')) * 60000;
const HS = 'https://api.hubapi.com';
const base = `http://localhost:${loadEnv().N8N_PORT || 5679}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };

(async () => {
  const token = loadSecrets().HUBSPOT_TOKEN;
  if (!token) { console.error('HUBSPOT_TOKEN is empty: the end-to-end test needs the live services. Nothing was run.'); process.exit(2); }
  const hs = async (m, p, b) => { const r = await fetch(HS + p, { method: m, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); return { status: r.status, data: t ? JSON.parse(t) : null }; };
  let rows = fs.readFileSync(path.join(ROOT, 'eval', 'replies.jsonl'), 'utf8').trim().split('\n').map(JSON.parse).filter((r) => r.tags.includes('e2e'));
  if (opt('--limit')) rows = rows.slice(0, Number(opt('--limit')));
  // 1. contacts (a bounce is attributed to the failed recipient, so that address is the contact)
  const contactEmail = (r) => (r.gold.category === 'bounce' && r.gold.failed_recipient ? r.gold.failed_recipient : r.from_email).toLowerCase();
  // Replies the agent is DESIGNED to skip (no-reply style senders, bulk or machine-generated mail) must produce: no label, no draft, no HubSpot write.
  const expectSkip = (r) => { const d = skipDecision({ from: { email: r.from_email.toLowerCase() }, headers: {}, labelIds: ['INBOX', 'UNREAD'], id: null }, [], null); return d.skip ? d.reason : null; };
  const contacts = rows.map((r) => ({ id: r.id, email: contactEmail(r), name: r.from_name }));
  const up = await hs('POST', '/crm/v3/objects/contacts/batch/upsert', { inputs: contacts.map((c) => ({ idProperty: 'email', id: c.email, properties: { email: c.email, firstname: c.name.split(' ')[0], lastname: c.name.split(' ').slice(1).join(' ') || 'Test', company: 'E2E Test Co' } })) });
  if (up.status >= 300) { console.error('contact upsert failed', up.status, JSON.stringify(up.data).slice(0, 300)); process.exit(1); }
  const statePath = path.join(ROOT, 'out', 'e2e-state.json'); fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const extraEmails = rows.filter((r) => r.gold.referral && r.gold.referral.email).map((r) => r.gold.referral.email.toLowerCase());
  const state = { startedAt: new Date().toISOString(), contacts, extraEmails, gmailIds: [], threadIds: [] };
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
  console.log(`pre-created ${contacts.length} HubSpot contacts`);
  // 2. insert
  const ins = {};
  for (let i = 0; i < rows.length; i += 8) {
    const batch = rows.slice(i, i + 8);
    const r = await fetch(base + '/webhook/test-feed', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: batch.map((x) => ({ id: x.id, from_name: x.from_name, from_email: x.from_email, subject: x.subject, body: x.body, headers: x.gold.category === 'out_of_office' && /auto/i.test((x.tags || []).join()) ? { 'Auto-Submitted': 'auto-replied' } : {} })) }) });
    if (!r.ok) { console.error('feeder failed', r.status, (await r.text()).slice(0, 300)); process.exit(1); }
    const j = await r.json(); for (const m of (Array.isArray(j) ? j[0] : j).inserted) { ins[m.eval_id] = m; if (m.gmail_id) { state.gmailIds.push(m.gmail_id); state.threadIds.push(m.thread_id); } }
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
  }
  const bad = rows.filter((r) => !ins[r.id] || !ins[r.id].gmail_id); if (bad.length) console.error('not inserted:', bad.map((b) => b.id).join());
  console.log(`inserted ${Object.keys(ins).length} messages into the demo inbox`);
  // 3. wait + verify
  const verify = async () => { const r = await fetch(base + '/webhook/test-verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ threadIds: rows.map((r) => ins[r.id] && ins[r.id].thread_id).filter(Boolean) }) }); const j = await r.json(); return Array.isArray(j) ? j[0] : j; };
  const doneAt = {}; const deadline = Date.now() + TIMEOUT; let snap;
  while (Date.now() < deadline) {
    snap = await verify(); const nm = snap.labels;
    for (const r of rows) { const m = ins[r.id]; if (!m || doneAt[r.id] || expectSkip(r)) continue; const th = snap.threads.find((t) => t.threadId === m.thread_id); const msg = th && th.messages.find((x) => x.id === m.gmail_id); if (msg && msg.labelIds.some((l) => nm[l] === 'ai/processed' || nm[l] === 'ai/error')) doneAt[r.id] = Date.now(); }
    console.log(`  ${Object.keys(doneAt).length}/${rows.length} processed`); if (Object.keys(doneAt).length === rows.filter((x) => !expectSkip(x)).length) { if (rows.some(expectSkip)) { console.log('  all other replies processed; waiting 90 s for the expected skips to be handled'); await sleep(90000); } break; } await sleep(30000);
  }
  snap = await verify();
  const results = [];
  for (const r of rows) {
    const m = ins[r.id] || {}; const th = snap.threads.find((t) => t.threadId === m.thread_id) || { messages: [] }; const msg = th.messages.find((x) => x.id === m.gmail_id) || { labelIds: [] };
    const names = msg.labelIds.map((l) => snap.labels[l]).filter(Boolean);
    const checks = []; const chk = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: ok ? undefined : detail });
    const skipReason = expectSkip(r);
    if (skipReason) {
      chk(`skipped (${skipReason}): no ai/ label`, !names.some((n) => /^ai[/]/.test(n)), names.join());
      chk('skipped: no draft', th.messages.every((x) => !x.labelIds.includes('DRAFT')), 'draft found');
      chk('skipped: not sent', th.messages.every((x) => !x.labelIds.includes('SENT')), 'SENT label found');
      const c0 = await hs('GET', `/crm/v3/objects/contacts/${encodeURIComponent(contactEmail(r))}?idProperty=email&properties=reply_category,last_reply_summary&associations=notes,tasks,deals`);
      const a0 = (c0.data && c0.data.associations) || {};
      chk('skipped: no HubSpot write (no category, summary, note, task, deal)', c0.status === 200 && !c0.data.properties.reply_category && !c0.data.properties.last_reply_summary && !Object.values(a0).some((v) => (v.results || []).length), 'status ' + c0.status + ' ' + JSON.stringify(c0.data && c0.data.properties));
      results.push({ id: r.id, gold: r.gold.category, predicted: null, expected_skip: skipReason, human: false, latency_ms: null, pass: checks.every((x) => x.ok), checks: checks.filter((x) => !x.ok) });
      continue;
    }
    const pred = (names.find((n) => /^ai\/(?!processed|error)/.test(n)) || '').replace('ai/', '');
    const human = names.includes('needs-human');
    chk('labelled ai/processed', names.includes('ai/processed'), names.join());
    chk('has a category label', !!pred, names.join());
    chk('category matches gold', pred === r.gold.category, `predicted ${pred}`);
    const plan = pred ? decide({ category: pred, confidence: human ? 0 : 1, summary: 'x', referral: r.gold.referral || { name: null, email: null }, return_date: r.gold.return_date, question: null }, { today: new Date().toISOString().slice(0, 10), stageMeetingRequested: 'x', contact: { id: '0', email: '', name: '' }, deals: [], closedStageIds: [] }) : null;
    const drafts = th.messages.filter((x) => x.labelIds.includes('DRAFT'));
    if (plan) chk(plan.draftKind ? 'reply draft exists in the thread' : 'no draft created', plan.draftKind ? drafts.length >= 1 : drafts.length === 0, `${drafts.length} drafts`);
    chk('inbound message not sent/answered automatically', th.messages.every((x) => !x.labelIds.includes('SENT')), 'SENT label found');
    const c = await hs('GET', `/crm/v3/objects/contacts/${encodeURIComponent(contactEmail(r))}?idProperty=email&properties=reply_category,last_reply_summary,next_follow_up,do_not_contact,email_invalid&associations=notes,tasks,deals`);
    if (c.status === 200 && plan) {
      const p = c.data.properties; const a = c.data.associations || {}; const n = (k) => ((a[k] && a[k].results) || []).length;
      chk('HubSpot reply_category', p.reply_category === pred, p.reply_category); chk('HubSpot last_reply_summary', !!p.last_reply_summary, 'empty');
      chk('HubSpot note', n('notes') >= 1, n('notes')); if (plan.task) chk('HubSpot task', n('tasks') >= 1, n('tasks'));
      if (plan.deal) chk('HubSpot deal', n('deals') >= 1, n('deals'));
      if (plan.contactProps.do_not_contact) chk('do_not_contact', p.do_not_contact === 'true', p.do_not_contact);
      if (plan.contactProps.email_invalid) chk('email_invalid', p.email_invalid === 'true', p.email_invalid);
      if (r.gold.category === 'out_of_office' && r.gold.return_date && pred === 'out_of_office') chk('next_follow_up set', !!p.next_follow_up, 'empty');
      if (pred === 'not_now') chk('next_follow_up set', !!p.next_follow_up, 'empty');
    } else chk('HubSpot contact readable', false, 'status ' + c.status);
    const lat = doneAt[r.id] && m.t_insert ? doneAt[r.id] - m.t_insert : null;
    results.push({ id: r.id, gold: r.gold.category, predicted: pred || null, human, latency_ms: lat, pass: checks.every((x) => x.ok), checks: checks.filter((x) => !x.ok) });
  }
  const lats = results.map((x) => x.latency_ms).filter((x) => x != null);
  const out = { run_at: new Date().toISOString(), n: results.length, passed: results.filter((x) => x.pass).length, pass_rate: results.filter((x) => x.pass).length / results.length, category_match: results.filter((x) => x.predicted === x.gold || x.expected_skip).length,
    expected_skips: results.filter((x) => x.expected_skip).length, latency_ms: { p50: q(lats, 0.5), p95: q(lats, 0.95), n: lats.length, note: 'insert -> ai/processed label seen; resolution is the 30 s poll interval' }, results };
  fs.mkdirSync(path.join(ROOT, 'results'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'results', 'e2e.json'), JSON.stringify(out, null, 2));
  const md = [`# End-to-end test (live services)`, '', `- Run: ${out.run_at}, ${out.n} replies from the e2e subset of eval/replies.jsonl`, `- Pass rate (all checks of a message pass): ${out.passed}/${out.n} = ${(100 * out.pass_rate).toFixed(1)}%`, `- Category label equals gold: ${out.category_match}/${out.n}`, `- End-to-end latency (insert to ai/processed label): p50 ${out.latency_ms.p50} ms, p95 ${out.latency_ms.p95} ms (n=${lats.length}; ${out.latency_ms.note})`, '', '## Failures', '', '| id | gold | predicted | failed checks |', '|---|---|---|---|', ...results.filter((x) => !x.pass).map((x) => `| ${x.id} | ${x.gold} | ${x.predicted} | ${x.checks.map((c) => `${c.name} (${c.detail})`).join('; ')} |`)].join('\n') + '\n';
  fs.writeFileSync(path.join(ROOT, 'results', 'e2e.md'), md);
  console.log(md);
})().catch((e) => { console.error(e.message); process.exit(1); });
