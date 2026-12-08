#!/usr/bin/env node
/*
 * Removes all test data created by tests/e2e.js:
 *   - HubSpot: contacts (and their notes, tasks, deals) whose email is in out/e2e-state.json, plus referral contacts the agent created
 *   - Gmail: messages inserted by the test feeder (header X-Test-Feeder) and drafts created for them
 * Uses the HubSpot service key and the Gmail OAuth token held by n8n (through workflow 99's cleanup endpoint is NOT used: the
 * Gmail part runs through n8n's credential via the public API of this script's helper workflow if present). Only items recorded in
 * the state file are touched.   node scripts/cleanup.js [--dry-run]
 */
const fs = require('fs');
const path = require('path');
const { loadSecrets, ROOT } = require('./lib');
const stateFile = path.join(ROOT, 'out', 'e2e-state.json');
const DRY = process.argv.includes('--dry-run');
const HS = 'https://api.hubapi.com';
(async () => {
  if (!fs.existsSync(stateFile)) { console.log('no out/e2e-state.json: nothing to clean'); return; }
  const st = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  const token = loadSecrets().HUBSPOT_TOKEN;
  const call = async (m, p, b) => { const r = await fetch(HS + p, { method: m, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return { status: r.status, data: r.status === 204 ? null : await r.json().catch(() => null) }; };
  const emails = [...new Set([...(st.contacts || []).map((c) => c.email), ...(st.extraEmails || [])])];
  console.log(`${emails.length} test contact(s), ${(st.gmailIds || []).length} test Gmail message(s)`);
  if (DRY) return;
  let del = { contacts: 0, deals: 0, tasks: 0, notes: 0 };
  for (const e of emails) {
    const g = await call('GET', `/crm/v3/objects/contacts/${encodeURIComponent(e)}?idProperty=email&associations=deals,tasks,notes`);
    if (g.status !== 200) continue;
    for (const [k, path2] of [['deals', 'deals'], ['tasks', 'tasks'], ['notes', 'notes']]) for (const a of (g.data.associations && g.data.associations[k] && g.data.associations[k].results) || []) { const r = await call('DELETE', `/crm/v3/objects/${path2}/${a.id}`); if (r.status === 204) del[k]++; }
    const r = await call('DELETE', `/crm/v3/objects/contacts/${g.data.id}`); if (r.status === 204) del.contacts++;
  }
  console.log('HubSpot deleted:', JSON.stringify(del));
  // Gmail: ask workflow 99 helper? not available: use n8n-managed credential through the cleanup webhook of workflow 99 if the user imported it
  const { connect } = require('./n8n-api');
  try {
    const n8n = await connect();
    const r = await fetch(`${n8n.base}/webhook/test-feed-cleanup`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: st.gmailIds || [], threadIds: st.threadIds || [] }) });
    console.log('Gmail cleanup webhook:', r.status, (await r.text()).slice(0, 160));
  } catch (e) { console.log('Gmail cleanup skipped:', e.message); }
  fs.writeFileSync(stateFile, JSON.stringify({ ...st, cleanedAt: new Date().toISOString() }, null, 2));
})().catch((e) => { console.error(e.message); process.exit(1); });
