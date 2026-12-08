// Tiny workflow builder + the bundler that inlines src/*.js into n8n Code nodes.
const fs = require('fs');
const path = require('path');
const { CRED } = require('./ids');
const SRC = path.join(__dirname, '..', 'src');

/** Concatenate src modules (dependency order is given by the caller) into one script with no require/exports. */
function bundle(files) {
  const seen = new Set(); const out = [];
  const add = (f) => {
    if (seen.has(f)) return; seen.add(f);
    let s = fs.readFileSync(path.join(SRC, f + '.js'), 'utf8');
    for (const m of s.matchAll(/require\('\.\/([a-z]+)'\)/g)) add(m[1]);
    s = s.replace(/^const \{[^}]*\} = require\('\.\/[a-z]+'\);\r?\n/gm, '').replace(/^\s*module\.exports\s*=\s*\{[\s\S]*?\};?\s*$/m, '');
    out.push(`// ---- src/${f}.js\n${s.trim()}\n`);
  };
  files.forEach(add);
  const code = out.join('\n');
  if (/require\(|module\.exports/.test(code)) throw new Error('bundle still contains require/exports: ' + files.join());
  return code;
}

class WF {
  constructor(id, name, settings = {}) { this.id = id; this.name = name; this.nodes = []; this.conn = {}; this.settings = { executionOrder: 'v1', ...settings }; }
  add(name, type, typeVersion, pos, parameters = {}, extra = {}) {
    if (this.nodes.some((n) => n.name === name)) throw new Error('duplicate node name ' + name);
    this.nodes.push({ parameters, id: `${this.id.toLowerCase()}-${String(this.nodes.length + 1).padStart(2, '0')}`, name, type, typeVersion, position: pos, ...extra });
    return name;
  }
  link(from, to, out = 0) {
    const c = (this.conn[from] ||= { main: [] });
    while (c.main.length <= out) c.main.push([]);
    c.main[out].push({ node: to, type: 'main', index: 0 });
  }
  chain(...names) { for (let i = 0; i < names.length - 1; i++) this.link(names[i], names[i + 1]); }
  json() { return { name: this.name, nodes: this.nodes, connections: this.conn, active: false, settings: this.settings, id: this.id, pinData: {}, tags: [] }; }
  save(dir, file) { fs.writeFileSync(path.join(dir, file), JSON.stringify(this.json(), null, 2) + '\n'); }
}

const cred = (k) => ({ [CRED[k].type]: { name: CRED[k].name } }); // by name only, never an id or a secret

const sticky = (wf, text, pos, size = [360, 160], color = 4) => wf.add(`Note ${wf.nodes.length + 1}`, 'n8n-nodes-base.stickyNote', 1, pos, { content: text, height: size[1], width: size[0], color });
const noop = (wf, name, pos) => wf.add(name, 'n8n-nodes-base.noOp', 1, pos, {});
const code = (wf, name, pos, js, mode = 'runOnceForAllItems', extra = {}) => wf.add(name, 'n8n-nodes-base.code', 2, pos, { mode, jsCode: js }, extra);
const ifNode = (wf, name, pos, expr) => wf.add(name, 'n8n-nodes-base.if', 2.2, pos, {
  conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'c1', leftValue: expr, rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {},
});
/** HTTP Request. auth: 'gemini'|'hubspot'|'gmail'|'calendar'|null. url/method/body may be n8n expressions. */
const http = (wf, name, pos, o) => {
  const p = { method: o.method || 'POST', url: o.url, options: { timeout: o.timeout || 30000, ...(o.options || {}) } };
  if (o.auth) { p.authentication = 'predefinedCredentialType'; p.nodeCredentialType = CRED[o.auth].type; }
  if (o.body !== undefined) { p.sendBody = true; p.specifyBody = 'json'; p.jsonBody = o.body; }
  if (o.qs) { p.sendQuery = true; p.queryParameters = { parameters: Object.entries(o.qs).map(([name, value]) => ({ name, value })) }; }
  if (o.headers) { p.sendHeaders = true; p.headerParameters = { parameters: Object.entries(o.headers).map(([name, value]) => ({ name, value })) }; }
  const extra = { ...(o.auth ? { credentials: cred(o.auth) } : {}), ...(o.retry ? { retryOnFail: true, maxTries: o.retry.tries, waitBetweenTries: o.retry.wait } : {}), ...(o.onError ? { onError: o.onError } : {}), ...(o.extra || {}) };
  return wf.add(name, 'n8n-nodes-base.httpRequest', 4.2, pos, p, extra);
};
// JSON body expression helper: ={{ JSON.stringify(...) }} style bodies are given to n8n as expressions
const jsonExpr = (js) => `={{ JSON.stringify(${js}) }}`;

module.exports = { bundle, WF, cred, sticky, noop, code, ifNode, http, jsonExpr };
