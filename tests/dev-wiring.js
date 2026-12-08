#!/usr/bin/env node
/*
 * DEV-ONLY wiring check of workflows 02, 03 and 99 against the local test double (tests/mock-services.js), in the local n8n.
 * It proves expressions, loop, branches and request shapes work; it produces NO quality numbers (the double answers with gold labels).
 *   node tests/dev-wiring.js            (n8n must be running; deletes its own "DEV ..." workflows afterwards)
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { server, S } = require('./mock-services');
const { connect } = require('../scripts/n8n-api');
const { ROOT } = require('../scripts/lib');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = require('node:assert/strict');

(async () => {
  await new Promise((r) => server.listen(4545, '127.0.0.1', r));
  const g = spawnSync(process.execPath, [path.join(ROOT, 'build', 'gen-workflows.js'), '--dev', 'http://127.0.0.1:4545'], { cwd: ROOT, encoding: 'utf8' }); if (g.status) throw new Error(g.stderr);
  const n8n = await connect();
  const existing = await n8n.pub('GET', '/workflows?limit=250');
  for (const w of existing.data.data.filter((x) => x.name.startsWith('DEV '))) { await n8n.pub('POST', `/workflows/${w.id}/deactivate`); await n8n.pub('DELETE', `/workflows/${w.id}`); }
  const ids = {};
  for (const f of ['00-error-handler', '02-inbox-agent', '03-daily-digest', '99-test-feeder']) {
    const wf = JSON.parse(fs.readFileSync(path.join(ROOT, 'workflows-dev', f + '.json'), 'utf8'));
    const body = { name: wf.name, nodes: wf.nodes, connections: wf.connections, settings: { executionOrder: 'v1' } };
    const c = await n8n.pub('POST', '/workflows', body); if (!c.ok) throw new Error(f + ' import: ' + JSON.stringify(c.data).slice(0, 300));
    const a = await n8n.pub('POST', `/workflows/${c.data.id}/activate`); if (!a.ok) throw new Error(f + ' activate: ' + JSON.stringify(a.data).slice(0, 300));
    ids[f] = c.data.id;
  }
  console.log('imported + activated dev workflows');
  const rows = fs.readFileSync(path.join(ROOT, 'eval', 'replies.jsonl'), 'utf8').trim().split('\n').map(JSON.parse).filter((r) => r.tags.includes('e2e'));
  const pick = []; for (const c of ['interested', 'question', 'objection', 'not_now', 'referral', 'unsubscribe', 'out_of_office', 'bounce', 'other']) pick.push(...rows.filter((r) => r.gold.category === c).slice(0, 2));
  // pre-create contacts for half of them, the rest must be created by the workflow
  pick.forEach((r, i) => { if (i % 2 === 0) S.contacts[(r.gold.category === 'bounce' ? r.gold.failed_recipient : r.from_email).toLowerCase()] = { id: String(500 + i), properties: { email: r.from_email, firstname: 'Pre' } }; });
  const msgs = pick.map((r, i) => ({ id: 'dev' + i, threadId: 'thr' + i, labelIds: ['INBOX', 'UNREAD'], from: { value: [{ address: r.from_email, name: r.from_name }] }, subject: r.subject, text: r.body, headers: {}, messageId: `<dev${i}@x>`, internalDate: String(Date.parse(r.received_at)) }));
  // plus one own message, one bulk and one duplicate id that must be skipped
  msgs.push({ id: 'own1', threadId: 'o', labelIds: ['INBOX'], from: 'noreply@shop.example.com', subject: 'Sale', text: 'buy', headers: { 'list-unsubscribe': '<x>' } }, { ...msgs[0] });
  const t0 = Date.now();
  const r = await fetch('http://localhost:5679/webhook/dev-inbox', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: msgs }) });
  console.log('webhook', r.status);
  for (let i = 0; i < 90 && S.modifies.length < pick.length; i++) await sleep(2000);
  await sleep(2500);
  console.log(`processed in ${Math.round((Date.now() - t0) / 1000)} s`);
  const labelName = (id) => (S.labels.find((l) => l.id === id) || {}).name;
  const out = [];
  pick.forEach((r, i) => { const m = S.modifies.filter((x) => x.id === 'dev' + i); const names = [...new Set(m.flatMap((x) => x.add.map(labelName)))]; out.push(`${r.id} ${r.gold.category.padEnd(13)} labels=${names.join(',')}`); });
  console.log(out.join('\n'));
  console.log(`drafts=${S.drafts.length} tasks=${S.tasks.length} notes=${S.notes.length} deals=${S.deals.length} labelsCreated=${S.labels.length - 1} contactsNow=${Object.keys(S.contacts).length} gemini=${S.gemini}`);
  const mods = new Set(S.modifies.map((x) => x.id));
  const problems = [];
  if (S.modifies.length !== pick.length) problems.push(`expected ${pick.length} modify calls, got ${S.modifies.length}`);
  if (mods.has('own1')) problems.push('bulk message was not skipped');
  pick.forEach((r, i) => { const names = (S.modifies.find((x) => x.id === 'dev' + i) || { add: [] }).add.map(labelName); if (!names.includes('ai/' + r.gold.category)) problems.push(`${r.id}: missing label ai/${r.gold.category} (${names})`); if (!names.includes('ai/processed')) problems.push(`${r.id}: not processed`); });
  const expectDrafts = pick.filter((r) => ['interested', 'question', 'objection', 'not_now', 'referral'].includes(r.gold.category)).length;
  if (S.drafts.length !== expectDrafts) problems.push(`drafts ${S.drafts.length} != ${expectDrafts}`);
  if (S.notes.length !== pick.length) problems.push(`notes ${S.notes.length} != ${pick.length}`);
  // digest + feeder
  const d = await fetch('http://localhost:5679/webhook/dev-digest-run', { method: 'POST' }); const dj = await d.text();
  console.log('digest', d.status, dj.slice(0, 100)); if (!S.sent.length) problems.push('digest email not sent');
  const f = await fetch('http://localhost:5679/webhook/dev-test-feed', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: [{ id: 'x1', from_name: 'A B', from_email: 'ab@example.com', subject: 'Re: t', body: 'hello' }] }) });
  console.log('feeder', f.status, (await f.text()).slice(0, 160)); if (!S.inserted.length || (S.inserted[0].labelIds || []).join() !== 'INBOX,UNREAD') problems.push('feeder insert wrong');
  for (const id of Object.values(ids)) { await n8n.pub('POST', `/workflows/${id}/deactivate`); }
  server.close();
  if (problems.length) { console.log('PROBLEMS:\n- ' + problems.join('\n- ')); process.exit(1); }
  console.log('WIRING OK');
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
