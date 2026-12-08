#!/usr/bin/env node
/*
 * 1. Binds the credentials (by NAME, from workflows/*.json) to the imported workflows: the repo JSON has names only, n8n needs ids.
 * 2. Activates (publishes) the workflows through the n8n public API.
 *   node scripts/publish.js [--all] [--with-feeder]     (99 test feeder is only activated with --with-feeder or --all)
 */
const { connect } = require('./n8n-api');
const { WF_IDS } = require('../build/ids');
(async () => {
  const n8n = await connect();
  const creds = (await n8n.rest('GET', '/rest/credentials')).data; const list = Array.isArray(creds) ? creds : creds.data || [];
  const ids = process.argv.includes('--all') ? Object.values(WF_IDS) : Object.values(WF_IDS).filter((id) => id !== WF_IDS.feeder || process.argv.includes('--with-feeder'));
  for (const id of Object.values(WF_IDS)) {
    const g = await n8n.pub('GET', `/workflows/${id}`);
    if (!g.ok) { console.log(id, 'not imported:', g.status); continue; }
    const wf = g.data; let changed = 0; const missing = new Set();
    for (const n of wf.nodes) for (const [type, ref] of Object.entries(n.credentials || {})) {
      const hit = list.find((c) => c.type === type && c.name === ref.name && !/placeholder/i.test(c.name)) || list.find((c) => c.type === type && !/placeholder/i.test(c.name));
      if (!hit) { missing.add(`${ref.name} (${type})`); continue; }
      if (ref.id !== hit.id || ref.name !== hit.name) { ref.id = hit.id; ref.name = hit.name; changed++; }
    }
    if (changed) {
      const s = wf.settings || {}; const settings = {}; for (const k of ['executionOrder', 'errorWorkflow', 'saveExecutionProgress', 'timezone']) if (s[k] !== undefined) settings[k] = s[k];
      const u = await n8n.pub('PUT', `/workflows/${id}`, { name: wf.name, nodes: wf.nodes, connections: wf.connections, settings });
      console.log(id, u.ok ? `bound ${changed} credential reference(s)` : `bind FAILED ${u.status} ${JSON.stringify(u.data).slice(0, 200)}`);
    }
    if (missing.size) console.log(id, 'missing credentials:', [...missing].join(', '));
  }
  for (const id of ids) { const r = await n8n.pub('POST', `/workflows/${id}/activate`); console.log(id, r.ok ? 'active' : `NOT activated: ${String(r.data.message || r.status).replace(/\n+/g, ' ').slice(0, 220)}`); }
})().catch((e) => { console.error(e.message); process.exit(1); });
