// Minimal n8n client: owner login (session cookie) for internal REST, and a public-API key stored in .n8n/api-key.txt (gitignored).
const fs = require('fs');
const path = require('path');
const { ROOT, ensureEnv, baseUrl } = require('./lib');

async function connect() {
  const env = ensureEnv(); const base = baseUrl(env);
  let cookie = '';
  const rest = async (method, p, body) => {
    const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json', cookie }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
    return { status: r.status, ok: r.ok, data: j && j.data !== undefined ? j.data : j, headers: r.headers };
  };
  const cookieFile = path.join(ROOT, '.n8n', 'session.cookie'); // cached: n8n rate-limits /rest/login (429)
  if (fs.existsSync(cookieFile)) { cookie = fs.readFileSync(cookieFile, 'utf8'); const t0 = await rest('GET', '/rest/login'); if (!t0.ok) cookie = ''; }
  if (!cookie) {
    let lr;
    for (let i = 0; i < 8; i++) {
      lr = await fetch(base + '/rest/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ emailOrLdapLoginId: env.N8N_OWNER_EMAIL, password: env.N8N_OWNER_PASSWORD }) });
      if (lr.status !== 429) break;
      await new Promise((r) => setTimeout(r, 30000));
    }
    if (!lr.ok) throw new Error('n8n owner login failed (' + lr.status + '); is n8n running and bootstrapped? (npm run n8n, npm run bootstrap)');
    cookie = (lr.headers.getSetCookie ? lr.headers.getSetCookie() : []).map((c) => c.split(';')[0]).join('; ');
    fs.writeFileSync(cookieFile, cookie);
  }
  const keyFile = path.join(ROOT, '.n8n', 'api-key.txt');
  async function apiKey() {
    if (fs.existsSync(keyFile)) { const k = fs.readFileSync(keyFile, 'utf8').trim(); const t = await fetch(base + '/api/v1/workflows?limit=1', { headers: { 'X-N8N-API-KEY': k } }); if (t.ok) return k; }
    const sc = await rest('GET', '/rest/api-keys/scopes');
    const r = await rest('POST', '/rest/api-keys', { label: 'sales-inbox-agent-' + Date.now(), scopes: Array.isArray(sc.data) ? sc.data : [], expiresAt: null });
    const raw = r.data && (r.data.rawApiKey || r.data.apiKey);
    if (!raw) throw new Error('could not create an n8n API key: ' + JSON.stringify(r.data).slice(0, 200));
    fs.mkdirSync(path.dirname(keyFile), { recursive: true }); fs.writeFileSync(keyFile, raw);
    return raw;
  }
  const pub = async (method, p, body) => {
    const k = await apiKey();
    const r = await fetch(base + '/api/v1' + p, { method, headers: { 'content-type': 'application/json', 'X-N8N-API-KEY': k }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
    return { status: r.status, ok: r.ok, data: j };
  };
  return { env, base, rest, pub };
}
module.exports = { connect };
