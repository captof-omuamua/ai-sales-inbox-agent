#!/usr/bin/env node
// Generates workflows/*.json from build/*.js + src/*.js. The JSON is what you import; it contains credential NAMES only.
// Usage: node build/gen-workflows.js            -> workflows/
//        node build/gen-workflows.js --dev URL  -> workflows-dev/ (test-double variant for the wiring check; gitignored)
const fs = require('fs');
const path = require('path');
const { build: inbox } = require('./wf-inbox');
const { build: lead } = require('./wf-lead');
const { errorHandler, digest, feeder } = require('./wf-misc');

const dev = process.argv.includes('--dev') ? process.argv[process.argv.indexOf('--dev') + 1] : null;
const OUT = path.join(__dirname, '..', dev ? 'workflows-dev' : 'workflows');
fs.mkdirSync(OUT, { recursive: true });

function finalize(wf) {
  let j = JSON.stringify(wf.json(), null, 2);
  if (dev) {
    j = j.split('https://api.hubapi.com').join(dev + '/hubspot').split('https://gmail.googleapis.com').join(dev + '/gmail')
      .split('https://generativelanguage.googleapis.com').join(dev + '/gemini').split('https://www.googleapis.com/calendar').join(dev + '/calendar');
    const o = JSON.parse(j);
    for (const n of o.nodes) { if (n.parameters && n.parameters.path && !n.parameters.path.startsWith('dev-')) n.parameters.path = 'dev-' + n.parameters.path; if (n.webhookId && !n.webhookId.startsWith('dv')) n.webhookId = 'dv' + n.webhookId; }
    o.name = 'DEV ' + o.name; delete o.settings.errorWorkflow; delete o.id;
    for (const n of o.nodes) { delete n.credentials; if (n.parameters && n.parameters.authentication) { delete n.parameters.authentication; delete n.parameters.nodeCredentialType; } }
    j = JSON.stringify(o, null, 2);
  }
  return j + '\n';
}
const list = [
  ['00-error-handler.json', errorHandler()],
  ...(dev ? [] : [['01-lead-prep.json', lead()]]),
  ['02-inbox-agent.json', inbox({ dev: !!dev })],
  ['03-daily-digest.json', digest()],
  ['99-test-feeder.json', feeder()],
];
for (const [f, wf] of list) { fs.writeFileSync(path.join(OUT, f), finalize(wf)); console.log('wrote', path.relative(process.cwd(), path.join(OUT, f)), wf.nodes.length, 'nodes'); }
// every generated Code node must at least parse
for (const [f, wf] of list) for (const n of wf.nodes.filter((x) => x.type === 'n8n-nodes-base.code')) {
  try { new Function('$input', '$json', '$', '$getWorkflowStaticData', 'return (async()=>{' + n.parameters.jsCode + '\n})'); } catch (e) { console.error(`SYNTAX ERROR in ${f} / ${n.name}: ${e.message}`); process.exit(1); }
}
