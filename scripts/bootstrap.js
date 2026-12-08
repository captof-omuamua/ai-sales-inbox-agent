#!/usr/bin/env node
// Creates the local n8n owner account (idempotent) once n8n is running.
const { ensureEnv, baseUrl } = require('./lib');
const env = ensureEnv(); const base = baseUrl(env);
(async () => {
  for (let i = 0; i < 90; i++) { try { const r = await fetch(base + '/healthz'); if (r.ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }
  const r = await fetch(base + '/rest/owner/setup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: env.N8N_OWNER_EMAIL, firstName: 'Local', lastName: 'Owner', password: env.N8N_OWNER_PASSWORD }) });
  const t = await r.text();
  console.log(r.ok ? 'owner account created: ' + env.N8N_OWNER_EMAIL : 'owner setup skipped (probably already done): ' + r.status + ' ' + t.slice(0, 120));
  console.log('Open ' + base + ' and sign in with the credentials from .env');
})();
