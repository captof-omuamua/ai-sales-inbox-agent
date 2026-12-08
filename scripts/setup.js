#!/usr/bin/env node
/*
 * One-time setup (idempotent). Run while n8n is NOT running (the CLI writes to the same SQLite file).
 *   1. creates .env (generated owner password)
 *   2. checks the shared n8n runtime exists
 *   3. generates the workflows, imports them, and publishes (activates) the ones that can be published without credentials
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { ROOT, RUNTIME, ensureEnv, n8nEnv, n8nBin } = require('./lib');
const env = ensureEnv();
if (!fs.existsSync(n8nBin)) { console.error(`n8n runtime not found at ${RUNTIME}. Install n8n there (see ../n8n-ai-workflows README, "What didn't work") or set N8N_RUNTIME.`); process.exit(1); }
const run = (args, soft) => {
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', env: n8nEnv(env), cwd: ROOT });
  if (r.status !== 0 && !soft) { console.error('failed: node ' + args.join(' ')); process.exit(r.status || 1); }
  return r.status;
};
run([path.join(ROOT, 'build', 'gen-workflows.js')]);
const { WF_IDS } = require('../build/ids');
for (const f of fs.readdirSync(path.join(ROOT, 'workflows')).filter((x) => x.endsWith('.json'))) run([n8nBin, 'import:workflow', `--input=${path.join(ROOT, 'workflows', f)}`]);
const publish = (process.argv[2] === '--publish-all') ? Object.values(WF_IDS) : Object.values(WF_IDS).filter((id) => !WF_IDS._needsCredentials.includes(id));
for (const id of publish) run([n8nBin, 'publish:workflow', `--id=${id}`], true);
console.log('\nsetup complete. Next: npm run n8n | npm run bootstrap | node scripts/create_credentials.js | connect Google OAuth in the n8n UI | npm run publish');
