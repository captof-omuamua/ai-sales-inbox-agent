#!/usr/bin/env node
/*
 * Creates the four n8n credentials from the secrets file (never printed):
 *   Gemini API (AI Studio)  <- GEMINI_API_KEY
 *   HubSpot service key     <- HUBSPOT_TOKEN
 *   Gmail demo account      <- GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET (then click "Connect" in the n8n UI)
 *   Google Calendar demo account <- same client id/secret (click "Connect")
 * Idempotent: an existing credential with the same name is left alone. Uses the n8n public API.
 *   node scripts/create_credentials.js [--dry-run] [--delete-test]
 * --test-values creates credentials with an obviously fake value under the same names so the workflows can be imported,
 * activated and wired before real keys exist (only for credentials whose real secret is empty); --delete-test removes those again.
 */
const { loadSecrets } = require('./lib');
const { connect } = require('./n8n-api');
const { CRED } = require('../build/ids');
const args = process.argv.slice(2);
const DRY = args.includes('--dry-run'); const TEST = args.includes('--test-values'); const DEL = args.includes('--delete-test');

(async () => {
  const s = loadSecrets();
  const defs = [
    { key: 'gemini', secret: ['GEMINI_API_KEY'], data: (v) => ({ host: 'https://generativelanguage.googleapis.com', apiKey: v.GEMINI_API_KEY }) },
    { key: 'hubspot', secret: ['HUBSPOT_TOKEN'], data: (v) => ({ appToken: v.HUBSPOT_TOKEN }) },
    { key: 'gmail', secret: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'], data: (v) => ({ clientId: v.GOOGLE_CLIENT_ID, clientSecret: v.GOOGLE_CLIENT_SECRET, sendAdditionalBodyProperties: false, additionalBodyProperties: '' }), oauth: true },
    { key: 'calendar', secret: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'], data: (v) => ({ clientId: v.GOOGLE_CLIENT_ID, clientSecret: v.GOOGLE_CLIENT_SECRET }), oauth: true },
  ];
  if (DRY) { for (const d of defs) console.log(`${CRED[d.key].name} (${CRED[d.key].type}) needs ${d.secret.join(' + ')}: ${d.secret.every((k) => s[k]) ? 'present' : 'EMPTY'}`); return; }
  const n8n = await connect();
  const existing = (await n8n.rest('GET', '/rest/credentials')).data || [];
  for (const d of defs) {
    const c = CRED[d.key]; const name = c.name; const realSecretsPresent = d.secret.every((k) => s[k]);
    const found = (Array.isArray(existing) ? existing : existing.data || []).filter((x) => x.name === name && x.type === c.type);
    if (DEL) { if (realSecretsPresent) { console.log('keeping (real secret present):', name); continue; } for (const f of found) { await n8n.rest('DELETE', `/rest/credentials/${f.id}`); console.log('deleted', name); } continue; }
    if (found.length) { console.log('exists, left alone:', name); continue; }
    if (TEST && realSecretsPresent) continue;
    const vals = TEST ? Object.fromEntries(d.secret.map((k) => [k, 'placeholder-not-a-real-secret'])) : s;
    if (!d.secret.every((k) => vals[k])) { console.log(`skipped ${name}: ${d.secret.filter((k) => !vals[k]).join(', ')} is empty in the secrets file`); continue; }
    const r = await n8n.pub('POST', '/credentials', { name, type: c.type, data: d.data(vals) });
    console.log(r.ok ? `created ${name}${d.oauth && !TEST ? ' (open it in n8n and click "Connect" / sign in with the demo Google account)' : ''}` : `FAILED ${name}: HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
  }
  console.log(`\nOAuth redirect URI to register in Google Cloud (Web application client): ${n8n.base}/rest/oauth2-credential/callback`);
})().catch((e) => { console.error(e.message); process.exit(1); });
