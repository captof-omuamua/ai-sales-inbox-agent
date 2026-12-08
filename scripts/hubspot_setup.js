#!/usr/bin/env node
/*
 * Idempotent HubSpot setup: creates the custom contact properties and checks the deal pipeline stage.
 *   node scripts/hubspot_setup.js [--dry-run]
 * Auth: a HubSpot SERVICE KEY (Settings > Integrations > Service keys, or Development > Keys > Service keys), used as a Bearer token.
 * Legacy private apps can no longer be created since 26 Oct 2026 (HubSpot changelog "Legacy Private App Creation Being Disabled").
 * Scopes to give the key: crm.objects.contacts.read/write, crm.objects.companies.read/write, crm.objects.deals.read/write,
 * crm.schemas.contacts.read/write, crm.schemas.deals.read/write (tasks and notes are written as CRM objects).
 * The token is read from the secrets file at run time and never printed.
 */
const { loadSecrets } = require('./lib');
const BASE = 'https://api.hubapi.com';
const DRY = process.argv.includes('--dry-run');
const YESNO = [{ label: 'Yes', value: 'true', displayOrder: 0, hidden: false }, { label: 'No', value: 'false', displayOrder: 1, hidden: false }];
const CATS = ['interested', 'question', 'objection', 'not_now', 'referral', 'unsubscribe', 'out_of_office', 'bounce', 'other'];
const PROPS = [
  { name: 'reply_category', label: 'Reply category', type: 'enumeration', fieldType: 'select', options: CATS.map((c, i) => ({ label: c, value: c, displayOrder: i, hidden: false })), description: 'Set by the AI inbox agent' },
  { name: 'last_reply_summary', label: 'Last reply summary', type: 'string', fieldType: 'textarea', description: 'One-line summary of the latest reply (AI inbox agent)' },
  { name: 'next_follow_up', label: 'Next follow-up', type: 'date', fieldType: 'date', description: 'When to contact this person again' },
  { name: 'do_not_contact', label: 'Do not contact', type: 'bool', fieldType: 'booleancheckbox', options: YESNO, description: 'Set when the person asked to be removed' },
  { name: 'opener_line', label: 'Opener line', type: 'string', fieldType: 'textarea', description: 'First line of the cold email (lead prep workflow)' },
  { name: 'opener_evidence', label: 'Opener evidence', type: 'string', fieldType: 'textarea', description: 'Quote from the company website that supports the opener' },
  { name: 'email_invalid', label: 'Email invalid', type: 'bool', fieldType: 'booleancheckbox', options: YESNO, description: 'Set when a bounce notice named this address' },
];
const STAGE = 'Meeting requested';

(async () => {
  if (DRY) { console.log('would ensure contact properties:', PROPS.map((p) => p.name).join(', ')); console.log(`would check deal pipeline stage "${STAGE}" and try to add it`); return; }
  const token = loadSecrets().HUBSPOT_TOKEN;
  if (!token) { console.error('HUBSPOT_TOKEN is empty in the secrets file. Create a service key (see header of this script) and paste it there.'); process.exit(1); }
  const call = async (method, p, body) => {
    const r = await fetch(BASE + p, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { status: r.status, data: j };
  };
  for (const p of PROPS) {
    const g = await call('GET', `/crm/v3/properties/contacts/${p.name}`);
    if (g.status === 200) { console.log('exists   ', p.name); continue; }
    if (g.status !== 404) { console.error('FAILED   ', p.name, g.status, JSON.stringify(g.data).slice(0, 200)); continue; }
    const c = await call('POST', '/crm/v3/properties/contacts', { groupName: 'contactinformation', ...p });
    console.log(c.status === 201 ? 'created  ' : 'FAILED   ', p.name, c.status === 201 ? '' : c.status + ' ' + JSON.stringify(c.data).slice(0, 200));
  }
  const pl = await call('GET', '/crm/v3/pipelines/deals');
  if (pl.status !== 200) { console.error('FAILED reading deal pipelines', pl.status, JSON.stringify(pl.data).slice(0, 200)); process.exit(1); }
  const pipe = pl.data.results[0];
  console.log('deal pipeline:', pipe.label, '| stages:', pipe.stages.map((s) => s.label).join(' > '));
  if (pipe.stages.some((s) => s.label.toLowerCase() === STAGE.toLowerCase())) { console.log(`stage "${STAGE}" exists`); return; }
  const first = pipe.stages.slice().sort((a, b) => a.displayOrder - b.displayOrder)[0];
  const c = await call('POST', `/crm/v3/pipelines/deals/${pipe.id}/stages`, { label: STAGE, displayOrder: 0, metadata: { probability: '0.1' } });
  if (c.status === 201) console.log(`created stage "${STAGE}"`);
  else console.log(`could not create stage "${STAGE}" (${c.status}). Workflow 02 falls back to the stage "Appointment Scheduled"; to use your own name, rename a stage in HubSpot (Settings > Objects > Deals > Pipelines) or change stage_label in the Config node. First stage is "${first.label}".`);
})().catch((e) => { console.error(e.message); process.exit(1); });
