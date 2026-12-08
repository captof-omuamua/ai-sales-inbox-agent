const test = require('node:test'); const assert = require('node:assert/strict'); const fs = require('node:fs'); const path = require('node:path');
const { WF_IDS, CRED } = require('../build/ids');
const dir = path.join(__dirname, '..', 'workflows');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
const wfs = files.map((f) => ({ f, j: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), raw: fs.readFileSync(path.join(dir, f), 'utf8') }));

test('five workflows with the fixed ids', () => { assert.deepEqual(wfs.map((w) => w.j.id).sort(), Object.values(WF_IDS).sort()); });
test('connections reference existing nodes and every node is connected or a trigger/sticky', () => {
  for (const { f, j } of wfs) {
    const names = new Set(j.nodes.map((n) => n.name));
    for (const [from, c] of Object.entries(j.connections)) { assert.ok(names.has(from), `${f}: ${from}`); for (const outs of c.main) for (const t of outs) assert.ok(names.has(t.node), `${f}: -> ${t.node}`); }
    const targets = new Set(Object.values(j.connections).flatMap((c) => c.main.flat().map((t) => t.node)));
    for (const n of j.nodes) if (!/stickyNote|Trigger|webhook|manualTrigger/i.test(n.type)) assert.ok(targets.has(n.name), `${f}: orphan node ${n.name}`);
  }
});
test('credentials are referenced by name only (no ids, no secrets)', () => {
  const known = new Set(Object.values(CRED).map((c) => c.name));
  for (const { f, j, raw } of wfs) {
    for (const n of j.nodes) for (const [type, ref] of Object.entries(n.credentials || {})) { assert.deepEqual(Object.keys(ref), ['name'], `${f}/${n.name}`); assert.ok(known.has(ref.name)); }
    assert.doesNotMatch(raw, /AIza[0-9A-Za-z_-]{20,}|pat-[a-z]{2}\d-[0-9a-f-]{20,}|GOCSPX-|client_secret|Bearer [A-Za-z0-9]/i, f);
  }
});
test('no workflow sends mail to a prospect: 02 never calls sendCall; the senders (00, 03) address only the own mailbox', () => {
  const CALL = /(?<!function )sendCall\(/;
  for (const { f, j } of wfs) for (const n of j.nodes) { const js = n.parameters.jsCode || ''; if (CALL.test(js)) assert.ok(/^(00|03)/.test(f), f + '/' + n.name + ' sends mail'); assert.ok(!/messages\/send/.test(JSON.stringify({ ...n.parameters, jsCode: undefined })), f + '/' + n.name); }
  const own = wfs.filter((w) => /^(00|03)/.test(w.f)).flatMap((w) => w.j.nodes).filter((n) => CALL.test(n.parameters.jsCode || ''));
  assert.ok(own.length >= 2); for (const n of own) assert.match(n.parameters.jsCode, /sendCall\(own,/);
});
test('02 has the specified shape: trigger every minute, loop, routing, drafts, error workflow', () => {
  const j = wfs.find((w) => w.f.startsWith('02')).j;
  const t = j.nodes.find((n) => n.type === 'n8n-nodes-base.gmailTrigger'); assert.deepEqual(t.parameters.pollTimes.item, [{ mode: 'everyMinute' }]);
  assert.equal(j.settings.errorWorkflow, WF_IDS.error);
  for (const name of ['Prepare', 'Decide', 'Gemini classify', 'Gemini retry (repair)', 'Validate 2 (rules fallback)', 'Calendar free/busy', 'Gemini draft', 'HubSpot call', 'Gmail call (draft, labels)']) assert.ok(j.nodes.some((n) => n.name === name), name);
});
test('03 runs at 08:00 and has a manual webhook; 01 has a 1 s wait and 10 s timeouts', () => {
  const d = wfs.find((w) => w.f.startsWith('03')).j; assert.match(JSON.stringify(d.nodes.find((n) => /scheduleTrigger/.test(n.type)).parameters), /0 8 \* \* \*/); assert.ok(d.nodes.some((n) => n.type === 'n8n-nodes-base.webhook'));
  const l = wfs.find((w) => w.f.startsWith('01')).j; assert.ok(l.nodes.some((n) => n.type === 'n8n-nodes-base.wait' && n.parameters.amount === 1));
  for (const nm of ['Fetch robots.txt', 'Fetch homepage']) assert.equal(l.nodes.find((n) => n.name === nm).parameters.options.timeout, 10000);
});
